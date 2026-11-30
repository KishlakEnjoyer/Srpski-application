import { ArrowLeft, ArrowRight, Check, Clock3, Plus } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@srpski/ui";
import {
  coursesById,
  courseUrl,
  exercisesById,
  generalCourse,
  lessonsById,
  rulesById,
  sourcesById,
  wordsById,
  type CourseLesson,
} from "../content";
import {
  addWords,
  latestWritingDraft,
  move,
  progressFor,
  submit,
  useLearning,
} from "../store";
import {
  DemoNotice,
  ScreenTitle,
  SerbianText,
  useData,
} from "../components/common";
import { WordList } from "../components/word-list";
import { ExerciseView } from "../components/exercise";
import { AlphabetChart, AlphabetPronunciation } from "../components/alphabet";
import { ContentImage } from "../components/content-image";

export function LessonPage() {
  const { lessonId } = useParams();
  const row = lessonId && lessonsById.get(lessonId);
  return row ? <Lesson key={row.lesson.id} row={row} /> : <Missing />;
}

function Lesson({ row }: { row: CourseLesson }) {
  const { lesson, courseId, number } = row;
  const { t } = useTranslation();
  const data = useData();
  const {
    settings: { locale },
    cards,
  } = data;
  const pending = useLearning((state) => state.pending);
  const progress = progressFor(data, lesson);
  const step = progress?.step ?? 0;
  const completed = progress?.completed ?? false;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step, completed]);
  const introduction = lesson.blocks[0];
  const block = lesson.blocks[step]!;
  const nextLesson = coursesById.get(courseId)?.lessons[number]?.lesson;
  const next = () => {
    if (step + 1 === lesson.blocks.length) return move(lesson, step, true);
    return move(lesson, step + 1);
  };
  const total = lesson.blocks.length;
  const exercise =
    block.type === "exercise" ? exercisesById.get(block.exerciseId) : undefined;
  const attempt = progress?.feedbackId
    ? data.attempts.find(
        (item) =>
          item.id === progress.feedbackId &&
          exercise?.id === item.exerciseId &&
          exercise.version === item.exerciseVersion,
      )
    : undefined;
  const saved = new Set(cards.map((card) => card.wordId));
  const draft =
    completed && exercise?.question.type === "guidedWriting"
      ? latestWritingDraft(data.attempts, exercise)
      : undefined;
  const mainCourse = courseId === generalCourse.id;

  return (
    <div className="lesson-view">
      <Link className="text-link back-link" to={courseUrl(courseId)}>
        <ArrowLeft size={16} /> {t("backCourse")}
      </Link>
      <ScreenTitle title={lesson.title[locale]} />
      {completed ? (
        <section className="completion">
          <div className="metric-icon">
            <Check size={27} />
          </div>
          <h2>{t("lessonDone")}</h2>
          <p>{t("doneSummary")}</p>
          {draft && (
            <blockquote className="completed-draft" lang="sr">
              {draft}
            </blockquote>
          )}
          {lesson.assessment && (
            <div className="lesson-assessment-offer">
              <h3>{t("lessonAssessmentOffer")}</h3>
              <p>{t("lessonAssessmentOptional")}</p>
              <Button asChild>
                <Link to={`/course/${lesson.id}/assessment`}>
                  {t("lessonAssessmentStart")}
                </Link>
              </Button>
            </div>
          )}
          <div className="button-row">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => void move(lesson, 0)}
            >
              {t("restartLesson")}
            </Button>
            {nextLesson ? (
              <Button asChild>
                <Link to={`/course/${nextLesson.id}`}>
                  {t("next")} <ArrowRight size={18} />
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to={mainCourse ? "/review" : "/course"}>
                  {t(mainCourse ? "reviewNow" : "backCatalog")}
                </Link>
              </Button>
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="lesson-track">
            <span>
              <Clock3 size={15} /> {t("minutes", { number: lesson.minutes })}
            </span>
            <label htmlFor="lesson-progress">
              {t("lessonStep", { step: step + 1, total })}
            </label>
            <progress id="lesson-progress" max={total} value={step} />
          </div>
          {block.type === "theory" && (
            <article className="reading-panel">
              <p className="section-kicker">{t("theory")}</p>
              <h2>{block.title[locale]}</h2>
              <p className="lesson-goal">
                <strong>{t("goal")}</strong> {lesson.goal[locale]}
              </p>
              {block.illustration && (
                <figure className="lesson-illustration">
                  <ContentImage image={block.illustration} />
                  <figcaption>{block.illustration.caption[locale]}</figcaption>
                </figure>
              )}
              {block.paragraphs.map((paragraph) => (
                <p key={paragraph.en}>{paragraph[locale]}</p>
              ))}
              {block.examples.map((example) => (
                <blockquote key={example.sr.latin}>
                  <SerbianText value={example.sr} />
                  <small>{example.translation[locale]}</small>
                </blockquote>
              ))}
              {block.pronunciationContrasts && (
                <AlphabetPronunciation
                  contrasts={block.pronunciationContrasts}
                />
              )}
            </article>
          )}
          {block.type === "alphabet" && (
            <section className="reading-panel">
              <div className="section-top alphabet-lesson-header">
                <h2>{block.title[locale]}</h2>
                <Button asChild variant="secondary">
                  <Link to="/review/alphabet">{t("alphabetPractice")}</Link>
                </Button>
              </div>
              <AlphabetChart letters={block.letters} />
            </section>
          )}
          {block.type === "vocabulary" && (
            <section className="lesson-vocabulary">
              <div className="section-top">
                <h2>{t("lessonWords")}</h2>
                <Button
                  variant="secondary"
                  disabled={pending || block.words.every((id) => saved.has(id))}
                  onClick={() => void addWords(block.words)}
                >
                  <Plus size={17} />
                  {t(
                    block.words.every((id) => saved.has(id))
                      ? "addDone"
                      : "addAll",
                  )}
                </Button>
              </div>
              <WordList words={block.words.map((id) => wordsById.get(id)!)} />
            </section>
          )}
          {block.type === "exercise" && exercise && (
            <ExerciseView
              key={`${lesson.id}:${step}`}
              exercise={exercise}
              feedback={attempt}
              pending={pending}
              onSubmit={(answer, duration, hint) =>
                void submit(lesson, step, exercise, answer, duration, hint)
              }
              onNext={() => void next()}
              onRetry={() => move(lesson, step)}
            />
          )}
          {block.type !== "exercise" && (
            <div className="lesson-actions">
              <Button disabled={pending} onClick={() => void next()}>
                {t(step === total - 1 ? "finish" : "next")}{" "}
                <ArrowRight size={17} />
              </Button>
            </div>
          )}
        </>
      )}
      {completed &&
        introduction?.type === "theory" &&
        introduction.pronunciationContrasts && (
          <div className="reading-panel">
            <AlphabetPronunciation
              contrasts={introduction.pronunciationContrasts}
            />
          </div>
        )}
      <details className="reference">
        <summary>{t("sources")}</summary>
        <ul>
          {lesson.sources.map((id) => {
            const source = sourcesById.get(id)!;
            return (
              <li key={id}>
                <a
                  className="text-link"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.title}
                </a>
              </li>
            );
          })}
        </ul>
      </details>
      <DemoNotice />
    </div>
  );
}

export function ReferencePage() {
  const { ruleId } = useParams();
  const { state } = useLocation();
  const { t } = useTranslation();
  const {
    settings: { locale },
  } = useData();
  const rule = ruleId && rulesById.get(ruleId);
  if (!rule) return <Missing />;
  const from: unknown = state?.from;
  const previousLesson =
    typeof from === "string" && lessonsById.has(from) ? from : undefined;
  return (
    <div className="lesson-view">
      <Link
        className="text-link back-link"
        to={previousLesson ? `/course/${previousLesson}` : "/course"}
      >
        <ArrowLeft size={16} />
        {previousLesson ? t("continueLesson") : t("backCatalog")}
      </Link>
      <ScreenTitle title={rule.title[locale]} />
      <article className="reading-panel">
        <p>{rule.explanation[locale]}</p>
        {rule.examples.map((example) => (
          <blockquote key={example.sr.latin}>
            <SerbianText value={example.sr} />
            <small>{example.translation[locale]}</small>
          </blockquote>
        ))}
        {rule.mistakes.length > 0 && (
          <>
            <h2>{t("commonMistakes")}</h2>
            <ul>
              {rule.mistakes.map((mistake) => (
                <li key={mistake.en}>{mistake[locale]}</li>
              ))}
            </ul>
          </>
        )}
      </article>
      <DemoNotice />
    </div>
  );
}

export function Missing() {
  const { t } = useTranslation();
  return (
    <>
      <ScreenTitle title={t("missing")} />
      <Button asChild>
        <Link to="/">{t("home")}</Link>
      </Button>
    </>
  );
}
