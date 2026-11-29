import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Attempt, Exercise } from "@srpski/types";
import { Button } from "@srpski/ui";
import { DemoNotice, ScreenTitle, useData } from "../components/common";
import { ExerciseView } from "../components/exercise";
import {
  availableLevels,
  coursesById,
  courseUrl,
  exercisesById,
  lessons,
  listeningQuestions,
  type Course,
} from "../content";
import { progressFor, submitPractice, useLearning } from "../store";

const items = lessons
  .flatMap(({ lesson, level, courseId }) =>
    lesson.blocks.flatMap((block, step) =>
      block.type === "exercise"
        ? [
            {
              lessonId: lesson.id,
              level: level.id,
              courseId,
              step,
              exercise: exercisesById.get(block.exerciseId)!,
            },
          ]
        : [],
    ),
  )
  .filter(({ exercise }) => exercise.question.type !== "guidedWriting");

type PracticeQuestion = { lessonId: string; exercise: Exercise };

function randomQuestions(pool: PracticeQuestion[], limit: number) {
  const remaining = [
    ...new Map(pool.map((item) => [item.exercise.id, item])).values(),
  ];
  const questions: PracticeQuestion[] = [];
  while (questions.length < limit && remaining.length > 0) {
    const index = Math.floor(Math.random() * remaining.length);
    questions.push(remaining.splice(index, 1)[0]!);
  }
  return questions;
}

function PracticeRound({
  questions,
  hints,
  onClose,
}: {
  questions: PracticeQuestion[];
  hints: boolean;
  onClose(): void;
}) {
  const { t } = useTranslation();
  const pending = useLearning((state) => state.pending);
  const [position, setPosition] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<Attempt>();
  const current = questions[position];
  if (!current)
    return (
      <section className="completion" aria-live="polite">
        <h2>{t("practiceDone")}</h2>
        <p>{t("practiceResult", { correct, total: questions.length })}</p>
        <Button onClick={onClose}>{t("practiceNew")}</Button>
      </section>
    );
  return (
    <>
      <div className="practice-round-top">
        <p aria-live="polite">
          {t("practiceStep", { step: position + 1, total: questions.length })}
        </p>
        <Button
          variant="ghost"
          size="small"
          disabled={pending}
          onClick={onClose}
        >
          {t("practiceEnd")}
        </Button>
      </div>
      <ExerciseView
        key={current.exercise.id}
        exercise={current.exercise}
        feedback={feedback}
        pending={pending}
        showHints={hints}
        showReferences={false}
        onSubmit={async (answer, duration, hintUsed) => {
          setFeedback(
            await submitPractice(
              current.lessonId,
              current.exercise,
              answer,
              duration,
              hintUsed,
            ),
          );
        }}
        onRetry={async () => {
          setFeedback(undefined);
          return true;
        }}
        onNext={() => {
          if (feedback?.grade.accepted) setCorrect(correct + 1);
          setFeedback(undefined);
          setPosition(position + 1);
        }}
      />
    </>
  );
}

export function Practice() {
  const [params] = useSearchParams();
  const course = coursesById.get(params.get("course") ?? "");
  const mode = params.get("mode") === "studied" ? "studied" : "all";
  return (
    <PracticeSetup
      key={`${course?.id ?? ""}:${mode}`}
      course={course}
      initialMode={mode}
    />
  );
}

export function ListeningPractice() {
  const { t } = useTranslation();
  const [round, setRound] = useState<PracticeQuestion[]>();
  return (
    <div className="lesson-view practice-view">
      <Link className="text-link back-link" to="/review">
        <ArrowLeft size={16} aria-hidden="true" /> {t("backToReview")}
      </Link>
      <ScreenTitle
        title={t("listeningTitle")}
        description={t("listeningEntry")}
      />
      {round ? (
        <PracticeRound
          questions={round}
          hints={false}
          onClose={() => setRound(undefined)}
        />
      ) : listeningQuestions.length ? (
        <Button
          onClick={() => setRound(randomQuestions(listeningQuestions, 5))}
        >
          {t("listeningBegin")}
        </Button>
      ) : (
        <p>{t("audioUnavailable")}</p>
      )}
    </div>
  );
}

function PracticeSetup({
  course,
  initialMode,
}: {
  course?: Course;
  initialMode: string;
}) {
  const { t } = useTranslation();
  const data = useData();
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState("");
  const [mode, setMode] = useState(initialMode);
  const [limit, setLimit] = useState(10);
  const [hints, setHints] = useState(true);
  const [round, setRound] = useState<PracticeQuestion[]>();
  const topics = (course?.lessons ?? lessons).filter(
    (row) => !level || row.level.id === level,
  );
  const lessonProgress = new Map(
    topics.map(({ lesson }) => [lesson.id, progressFor(data, lesson)]),
  );
  const latest = new Map<string, Attempt>();
  for (const attempt of data.attempts) {
    if ((latest.get(attempt.exerciseId)?.at ?? -1) <= attempt.at)
      latest.set(attempt.exerciseId, attempt);
  }
  const pool = items.filter((item) => {
    if (
      (course && item.courseId !== course.id) ||
      (level && item.level !== level) ||
      (topic && item.lessonId !== topic)
    )
      return false;
    const attempt = latest.get(item.exercise.id);
    const current =
      attempt?.exerciseVersion === item.exercise.version ? attempt : undefined;
    if (mode === "studied") {
      const progress = lessonProgress.get(item.lessonId);
      return (
        progress &&
        (progress.completed ||
          item.step < progress.step ||
          (item.step === progress.step && progress.feedbackId !== null))
      );
    }
    if (mode === "mistakes")
      return (
        current &&
        !current.grade.accepted &&
        current.grade.kind !== "needs_review"
      );
    return true;
  });
  return (
    <div className="lesson-view practice-view">
      <Link
        className="text-link back-link"
        to={course ? courseUrl(course.id) : "/review"}
      >
        <ArrowLeft size={16} aria-hidden="true" />{" "}
        {t(course ? "backCourse" : "backToReview")}
      </Link>
      <ScreenTitle
        title={t("practiceSessions")}
        description={course?.title[data.settings.locale]}
      />
      {round ? (
        <PracticeRound
          questions={round}
          hints={hints}
          onClose={() => setRound(undefined)}
        />
      ) : (
        <>
          <form
            className="practice-config"
            onSubmit={(event) => {
              event.preventDefault();
              if (pool.length) setRound(randomQuestions(pool, limit));
            }}
          >
            <div className="practice-fields">
              <label>
                {t("practiceLevel")}
                <select
                  value={level}
                  onChange={(event) => {
                    setLevel(event.target.value);
                    setTopic("");
                  }}
                >
                  <option value="">{t("practiceAllLevels")}</option>
                  {(course?.levels.map(({ id }) => id) ?? availableLevels).map(
                    (id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                {t("practiceTopic")}
                <select
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                >
                  <option value="">{t("practiceAllTopics")}</option>
                  {topics.map(({ lesson }) => (
                    <option key={lesson.id} value={lesson.id}>
                      {lesson.title[data.settings.locale]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("practiceMode")}
                <select
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                >
                  <option value="all">{t("practiceRandom")}</option>
                  <option value="studied">{t("practiceStudied")}</option>
                  <option value="mistakes">{t("practiceMistakes")}</option>
                </select>
              </label>
              <label>
                {t("practiceCount")}
                <select
                  value={limit}
                  onChange={(event) => setLimit(Number(event.target.value))}
                >
                  {[5, 10, 20].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="practice-hints">
              <input
                type="checkbox"
                checked={hints}
                onChange={(event) => setHints(event.target.checked)}
              />
              {t("practiceAllowHints")}
            </label>
            <div className="practice-start">
              <Button type="submit" disabled={!pool.length}>
                {t("practiceBegin")}
              </Button>
              <p aria-live="polite">
                {pool.length
                  ? t("practiceAvailable", {
                      count: Math.min(pool.length, limit),
                    })
                  : t(
                      mode === "studied"
                        ? "practiceStudiedEmpty"
                        : "practiceEmpty",
                    )}
              </p>
            </div>
          </form>
          <DemoNotice />
        </>
      )}
    </div>
  );
}
