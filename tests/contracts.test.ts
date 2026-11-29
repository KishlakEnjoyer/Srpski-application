import "fake-indexeddb/auto";
import { afterEach, expect, test } from "vitest";
import {
  validatePack,
  backupSchema,
  type Backup,
} from "../packages/types/src/index.ts";
import { WebRepository } from "../packages/platform-adapters/src/web";
import raw from "../content/seed/starter.json";

const open: WebRepository[] = [];
function database() {
  const repo = new WebRepository(crypto.randomUUID());
  open.push(repo);
  return repo;
}
afterEach(async () => {
  for (const repo of open.splice(0)) await repo.delete();
});

test("checks bundled curriculum and rejects incompatible, misleading, and broken content", () => {
  const pack = validatePack(raw);
  expect(pack.courses).toHaveLength(8);
  expect(pack.lessons).toHaveLength(59);
  const general = pack.courses.find(({ id }) => id === "course.general")!;
  expect(general.levels.map(({ id }) => id)).toEqual([
    "A0",
    "A1",
    "A2",
    "B1",
    "B2",
  ]);
  expect(general.levels[0]?.modules[0]?.lessons).toEqual([
    "lesson.history",
    "lesson.alphabet",
  ]);
  const alphabet = pack.lessons[1]?.blocks.find(
    (block) => block.type === "alphabet",
  );
  expect(alphabet?.letters).toHaveLength(30);
  if (!alphabet) throw new Error("Missing alphabet block");
  const invalid = structuredClone(pack);
  const damaged = invalid.lessons[1]?.blocks.find(
    (block) => block.type === "alphabet",
  );
  if (!damaged) throw new Error("Missing alphabet block");
  damaged.letters[0] = {
    ...damaged.letters[0]!,
    latinPosition: damaged.letters[1]!.latinPosition,
  };
  expect(() => validatePack(invalid)).toThrow(/alphabet has duplicate/);
  expect(pack.words).toHaveLength(114);
  expect(pack.exercises).toHaveLength(377);
  expect(pack.milePhrases).toHaveLength(34);
  const assignedExercises = new Set([
    ...pack.lessons.flatMap((lesson) => [
      ...lesson.blocks.flatMap((block) =>
        block.type === "exercise" ? [block.exerciseId] : [],
      ),
      ...(lesson.assessment ?? []),
    ]),
    ...pack.courses.flatMap((course) =>
      (course.finalAssessment ?? []).map(({ exerciseId }) => exerciseId),
    ),
    ...(pack.listening ?? []).map(({ exerciseId }) => exerciseId),
    ...(pack.dialogues ?? []).flatMap(({ turns, recall }) => [
      ...turns.map(({ exerciseId }) => exerciseId),
      recall,
    ]),
  ]);
  expect(assignedExercises).toEqual(
    new Set(pack.exercises.map(({ id }) => id)),
  );
  expect(() =>
    validatePack({ ...raw, manifest: { ...raw.manifest, schemaVersion: 3 } }),
  ).toThrow();
  expect(() =>
    validatePack({
      ...raw,
      manifest: { ...raw.manifest, reviewStatus: "published" },
    }),
  ).toThrow(/human review/);
  expect(() =>
    validatePack({ ...raw, exercises: raw.exercises.slice(1) }),
  ).toThrow(/missing exercise/);
});

test("dialogue replies are scoped to their lesson and recall repeats the last line", () => {
  const pack = validatePack(raw);
  expect(pack.dialogues).toHaveLength(3);
  const cafe = pack.dialogues!.find(({ id }) => id === "dialogue.cafe")!;
  const recall = pack.exercises.find(({ id }) => id === cafe.recall)!.question;
  if (recall.type !== "typedTranslation")
    throw new Error("Missing recall question");
  recall.accepted = ["Dobar dan"];
  expect(() => validatePack(pack)).toThrow(
    /recall must accept the last Serbian reply/,
  );
  cafe.turns[0]!.exerciseId = "exercise.food-cafe.1";
  expect(() => validatePack(pack)).toThrow(/invalid dialogue exercise/);
});

test("keeps unvoiced listening prompts in draft and validates Google pronunciation", () => {
  const pack = validatePack(raw);
  expect(pack.listening).toHaveLength(14);
  const tea = pack.words.find(({ id }) => id === "word.tea")!;
  const prompt = pack.exercises.find(
    ({ audioPrompt }) => audioPrompt === tea.id,
  )!;
  delete tea.pronunciation;
  expect(() => validatePack(pack)).not.toThrow();
  prompt.reviewStatus = "published";
  expect(() => validatePack(pack)).toThrow(
    /published audio exercise requires pronunciation/,
  );
  tea.pronunciation = {
    file: "google-word.tea-example.mp3",
    transcript: "чай",
    locale: "sr-RS",
    source: { kind: "googleCloud", voice: "sr-RS-Chirp3-HD-Kore" },
  };
  expect(() => validatePack(pack)).toThrow(/audio transcript/);
  tea.pronunciation.transcript = "чај";
  expect(() => validatePack(pack)).not.toThrow();
  tea.pronunciation.source.voice = "hr-HR-Chirp3-HD-Kore";
  expect(() => validatePack(pack)).toThrow();
});

test("wraps legacy level sequences and rejects assigning one lesson to multiple courses", () => {
  const pack = validatePack(raw);
  const general = pack.courses[0]!;
  const originalIds = new Set(
    general.levels.flatMap((level) =>
      level.modules.flatMap((module) => module.lessons),
    ),
  );
  expect(originalIds.size).toBe(44);
  const lessons = pack.lessons
    .filter(({ id }) => originalIds.has(id))
    .map((lesson) => {
      const legacyLesson = { ...lesson };
      delete legacyLesson.assessment;
      return legacyLesson;
    });
  const exercises = new Set(
    lessons.flatMap((lesson) =>
      lesson.blocks.flatMap((block) =>
        block.type === "exercise" ? [block.exerciseId] : [],
      ),
    ),
  );
  const legacy = {
    manifest: { ...pack.manifest, schemaVersion: 1 },
    levels: general.levels,
    lessons,
    exercises: pack.exercises.filter(({ id }) => exercises.has(id)),
    words: pack.words.map((word) => ({
      ...word,
      lessons: word.lessons.filter((id) => originalIds.has(id)),
    })),
    grammar: pack.grammar,
    sources: pack.sources,
  };
  const restored = validatePack(legacy);
  expect(restored.manifest.schemaVersion).toBe(2);
  expect(restored.courses).toHaveLength(1);
  expect(restored.courses[0]).toMatchObject({
    id: general.id,
    levels: general.levels,
  });
  const invalid = structuredClone(pack);
  invalid.courses[1]!.levels[0]!.modules[0]!.lessons.push("lesson.history");
  expect(() => validatePack(invalid)).toThrow(/catalog: duplicate reference/);
});

test("covers all course levels with separate authored tests", () => {
  const pack = validatePack(raw);
  const general = pack.courses[0]!;
  expect(
    general.levels.map(
      (level) => level.modules.flatMap((module) => module.lessons).length,
    ),
  ).toEqual([8, 9, 8, 7, 12]);
  const courseIds = new Set(
    general.levels.flatMap((level) =>
      level.modules.flatMap((module) => module.lessons),
    ),
  );
  const lessons = pack.lessons.filter(({ id }) => courseIds.has(id));
  expect(
    lessons.every(
      ({ blocks, assessment }) =>
        blocks.some((block) => block.type === "theory") &&
        assessment?.length === 2,
    ),
  ).toBe(true);
  const final = general.finalAssessment!;
  expect(final).toHaveLength(20);
  const exerciseById = new Map(
    pack.exercises.map((exercise) => [exercise.id, exercise]),
  );
  for (const { id } of general.levels) {
    expect(
      final.filter((entry) => exerciseById.get(entry.exerciseId)?.level === id),
    ).toHaveLength(4);
  }
  const invalid = structuredClone(pack);
  const first = invalid.lessons[0]!;
  first.assessment![0] = first.blocks.find(
    (block) => block.type === "exercise",
  )!.exerciseId;
  expect(() => validatePack(invalid)).toThrow(/must be exclusive/);
  const missingLevel = structuredClone(pack);
  missingLevel.courses[0]!.finalAssessment = final.slice(0, -4);
  expect(() => validatePack(missingLevel)).toThrow(
    /must cover all course levels/,
  );
});

test("migrates a version 1 backup and reloads a personal card with its translation", async () => {
  const repo = database();
  const initial = await repo.load();
  const authored = { wordId: "word.tea", addedAt: 1, schedule: null };
  const old = { ...initial.data, version: 1, cards: [authored] };
  await repo.table("meta").update("current", { version: 1 });
  await repo.table("cards").add(authored);
  const migrated = await repo.load();
  expect(migrated.data).toEqual(backupSchema.parse(old));
  expect(migrated.data.version).toBe(2);
  const personal = {
    wordId: `personal.${crypto.randomUUID()}`,
    addedAt: 2,
    schedule: null,
    customWord: {
      form: { latin: "majica", cyrillic: "мајица" },
      translation: { locale: "ru" as const, text: "футболка" },
    },
  };
  expect(backupSchema.safeParse({ ...old, cards: [personal] }).success).toBe(
    false,
  );
  const updated = backupSchema.parse({
    ...migrated.data,
    cards: [authored, personal],
  });
  await repo.commit(migrated.revision, updated);
  repo.close();
  await repo.open();
  const restored = (await repo.load()).data;
  expect({ ...restored, cards: new Set(restored.cards) }).toEqual({
    ...updated,
    cards: new Set(updated.cards),
  });
});

test("opens the same local profile after reopening and rejects a stale write", async () => {
  const repo = database();
  const original = await repo.load();
  const secondTab = new WebRepository(repo.name);
  try {
    const concurrent = await secondTab.load();
    expect(concurrent.data.profile).toEqual(original.data.profile);
    const data: Backup = {
      ...original.data,
      settings: { ...original.data.settings, locale: "en" },
    };
    await repo.commit(original.revision, data);
    await expect(
      secondTab.commit(concurrent.revision, original.data),
    ).rejects.toThrow("conflict");
    repo.close();
    expect((await secondTab.load()).data).toEqual(data);
  } finally {
    secondTab.close();
  }
});

test("rejects a damaged backup and preserves the current data", async () => {
  const repo = database();
  const original = await repo.load();
  const malformed: Backup = {
    ...original.data,
    reviews: [
      {
        id: crypto.randomUUID(),
        wordId: "word.unknown",
        rating: "good",
        at: 1,
      },
    ],
  };
  expect(backupSchema.safeParse(malformed).success).toBe(false);
  await expect(repo.commit(original.revision, malformed)).rejects.toThrow();
  expect(await repo.load()).toEqual(original);
});

test("rolls back IndexedDB after a write fails during the transaction", async () => {
  const repo = database();
  const original = await repo.load();
  const table = repo.table("cards");
  const fail = () => {
    throw new Error("disk full");
  };
  table.hook("creating", fail);
  try {
    await expect(
      repo.commit(original.revision, {
        ...original.data,
        cards: [{ wordId: "word.tea", addedAt: 1, schedule: null }],
      }),
    ).rejects.toThrow("disk full");
  } finally {
    table.hook("creating").unsubscribe(fail);
  }
  expect(await repo.load()).toEqual(original);
});
