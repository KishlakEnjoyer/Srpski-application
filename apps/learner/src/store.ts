import { create } from "zustand";
import {
  platform,
  RevisionConflict,
  type LearningEngine,
  type LearningRepository,
} from "@srpski/platform-adapters";
import {
  emptyBackup,
  engineQuestion,
  personalWordSchema,
  type Answer,
  type Attempt,
  type Backup,
  type Exercise,
  type Lesson,
  type Progress,
  type Rating,
  type Settings,
  type Snapshot,
} from "@srpski/types";

type Update = (
  data: Backup,
  engine: LearningEngine,
) => Backup | Promise<Backup>;

interface Session {
  snapshot?: Snapshot;
  repository?: LearningRepository;
  engine?: LearningEngine;
  pending: boolean;
  error?: "storageError" | "conflictError" | "sizeError";
  notice?: "imported" | "reset" | "exported";
  open(): Promise<void>;
  update(effect: Update, notice?: Session["notice"]): Promise<boolean>;
  dismiss(): void;
  notify(notice: Session["notice"]): void;
}

export const useLearning = create<Session>((set, get) => ({
  pending: false,
  dismiss: () => set({ error: undefined, notice: undefined }),
  notify: (notice) => set({ notice }),
  open: async () => {
    if (get().pending) return;
    set({ pending: true, error: undefined });
    try {
      const { repository, engine } = await platform();
      set({ repository, engine, snapshot: await repository.load() });
    } catch {
      set({ error: "storageError" });
    } finally {
      set({ pending: false });
    }
  },
  update: async (effect, notice) => {
    const { snapshot, repository, engine, pending } = get();
    if (!snapshot || !repository || !engine || pending) return false;
    set({ pending: true, error: undefined, notice: undefined });
    try {
      const data = await effect(snapshot.data, engine);
      if (data !== snapshot.data) {
        await repository.commit(snapshot.revision, data);
        set({ snapshot: { revision: snapshot.revision + 1, data }, notice });
      }
      return true;
    } catch (error) {
      if (error instanceof RevisionConflict) {
        try {
          set({ snapshot: await repository.load(), error: "conflictError" });
        } catch {
          set({ error: "storageError" });
        }
      } else {
        set({
          error:
            error instanceof Error && error.message === "size"
              ? "sizeError"
              : "storageError",
        });
      }
      return false;
    } finally {
      set({ pending: false });
    }
  },
}));

export function updateSettings(settings: Partial<Settings>) {
  return useLearning.getState().update((data) => ({
    ...data,
    settings: { ...data.settings, ...settings },
  }));
}

export function progressFor(
  data: Backup,
  lesson: Lesson,
): Progress | undefined {
  // Version 2 adds pronunciation to the existing first block. Its steps and practice IDs still match version 1.
  const compatibleVersion =
    lesson.id === "lesson.alphabet" && lesson.version === 2
      ? 1
      : lesson.version;
  return data.progress.find(
    (p) =>
      p.lessonId === lesson.id &&
      (p.lessonVersion === lesson.version ||
        p.lessonVersion === compatibleVersion) &&
      p.step < lesson.blocks.length,
  );
}

function writeProgress(data: Backup, value: Progress): Backup {
  return {
    ...data,
    progress: [
      ...data.progress.filter((p) => p.lessonId !== value.lessonId),
      value,
    ],
  };
}

export function move(lesson: Lesson, step: number, completed = false) {
  return useLearning.getState().update((data) =>
    writeProgress(data, {
      lessonId: lesson.id,
      lessonVersion: lesson.version,
      step,
      completed,
      feedbackId: null,
      updatedAt: Date.now(),
    }),
  );
}

export function submit(
  lesson: Lesson,
  step: number,
  exercise: Exercise,
  answer: Answer,
  durationMs: number,
  hintUsed: boolean,
) {
  return useLearning.getState().update(async (data, engine) => {
    const attempt = await gradeAttempt(
      data,
      engine,
      lesson.id,
      exercise,
      answer,
      durationMs,
      hintUsed,
    );
    return writeProgress(
      { ...data, attempts: [...data.attempts, attempt] },
      {
        lessonId: lesson.id,
        lessonVersion: lesson.version,
        step,
        completed: false,
        feedbackId: attempt.id,
        updatedAt: attempt.at,
      },
    );
  });
}

async function gradeAttempt(
  data: Backup,
  engine: LearningEngine,
  lessonId: string,
  exercise: Exercise,
  answer: Answer,
  durationMs: number,
  hintUsed: boolean,
): Promise<Attempt> {
  const question = engineQuestion(exercise.question, data.settings.locale);
  return {
    id: crypto.randomUUID(),
    lessonId,
    exerciseId: exercise.id,
    exerciseVersion: exercise.version,
    answer,
    at: Date.now(),
    durationMs,
    hintUsed,
    skills: exercise.skills,
    grade: await engine.evaluate(question, answer, data.settings.lenient),
  };
}

export async function submitPractice(
  lessonId: string,
  exercise: Exercise,
  answer: Answer,
  durationMs: number,
  hintUsed: boolean,
) {
  let feedback: Attempt | undefined;
  const saved = await useLearning.getState().update(async (data, engine) => {
    feedback = await gradeAttempt(
      data,
      engine,
      lessonId,
      exercise,
      answer,
      durationMs,
      hintUsed,
    );
    return { ...data, attempts: [...data.attempts, feedback] };
  });
  return saved ? feedback : undefined;
}

export function latestWritingDraft(attempts: Attempt[], exercise: Exercise) {
  let latest: Attempt | undefined;
  for (const attempt of attempts) {
    if (
      attempt.exerciseId === exercise.id &&
      attempt.exerciseVersion === exercise.version &&
      attempt.grade.kind === "needs_review" &&
      (!latest || latest.at <= attempt.at)
    ) {
      latest = attempt;
    }
  }
  return latest?.answer.type === "text" ? latest.answer.value : undefined;
}

export function dueCards(data: Backup, now: number) {
  return data.cards
    .filter((c) => !c.schedule || c.schedule.dueAt <= now)
    .sort(
      (a, b) =>
        Number(!a.schedule) - Number(!b.schedule) ||
        (a.schedule?.dueAt ?? a.addedAt) - (b.schedule?.dueAt ?? b.addedAt) ||
        a.wordId.localeCompare(b.wordId),
    );
}

export function addWords(ids: string[]) {
  return useLearning.getState().update((data) => {
    const current = new Set(data.cards.map((card) => card.wordId));
    const addedAt = Date.now();
    const additions = [...new Set(ids)]
      .filter((id) => !current.has(id))
      .map((wordId) => ({ wordId, addedAt, schedule: null }));
    return additions.length
      ? { ...data, cards: [...data.cards, ...additions] }
      : data;
  });
}

export function addPersonalWord(word: string, translation: string) {
  return useLearning.getState().update(async (data, engine) => {
    const customWord = personalWordSchema.parse({
      form: {
        latin: await engine.toLatin(word),
        cyrillic: await engine.toCyrillic(word),
      },
      translation: { locale: data.settings.locale, text: translation },
    });
    return {
      ...data,
      cards: [
        ...data.cards,
        {
          wordId: `personal.${crypto.randomUUID()}`,
          addedAt: Date.now(),
          schedule: null,
          customWord,
        },
      ],
    };
  });
}

export function reviewWord(wordId: string, rating: Rating) {
  return useLearning.getState().update(async (data, engine) => {
    const card = data.cards.find((c) => c.wordId === wordId);
    const now = Date.now();
    if (!card || (card.schedule && card.schedule.dueAt > now)) return data;
    const schedule = await engine.reschedule(
      card.schedule,
      rating,
      Math.max(card.addedAt, now),
    );
    return {
      ...data,
      cards: data.cards.map((c) =>
        c.wordId === wordId ? { ...c, schedule } : c,
      ),
      reviews: [
        ...data.reviews,
        { id: crypto.randomUUID(), wordId, rating, at: schedule.lastReviewAt },
      ],
    };
  });
}

export function resetLearning() {
  return useLearning
    .getState()
    .update(
      (data) => ({ ...emptyBackup(Date.now()), settings: data.settings }),
      "reset",
    );
}
