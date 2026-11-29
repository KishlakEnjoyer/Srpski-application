import raw from "../../../content/seed/starter.json";
import {
  GENERAL_COURSE_ID,
  validatePack,
  type Card,
  type PersonalWord,
  type VocabularyWord,
} from "@srpski/types";

export const pack = validatePack(raw);
const lessonDataById = new Map(
  pack.lessons.map((lesson) => [lesson.id, lesson]),
);
export const courses = pack.courses.map((course) => ({
  ...course,
  lessons: course.levels
    .flatMap((level) =>
      level.modules.flatMap((module) =>
        module.lessons.map((id) => ({
          lesson: lessonDataById.get(id)!,
          module,
          level,
        })),
      ),
    )
    .map((row, index) => ({ ...row, courseId: course.id, number: index + 1 })),
}));
export type Course = (typeof courses)[number];
export type CourseLesson = Course["lessons"][number];
export const coursesById = new Map(
  courses.map((course) => [course.id, course]),
);
export const generalCourse = coursesById.get(GENERAL_COURSE_ID) ?? courses[0]!;
export const lessons = courses.flatMap((course) => course.lessons);
export const lessonsById = new Map(lessons.map((row) => [row.lesson.id, row]));
export const availableLevels = Array.from(
  new Set(lessons.map(({ level }) => level.id)),
).sort();

export function courseUrl(courseId: string) {
  return `/course/path/${courseId}`;
}

export function levelRange(course: Course) {
  const first = course.levels[0]!.id;
  const last = course.levels.at(-1)!.id;
  return first === last ? first : `${first}–${last}`;
}
export const wordsById = new Map(pack.words.map((word) => [word.id, word]));
export type DisplayWord = VocabularyWord | (PersonalWord & { id: string });

export function wordForCard(card: Card): DisplayWord | undefined {
  return card.customWord
    ? { id: card.wordId, ...card.customWord }
    : wordsById.get(card.wordId);
}
export const exercisesById = new Map(
  pack.exercises.map((exercise) => [exercise.id, exercise]),
);
export const listeningQuestions = (pack.listening ?? []).flatMap(
  ({ lessonId, exerciseId }) => {
    const exercise = exercisesById.get(exerciseId)!;
    return exercise.audioPrompt &&
      wordsById.get(exercise.audioPrompt)?.pronunciation
      ? [{ lessonId, exercise }]
      : [];
  },
);
export const rulesById = new Map(pack.grammar.map((rule) => [rule.id, rule]));
export const sourcesById = new Map(
  pack.sources.map((source) => [source.id, source]),
);
export const alphabetLesson = pack.lessons.find(
  (lesson) => lesson.id === "lesson.alphabet",
);
export const starterAlphabet = alphabetLesson?.blocks.find(
  (block) => block.type === "alphabet",
);
