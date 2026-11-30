import { z } from "zod";
import { contentId, version, type Locale } from "./learning.ts";

const text = z.string().trim().min(1);
const localized = z.strictObject({ ru: text, en: text });
const illustration = z.strictObject({
  file: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,95}\.(?:png|jpe?g|webp)$/),
  alt: localized,
});
const serbian = z.strictObject({ latin: text, cyrillic: text });
const httpsUrl = z.url({ protocol: /^https$/ });
const pronunciation = z.strictObject({
  file: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,94}\.mp3$/),
  locale: z.literal("sr-RS"),
  transcript: text,
  source: z.strictObject({
    kind: z.literal("googleCloud"),
    voice: z.string().regex(/^sr-RS-(?:Standard-B|Chirp3-HD-[A-Za-z]+)$/),
  }),
});
const visual = z.union([localized, serbian]);
const refs = z.array(contentId);
const level = z.enum(["A0", "A1", "A2", "B1", "B2"]);
const status = z.enum([
  "draft",
  "generated",
  "automated_validated",
  "needs_review",
  "human_reviewed",
  "published",
  "archived",
]);
const metadata = z.object({
  id: contentId,
  version,
  reviewStatus: status,
  sources: refs.min(1),
});
const option = z.strictObject({ id: contentId, label: visual });
const textScript = z.enum(["either", "latin", "cyrillic"]);
const accepted = z.array(text.max(1000)).min(1);
const question = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("singleChoice"),
    options: z.array(option).min(2).max(40),
    correct: contentId,
  }),
  z.strictObject({
    type: z.literal("trueFalse"),
    correct: z.enum(["true", "false"]),
  }),
  z.strictObject({
    type: z.literal("multipleChoice"),
    options: z.array(option).min(3).max(40),
    correct: refs.min(2),
  }),
  z.strictObject({
    type: z.literal("sentenceOrdering"),
    options: z.array(option).min(2).max(40),
    correct: refs.min(2),
  }),
  z.strictObject({
    type: z.literal("wordMatching"),
    left: z.array(option).min(2).max(20),
    right: z.array(option).min(2).max(20),
    correct: z.array(z.tuple([contentId, contentId])).min(2),
  }),
  z.strictObject({
    type: z.literal("fillInBlank"),
    accepted,
    script: textScript,
  }),
  z.strictObject({
    type: z.literal("typedTranslation"),
    accepted,
    script: textScript,
  }),
  z.strictObject({
    type: z.literal("reverseTranslation"),
    accepted: z.strictObject({ ru: accepted, en: accepted }),
    script: z.literal("translation"),
  }),
  z.strictObject({
    type: z.literal("transliteration"),
    accepted,
    script: z.enum(["latin", "cyrillic"]),
  }),
  z.strictObject({
    type: z.literal("guidedWriting"),
    checklist: z.array(localized).min(1).max(8),
    buildsOn: refs.optional(),
  }),
]);
const example = z.strictObject({ sr: serbian, translation: localized });
const pronunciationExample = z.strictObject({ letter: serbian, word: example });
const pronunciationContrast = z.strictObject({
  examples: z.tuple([pronunciationExample, pronunciationExample]),
  note: localized,
});
const milePhrase = metadata.extend(example.shape);
const exercise = metadata.extend({
  level,
  difficulty: z.number().int().min(1).max(5),
  instructions: localized,
  prompt: visual,
  passage: serbian.optional(),
  audioPrompt: contentId.optional(),
  explanation: localized,
  hint: localized.optional(),
  words: refs,
  rules: refs,
  skills: refs.min(1).max(20),
  question,
});
const letter = z.strictObject({
  latin: z.strictObject({
    upper: z.string().regex(/^(?:[A-PR-VZČĆĐŠŽ]|Lj|Nj|Dž)$/u),
    lower: z.string().regex(/^(?:[a-pr-vzčćđšž]|lj|nj|dž)$/u),
  }),
  cyrillic: z.strictObject({
    upper: z.string().regex(/^[АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ]$/u),
    lower: z.string().regex(/^[абвгдђежзијклљмнњопрстћуфхцчџш]$/u),
  }),
  latinPosition: z.number().int().min(1).max(30),
});
const alphabet = z.strictObject({
  type: z.literal("alphabet"),
  title: localized,
  letters: z.array(letter).length(30),
});
const block = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("theory"),
    title: localized,
    paragraphs: z.array(localized).min(1),
    examples: z.array(example),
    pronunciationContrasts: z.array(pronunciationContrast).min(1).optional(),
    illustration: illustration.extend({ caption: localized }).optional(),
  }),
  alphabet,
  z.strictObject({ type: z.literal("vocabulary"), words: refs.min(1) }),
  z.strictObject({ type: z.literal("exercise"), exerciseId: contentId }),
]);
const lesson = metadata.extend({
  prerequisites: refs,
  title: localized,
  summary: localized,
  goal: localized,
  minutes: z.number().int().positive(),
  blocks: z.array(block).min(1).max(1000),
  assessment: refs.min(2).max(20).optional(),
});
const courseLevel = z.strictObject({
  id: level,
  title: localized,
  goals: z.array(localized).min(1),
  mastery: z.array(localized).min(1),
  modules: z
    .array(
      z.strictObject({ id: contentId, title: localized, lessons: refs.min(1) }),
    )
    .min(1),
});
const word = metadata.extend({
  form: serbian,
  partOfSpeech: z.enum([
    "noun",
    "pronoun",
    "interjection",
    "verb",
    "adjective",
    "adverb",
    "phrase",
    "numeral",
  ]),
  level,
  senses: z
    .array(
      z.strictObject({ translation: localized, context: localized.optional() }),
    )
    .min(1),
  examples: z.array(example),
  illustration: illustration.optional(),
  pronunciation: pronunciation.optional(),
  lessons: refs,
  rules: refs,
});
const grammar = metadata.extend({
  slug: contentId,
  category: contentId,
  level,
  title: localized,
  explanation: localized,
  examples: z.array(example).min(1),
  mistakes: z.array(localized),
  relatedRules: refs,
  prerequisites: refs,
  updatedAt: z.iso.date(),
});
const source = z.strictObject({
  id: contentId,
  title: text,
  url: httpsUrl,
  role: z.literal("reference"),
});
export const GENERAL_COURSE_ID = "course.general";
const exerciseRef = z.strictObject({
  lessonId: contentId,
  exerciseId: contentId,
});
const dialogue = metadata.extend({
  lessonId: contentId,
  title: localized,
  setup: localized,
  turns: z
    .array(
      z.strictObject({
        exerciseId: contentId,
        form: serbian,
        translation: localized,
        pronunciation: pronunciation.optional(),
      }),
    )
    .min(2)
    .max(10),
  recall: contentId,
});
const course = z.strictObject({
  id: contentId,
  title: localized,
  summary: localized,
  levels: z.array(courseLevel).min(1),
  finalAssessment: z.array(exerciseRef).min(2).max(100).optional(),
});
const manifest = z.strictObject({
  id: contentId,
  contentVersion: version,
  license: text,
  reviewStatus: status,
});
const materials = z.strictObject({
  lessons: z.array(lesson).min(1),
  exercises: z.array(exercise).min(1),
  words: z.array(word).min(1),
  grammar: z.array(grammar),
  listening: z.array(exerciseRef).min(3).max(100).optional(),
  dialogues: z.array(dialogue).min(1).max(100).optional(),
  milePhrases: z.array(milePhrase).min(2).optional(),
  sources: z.array(source).min(1),
});
const legacyPackSchema = materials.extend({
  manifest: manifest.extend({ schemaVersion: z.literal(1) }),
  levels: z.array(courseLevel).min(1),
});
const packSchema = materials.extend({
  manifest: manifest.extend({ schemaVersion: z.literal(2) }),
  courses: z.array(course).min(1),
});
const packInput = z
  .union([packSchema, legacyPackSchema])
  .transform((input): ContentPack => {
    if ("courses" in input) return input;
    const { levels, manifest, ...materials } = input;
    return {
      ...materials,
      manifest: { ...manifest, schemaVersion: 2 },
      courses: [
        {
          id: GENERAL_COURSE_ID,
          title: { ru: "Сербский с нуля", en: "Serbian from the start" },
          summary: {
            ru: "История, алфавит и последовательные уроки сербского.",
            en: "History, the alphabet, and a sequence of Serbian lessons.",
          },
          levels,
        },
      ],
    };
  });

export function validatePack(input: unknown): ContentPack {
  const pack = packInput.parse(input);
  const ids = new Set<string>();
  const problems: string[] = [];
  const milePhrases = pack.milePhrases ?? [];
  for (const item of [
    ...pack.courses,
    ...pack.courses.flatMap((course) =>
      course.levels.flatMap((level) => level.modules),
    ),
    ...pack.lessons,
    ...pack.exercises,
    ...pack.words,
    ...pack.grammar,
    ...milePhrases,
    ...(pack.dialogues ?? []),
    ...pack.sources,
  ]) {
    if (ids.has(item.id)) problems.push(`duplicate ID ${item.id}`);
    ids.add(item.id);
  }
  const checkRefs = (
    owner: string,
    references: string[],
    scope: readonly { id: string }[],
  ) => {
    if (new Set(references).size !== references.length)
      problems.push(`${owner}: duplicate reference`);
    for (const reference of references) {
      if (!scope.some((item) => item.id === reference))
        problems.push(`${owner}: missing ${reference}`);
    }
  };
  for (const entry of [
    ...pack.lessons,
    ...pack.exercises,
    ...pack.words,
    ...pack.grammar,
    ...milePhrases,
    ...(pack.dialogues ?? []),
  ]) {
    checkRefs(entry.id, entry.sources, pack.sources);
    if (
      pack.manifest.reviewStatus === "published" &&
      !["human_reviewed", "published"].includes(entry.reviewStatus)
    ) {
      problems.push(`${entry.id}: publication requires human review`);
    }
  }
  const orderByLesson = new Map<string, string[]>();
  const levelByLesson = new Map<string, z.infer<typeof level>>();
  const assessmentExercises = new Set<string>();
  const studyExercises = new Set(
    pack.lessons.flatMap((lesson) =>
      lesson.blocks.flatMap((block) =>
        block.type === "exercise" ? [block.exerciseId] : [],
      ),
    ),
  );
  const exercisesById = new Map(
    pack.exercises.map((exercise) => [exercise.id, exercise]),
  );
  const checkAssessment = (
    owner: string,
    lessonId: string,
    exerciseId: string,
  ) => {
    const exercise = exercisesById.get(exerciseId);
    if (!exercise) {
      problems.push(`${owner}: missing assessment exercise ${exerciseId}`);
      return;
    }
    if (studyExercises.has(exerciseId) || assessmentExercises.has(exerciseId)) {
      problems.push(
        `${owner}: assessment exercise ${exerciseId} must be exclusive`,
      );
    }
    assessmentExercises.add(exerciseId);
    if (exercise.level !== levelByLesson.get(lessonId)) {
      problems.push(
        `${owner}: assessment exercise ${exerciseId} does not match lesson level`,
      );
    }
    if (
      ["guidedWriting", "typedTranslation", "reverseTranslation"].includes(
        exercise.question.type,
      )
    ) {
      problems.push(
        `${owner}: assessment requires automatically scored questions`,
      );
    }
  };
  const assignedLessons: string[] = [];
  for (const course of pack.courses) {
    checkRefs(
      course.id,
      course.levels.map(({ id }) => id),
      course.levels,
    );
    const order = course.levels.flatMap((level) =>
      level.modules.flatMap((module) => module.lessons),
    );
    assignedLessons.push(...order);
    for (const id of order) orderByLesson.set(id, order);
    for (const level of course.levels) {
      for (const id of level.modules.flatMap((module) => module.lessons)) {
        levelByLesson.set(id, level.id);
      }
    }
    if (course.finalAssessment) {
      const covered = new Set<string>();
      for (const { lessonId, exerciseId } of course.finalAssessment) {
        if (!order.includes(lessonId)) {
          problems.push(
            `${course.id}: assessment references lesson outside the course: ${lessonId}`,
          );
          continue;
        }
        covered.add(levelByLesson.get(lessonId)!);
        checkAssessment(course.id, lessonId, exerciseId);
      }
      if (course.levels.some(({ id }) => !covered.has(id))) {
        problems.push(
          `${course.id}: final assessment must cover all course levels`,
        );
      }
    }
  }
  checkRefs("catalog", assignedLessons, pack.lessons);
  for (const item of pack.lessons) {
    const order = orderByLesson.get(item.id);
    if (!order) problems.push(`${item.id}: missing from course`);
    checkRefs(item.id, item.prerequisites, pack.lessons);
    if (
      order &&
      item.prerequisites.some(
        (id) =>
          !order.includes(id) || order.indexOf(id) >= order.indexOf(item.id),
      )
    ) {
      problems.push(`${item.id}: prerequisites must come before the lesson`);
    }
    checkRefs(
      item.id,
      item.blocks.flatMap((b) => (b.type === "exercise" ? [b.exerciseId] : [])),
      pack.exercises,
    );
    if (!item.blocks.some((b) => b.type === "exercise"))
      problems.push(`${item.id}: missing practice`);
    for (const exerciseId of item.assessment ?? []) {
      checkAssessment(item.id, item.id, exerciseId);
    }
    for (const b of item.blocks) {
      if (b.type === "vocabulary") checkRefs(item.id, b.words, pack.words);
      if (b.type === "alphabet") {
        const { letters } = b;
        const fields = [
          letters.map((entry) => entry.latin.lower),
          letters.map((entry) => entry.cyrillic.lower),
          letters.map((entry) => entry.latinPosition),
        ];
        if (
          fields.some(
            (values) =>
              new Set<string | number>(values).size !== letters.length,
          ) ||
          letters.some(
            (entry) =>
              entry.latin.upper.toLowerCase() !== entry.latin.lower ||
              entry.cyrillic.upper.toLowerCase() !== entry.cyrillic.lower,
          )
        )
          problems.push(
            `${item.id}: alphabet has duplicate or inconsistent letters`,
          );
      }
    }
  }
  for (const item of pack.exercises) {
    checkRefs(item.id, item.words, pack.words);
    checkRefs(item.id, item.rules, pack.grammar);
    const q = item.question;
    if (q.type === "guidedWriting" && q.buildsOn) {
      checkRefs(
        item.id,
        q.buildsOn,
        pack.exercises.filter(
          (exercise) =>
            exercise.id !== item.id &&
            exercise.question.type === "guidedWriting",
        ),
      );
    }
    if ("options" in q) {
      if (new Set(q.options.map((o) => o.id)).size !== q.options.length)
        problems.push(`${item.id}: duplicate option`);
      checkRefs(
        item.id,
        typeof q.correct === "string" ? [q.correct] : q.correct,
        q.options,
      );
      if (
        q.type === "sentenceOrdering" &&
        q.correct.length !== q.options.length
      )
        problems.push(`${item.id}: incomplete ordering`);
    }
    if (q.type === "wordMatching") {
      checkRefs(
        item.id,
        q.correct.map((p) => p[0]),
        q.left,
      );
      checkRefs(
        item.id,
        q.correct.map((p) => p[1]),
        q.right,
      );
      if (
        q.left.length !== q.correct.length ||
        q.right.length !== q.correct.length
      )
        problems.push(`${item.id}: incomplete matching`);
    }
    if ("accepted" in q) {
      const lists = Array.isArray(q.accepted)
        ? [q.accepted]
        : [q.accepted.ru, q.accepted.en];
      if (
        lists.some(
          (forms) =>
            new Set(forms.map((s) => s.normalize("NFC").toLowerCase())).size !==
            forms.length,
        )
      )
        problems.push(`${item.id}: duplicate answer`);
    }
  }
  const listening = new Set<string>();
  const wordsById = new Map(pack.words.map((word) => [word.id, word]));
  for (const { lessonId, exerciseId } of pack.listening ?? []) {
    const exercise = exercisesById.get(exerciseId);
    const word = exercise?.audioPrompt
      ? wordsById.get(exercise.audioPrompt)
      : undefined;
    if (
      listening.has(exerciseId) ||
      assessmentExercises.has(exerciseId) ||
      studyExercises.has(exerciseId) ||
      !exercise ||
      exercise.question.type !== "singleChoice" ||
      exercise.level !== levelByLesson.get(lessonId) ||
      !word ||
      !exercise.words.includes(word.id) ||
      !word.lessons.includes(lessonId)
    ) {
      problems.push(`listening: invalid audio exercise ${exerciseId}`);
    }
    if (
      !word?.pronunciation &&
      (pack.manifest.reviewStatus === "published" ||
        exercise?.reviewStatus === "published")
    ) {
      problems.push(
        `${exerciseId}: published audio exercise requires pronunciation`,
      );
    }
    listening.add(exerciseId);
  }
  for (const exercise of pack.exercises) {
    if (exercise.audioPrompt && !listening.has(exercise.id))
      problems.push(
        `${exercise.id}: audio prompts belong in listening practice`,
      );
  }
  const dialogueExercises = new Set<string>();
  for (const scene of pack.dialogues ?? []) {
    const sceneLevel = levelByLesson.get(scene.lessonId);
    function checkDialogueExercise(id: string) {
      const item = exercisesById.get(id);
      if (
        dialogueExercises.has(id) ||
        assessmentExercises.has(id) ||
        studyExercises.has(id) ||
        listening.has(id) ||
        !item ||
        !sceneLevel ||
        item.level !== sceneLevel ||
        item.passage ||
        item.audioPrompt
      ) {
        problems.push(`${scene.id}: invalid dialogue exercise ${id}`);
      }
      dialogueExercises.add(id);
      return item?.question;
    }
    let lastReply: string | undefined;
    for (const turn of scene.turns) {
      const reply = checkDialogueExercise(turn.exerciseId);
      if (
        reply?.type !== "singleChoice" ||
        reply.options.some(({ label }) => !("latin" in label))
      ) {
        problems.push(`${scene.id}: replies must be Serbian choices`);
        continue;
      }
      const model = reply.options.find(({ id }) => id === reply.correct)?.label;
      lastReply = model && "latin" in model ? model.latin : undefined;
      if (
        turn.pronunciation &&
        turn.pronunciation.transcript !== turn.form.cyrillic
      ) {
        problems.push(
          `${turn.exerciseId}: audio transcript must match the Cyrillic form`,
        );
      }
    }
    const recall = checkDialogueExercise(scene.recall);
    if (
      recall?.type !== "typedTranslation" ||
      recall.script !== "either" ||
      !lastReply ||
      !recall.accepted.includes(lastReply)
    ) {
      problems.push(`${scene.id}: recall must accept the last Serbian reply`);
    }
  }
  for (const entry of pack.words) {
    checkRefs(entry.id, entry.lessons, pack.lessons);
    checkRefs(entry.id, entry.rules, pack.grammar);
    if (
      entry.pronunciation &&
      entry.pronunciation.transcript !== entry.form.cyrillic
    )
      problems.push(
        `${entry.id}: audio transcript must match the Cyrillic form`,
      );
  }
  for (const entry of pack.grammar) {
    checkRefs(entry.id, entry.relatedRules, pack.grammar);
    checkRefs(entry.id, entry.prerequisites, pack.grammar);
  }
  if (problems.length) throw new Error(problems.join("\n"));
  return pack;
}

export type ContentPack = z.infer<typeof packSchema>;
export type CourseData = z.infer<typeof course>;
export type Lesson = z.infer<typeof lesson>;
export type Dialogue = z.infer<typeof dialogue>;
export type Alphabet = z.infer<typeof alphabet>;
export type PronunciationContrast = z.infer<typeof pronunciationContrast>;
export type Illustration = z.infer<typeof illustration>;
export type Exercise = z.infer<typeof exercise>;
export type Question = z.infer<typeof question>;
export type EngineQuestion =
  | Exclude<Question, { type: "reverseTranslation" | "guidedWriting" }>
  | { type: "reverseTranslation"; script: "translation"; accepted: string[] }
  | { type: "guidedWriting" };

export function engineQuestion(
  question: Question,
  locale: Locale,
): EngineQuestion {
  if (question.type === "guidedWriting") return { type: "guidedWriting" };
  if (question.type === "reverseTranslation") {
    return { ...question, accepted: question.accepted[locale] };
  }
  return question;
}
export type VocabularyWord = z.infer<typeof word>;
export type Visual = z.infer<typeof visual>;
export type Serbian = z.infer<typeof serbian>;
export type Pronunciation = z.infer<typeof pronunciation>;
export type Localized = z.infer<typeof localized>;
