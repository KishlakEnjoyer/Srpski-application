import { z } from "zod";

export const contentId = z.string().regex(/^[a-z0-9._-]{1,100}$/);
export const localeSchema = z.enum(["ru", "en"]);
export const scriptSchema = z.enum(["latin", "cyrillic", "both"]);
export const themeSchema = z.enum(["system", "light", "dark"]);
const uuid = z.uuid();
const time = z.number().int().min(0).max(253_402_300_799_999);
const uint = z.number().int().min(0).max(4_294_967_295);
export const version = uint.min(1);
export const settingsSchema = z.strictObject({
  locale: localeSchema,
  theme: themeSchema,
  script: scriptSchema,
  lenient: z.boolean(),
});
export const answerSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("text"), value: z.string().max(1_000) }),
  z.strictObject({
    type: z.literal("choices"),
    values: z.array(contentId).max(40),
  }),
  z.strictObject({
    type: z.literal("ordered"),
    values: z.array(contentId).max(40),
  }),
  z.strictObject({
    type: z.literal("pairs"),
    values: z.array(z.tuple([contentId, contentId])).max(40),
  }),
]);
export const gradeSchema = z
  .strictObject({
    kind: z.enum([
      "correct",
      "incorrect",
      "partially_correct",
      "diacritic_error",
      "wrong_word_order",
      "unsupported_answer",
      "needs_review",
    ]),
    accepted: z.boolean(),
  })
  .refine(
    ({ kind, accepted }) =>
      kind === "diacritic_error" || accepted === (kind === "correct"),
  );
export const scheduleSchema = z
  .strictObject({
    dueAt: time,
    lastReviewAt: time,
    intervalDays: uint.max(365),
    repetitions: uint.min(1),
    lapses: uint,
    difficulty: uint.min(1).max(5),
  })
  .refine((s) => s.dueAt >= s.lastReviewAt && s.lapses <= s.repetitions);
export const ratingSchema = z.enum(["again", "hard", "good", "easy"]);

const attempt = z.strictObject({
  id: uuid,
  lessonId: contentId,
  exerciseId: contentId,
  exerciseVersion: version,
  answer: answerSchema,
  grade: gradeSchema,
  durationMs: uint.max(86_400_000),
  hintUsed: z.boolean(),
  skills: z.array(contentId).max(20),
  at: time,
});
const progress = z.strictObject({
  lessonId: contentId,
  lessonVersion: version,
  step: uint.max(10_000),
  completed: z.boolean(),
  feedbackId: uuid.nullable(),
  updatedAt: time,
});
const personalWordText = z
  .string()
  .min(1)
  .max(240)
  .refine((s) => s === s.trim());
export const personalWordSchema = z.strictObject({
  form: z.strictObject({ latin: personalWordText, cyrillic: personalWordText }),
  translation: z.strictObject({ locale: localeSchema, text: personalWordText }),
});
const cardFields = z.strictObject({
  wordId: contentId,
  addedAt: time,
  schedule: scheduleSchema.nullable(),
});
const card = cardFields
  .extend({ customWord: personalWordSchema.optional() })
  .refine((c) => !c.schedule || c.schedule.lastReviewAt >= c.addedAt);
const review = z.strictObject({
  id: uuid,
  wordId: contentId,
  rating: ratingSchema,
  at: time,
});
const backupFields = z.strictObject({
  profile: z.strictObject({ id: uuid, createdAt: time }),
  settings: settingsSchema,
  attempts: z.array(attempt),
  progress: z.array(progress),
  reviews: z.array(review),
});
export const backupSchema = z
  .discriminatedUnion("version", [
    backupFields.extend({
      version: z.literal(1),
      cards: z.array(
        cardFields.refine(
          (c) => !c.schedule || c.schedule.lastReviewAt >= c.addedAt,
        ),
      ),
    }),
    backupFields.extend({ version: z.literal(2), cards: z.array(card) }),
  ])
  .transform((data) => {
    const cards: z.infer<typeof card>[] = data.cards;
    return { ...data, version: 2 as const, cards };
  })
  .superRefine((data, ctx) => {
    const attempts = new Map(data.attempts.map((a) => [a.id, a]));
    const cards = new Set(data.cards.map((c) => c.wordId));
    const issue = (field: string) =>
      ctx.addIssue({
        code: "custom",
        path: [field],
        message: "Duplicate ID or invalid record reference",
      });
    if (attempts.size !== data.attempts.length) issue("attempts");
    if (
      cards.size !== data.cards.length ||
      data.cards.some(
        (c) =>
          c.customWord &&
          (!c.wordId.startsWith("personal.") ||
            !uuid.safeParse(c.wordId.slice("personal.".length)).success),
      )
    )
      issue("cards");
    if (
      new Set(data.reviews.map((r) => r.id)).size !== data.reviews.length ||
      data.reviews.some((r) => !cards.has(r.wordId))
    )
      issue("reviews");
    if (
      new Set(data.progress.map((p) => p.lessonId)).size !==
        data.progress.length ||
      data.progress.some(
        (p) =>
          p.feedbackId &&
          (p.completed || attempts.get(p.feedbackId)?.lessonId !== p.lessonId),
      )
    )
      issue("progress");
  });
export const snapshotSchema = z.strictObject({
  revision: uint,
  data: backupSchema,
});
export const BACKUP_LIMIT = 5 * 1024 * 1024;

export function emptyBackup(now: number, locale: Locale = "ru"): Backup {
  return {
    version: 2,
    profile: { id: crypto.randomUUID(), createdAt: now },
    settings: { locale, theme: "system", script: "latin", lenient: false },
    attempts: [],
    progress: [],
    cards: [],
    reviews: [],
  };
}

export type Locale = z.infer<typeof localeSchema>;
export type Script = z.infer<typeof scriptSchema>;
export type Theme = z.infer<typeof themeSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type Grade = z.infer<typeof gradeSchema>;
export type Schedule = z.infer<typeof scheduleSchema>;
export type Rating = z.infer<typeof ratingSchema>;
export type Attempt = z.infer<typeof attempt>;
export type Progress = z.infer<typeof progress>;
export type Card = z.infer<typeof card>;
export type PersonalWord = z.infer<typeof personalWordSchema>;
export type Backup = z.infer<typeof backupSchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
