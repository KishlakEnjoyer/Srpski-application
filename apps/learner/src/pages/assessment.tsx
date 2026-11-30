import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Attempt, Exercise } from "@srpski/types";
import { Button } from "@srpski/ui";
import { ScreenTitle, SerbianText, useData } from "../components/common";
import { ExercisePrompt, ExerciseView } from "../components/exercise";
import { coursesById, courseUrl, exercisesById, lessonsById } from "../content";
import { progressFor, submitPractice, useLearning } from "../store";
import { Missing } from "./lesson";

type AssessmentQuestion = { lessonId: string; exercise: Exercise };

function AssessmentRound({
  questions,
  showLevels,
  continueTo,
  continueLabel,
}: {
  questions: AssessmentQuestion[];
  showLevels: boolean;
  continueTo: string;
  continueLabel: string;
}) {
  const { t } = useTranslation();
  const { settings } = useData();
  const pending = useLearning((state) => state.pending);
  const [answers, setAnswers] = useState<Attempt[]>([]);
  const current = questions[answers.length];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [answers.length]);

  if (current)
    return (
      <>
        <p className="assessment-status" aria-live="polite">
          {t("practiceStep", {
            step: answers.length + 1,
            total: questions.length,
          })}
        </p>
        <ExerciseView
          key={current.exercise.id}
          exercise={current.exercise}
          pending={pending}
          showHints={false}
          showReferences={false}
          submitLabel={t(
            answers.length + 1 === questions.length
              ? "assessmentFinish"
              : "assessmentAnswer",
          )}
          onSubmit={async (answer, duration, hint) => {
            const attempt = await submitPractice(
              current.lessonId,
              current.exercise,
              answer,
              duration,
              hint,
            );
            if (attempt) setAnswers((previous) => [...previous, attempt]);
          }}
        />
      </>
    );

  const correct = answers.filter((attempt) => attempt.grade.accepted).length;
  const levels = new Map<string, { correct: number; total: number }>();
  for (const [index, { exercise }] of questions.entries()) {
    const score = levels.get(exercise.level) ?? { correct: 0, total: 0 };
    score.total++;
    if (answers[index]?.grade.accepted) score.correct++;
    levels.set(exercise.level, score);
  }
  return (
    <>
      <section className="completion" aria-live="polite">
        <h2>{t("assessmentDone")}</h2>
        <p>{t("practiceResult", { correct, total: questions.length })}</p>
        {showLevels && (
          <dl className="assessment-levels">
            {Array.from(levels, ([level, score]) => (
              <div key={level}>
                <dt>{level}</dt>
                <dd>
                  <span aria-hidden="true">
                    {score.correct}/{score.total}
                  </span>
                  <span className="sr-only">{t("practiceResult", score)}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Button asChild className="assessment-continue">
          <Link to={continueTo}>
            {continueLabel} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Button>
        <Button variant="ghost" size="small" onClick={() => setAnswers([])}>
          {t("assessmentRetry")}
        </Button>
      </section>
      <section
        className="assessment-review"
        aria-labelledby="assessment-review-title"
      >
        <h2 id="assessment-review-title">{t("assessmentReview")}</h2>
        <ol>
          {questions.map(({ exercise }, index) => {
            const attempt = answers[index]!;
            const question = exercise.question;
            const written =
              question.type === "transliteration" ||
              question.type === "fillInBlank";
            return (
              <li key={exercise.id}>
                <details>
                  <summary
                    data-verdict={
                      attempt.grade.accepted ? "correct" : "incorrect"
                    }
                  >
                    {t("assessmentQuestion", { number: index + 1 })} ·{" "}
                    {t(attempt.grade.kind)}
                  </summary>
                  {exercise.passage && (
                    <p className="exercise-passage">
                      <SerbianText value={exercise.passage} />
                    </p>
                  )}
                  <p>
                    <ExercisePrompt exercise={exercise} />
                  </p>
                  {written && attempt.answer.type === "text" && (
                    <p>
                      {t("answer")}{" "}
                      <span lang="sr">{attempt.answer.value}</span>
                    </p>
                  )}
                  {written && (
                    <p>
                      {t("assessmentModelAnswer")}{" "}
                      <span
                        lang={
                          question.script === "either"
                            ? "sr"
                            : question.script === "latin"
                              ? "sr-Latn"
                              : "sr-Cyrl"
                        }
                      >
                        {question.accepted[0]}
                      </span>
                    </p>
                  )}
                  <p>{exercise.explanation[settings.locale]}</p>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}

export function AssessmentPage() {
  const { courseId, lessonId } = useParams();
  const { t } = useTranslation();
  const data = useData();
  const { locale } = data.settings;
  const course = courseId ? coursesById.get(courseId) : undefined;
  const row = lessonId ? lessonsById.get(lessonId) : undefined;
  const refs =
    row?.lesson.assessment?.map((exerciseId) => ({
      exerciseId,
      lessonId: row.lesson.id,
    })) ?? course?.finalAssessment;
  if (!refs) return <Missing />;
  const back = row ? `/course/${row.lesson.id}` : courseUrl(course!.id);
  const nextLesson =
    row && coursesById.get(row.courseId)?.lessons[row.number]?.lesson;
  const questions = refs.map(({ lessonId, exerciseId }) => ({
    lessonId,
    exercise: exercisesById.get(exerciseId)!,
  }));
  return (
    <div className="lesson-view">
      <Link className="text-link back-link" to={back}>
        <ArrowLeft size={16} aria-hidden="true" />{" "}
        {t(row ? "assessmentBackLesson" : "backCourse")}
      </Link>
      <ScreenTitle
        title={t(row ? "lessonAssessment" : "courseAssessment")}
        description={(row?.lesson ?? course)?.title[locale]}
      />
      {row && !progressFor(data, row.lesson)?.completed ? (
        <p>{t("lessonAssessmentAfterLesson")}</p>
      ) : (
        <AssessmentRound
          key={row?.lesson.id ?? course!.id}
          questions={questions}
          showLevels={!row}
          continueTo={
            nextLesson
              ? `/course/${nextLesson.id}`
              : courseUrl(row?.courseId ?? course!.id)
          }
          continueLabel={t(nextLesson ? "continueLesson" : "backCourse")}
        />
      )}
    </div>
  );
}
