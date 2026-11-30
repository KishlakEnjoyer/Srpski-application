import { useState } from "react";
import { CircleCheck, CircleHelp, CircleX, Lightbulb } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { Answer, Attempt, Exercise, Serbian } from "@srpski/types";
import { Button } from "@srpski/ui";
import { exercisesById, rulesById, wordsById } from "../content";
import { latestWritingDraft } from "../store";
import { ContentText, SerbianText, useData } from "./common";
import { SerbianInput } from "./serbian-input";
import { AudioSpeed, PronunciationButton } from "./pronunciation";

export function ExercisePrompt({ exercise }: { exercise: Exercise }) {
  const { prompt, question } = exercise;
  if (question.type === "transliteration" && "latin" in prompt)
    return (
      <SerbianText
        value={prompt}
        script={question.script === "latin" ? "cyrillic" : "latin"}
      />
    );
  return <ContentText value={prompt} />;
}

export function ExerciseView({
  exercise,
  feedback,
  pending,
  onSubmit,
  onNext,
  onRetry,
  showHints = true,
  showReferences = true,
  submitLabel,
  modelAnswer,
}: {
  exercise: Exercise;
  feedback?: Attempt;
  pending: boolean;
  onSubmit(answer: Answer, duration: number, hintUsed: boolean): void;
  onNext?(): void;
  onRetry?(): Promise<boolean>;
  showHints?: boolean;
  showReferences?: boolean;
  submitLabel?: string;
  modelAnswer?: Serbian;
}) {
  const { t } = useTranslation();
  const { settings, attempts } = useData();
  const [started, setStarted] = useState(() => performance.now());
  const [hintUsed, setHintUsed] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const [heard, setHeard] = useState(false);
  const spokenWord = exercise.audioPrompt
    ? wordsById.get(exercise.audioPrompt)
    : undefined;
  const clip = spokenWord?.pronunciation;
  const q = exercise.question;
  const writing = q.type === "guidedWriting";
  const verdict = feedback
    ? feedback.grade.accepted
      ? "correct"
      : feedback.grade.kind === "needs_review"
        ? "review"
        : "incorrect"
    : undefined;
  const shown = feedback?.answer ?? answer;
  const locked = pending || Boolean(feedback);
  const valid =
    (!exercise.audioPrompt || heard) &&
    shown &&
    (shown.type === "text"
      ? shown.value.trim().length > 0
      : q.type === "sentenceOrdering"
        ? shown.values.length === q.options.length
        : q.type === "wordMatching"
          ? shown.values.length === q.left.length
          : shown.values.length > 0);

  const options =
    q.type === "trueFalse"
      ? [
          { id: "true", label: { en: t("true"), ru: t("true") } },
          { id: "false", label: { en: t("false"), ru: t("false") } },
        ]
      : "options" in q
        ? q.options
        : [];

  function toggle(id: string, multiple: boolean) {
    const previous = shown?.type === "choices" ? shown.values : [];
    setAnswer({
      type: "choices",
      values: multiple
        ? previous.includes(id)
          ? previous.filter((value) => value !== id)
          : [...previous, id]
        : [id],
    });
  }

  return (
    <form
      className="exercise-panel"
      data-verdict={verdict}
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && shown && !locked)
          onSubmit(
            shown,
            Math.min(
              86_400_000,
              Math.max(0, Math.round(performance.now() - started)),
            ),
            hintUsed,
          );
      }}
    >
      <p className="section-kicker">{exercise.instructions[settings.locale]}</p>
      {exercise.passage && (
        <p className="exercise-passage">
          <SerbianText value={exercise.passage} />
        </p>
      )}
      <h2>
        <ExercisePrompt exercise={exercise} />
      </h2>
      {clip && (
        <div className="exercise-audio">
          <PronunciationButton clip={clip} onPlaying={() => setHeard(true)} />
          <AudioSpeed />
        </div>
      )}
      {(q.type === "singleChoice" ||
        q.type === "trueFalse" ||
        q.type === "multipleChoice") && (
        <div className="option-grid">
          {options.map((option) => {
            const selected =
              shown?.type === "choices" && shown.values.includes(option.id);
            return (
              <button
                className="option"
                type="button"
                key={option.id}
                disabled={locked || Boolean(clip && !heard)}
                aria-pressed={selected}
                onClick={() => toggle(option.id, q.type === "multipleChoice")}
              >
                <span
                  className={
                    q.type === "multipleChoice" ? "choice-box" : "choice-ring"
                  }
                  aria-hidden="true"
                />
                <ContentText value={option.label} />
              </button>
            );
          })}
        </div>
      )}
      {q.type === "guidedWriting" && (
        <>
          <div className="writing-checklist">
            <h3>{t("writingChecklist")}</h3>
            <ul>
              {q.checklist.map((item) => (
                <li key={item.en}>{item[settings.locale]}</li>
              ))}
            </ul>
          </div>
          {q.buildsOn && (
            <PreviousDrafts refs={q.buildsOn} attempts={attempts} />
          )}
        </>
      )}
      {("accepted" in q || writing) && (
        <SerbianInput
          id={`answer-${exercise.id}`}
          label={t(writing ? "writingAnswer" : "answer")}
          multiline={writing}
          disabled={locked}
          keyboard={
            writing
              ? settings.script
              : q.script === "translation"
                ? undefined
                : q.script === "either"
                  ? settings.script
                  : q.script
          }
          value={shown?.type === "text" ? shown.value : ""}
          onChange={(value) => setAnswer({ type: "text", value })}
        />
      )}
      {q.type === "sentenceOrdering" && (
        <div className="ordering">
          <ol className="order-target" aria-label={t("answer")}>
            {(shown?.type === "ordered" ? shown.values : []).map((id) => {
              const item = options.find((option) => option.id === id)!;
              return (
                <li key={id}>
                  <ContentText value={item.label} />
                </li>
              );
            })}
          </ol>
          <div className="chip-row">
            {options.map((option) => (
              <Button
                key={option.id}
                variant="secondary"
                disabled={
                  locked ||
                  (shown?.type === "ordered" &&
                    shown.values.includes(option.id))
                }
                onClick={() =>
                  setAnswer({
                    type: "ordered",
                    values: [
                      ...(shown?.type === "ordered" ? shown.values : []),
                      option.id,
                    ],
                  })
                }
              >
                <ContentText value={option.label} />
              </Button>
            ))}
            <Button
              variant="ghost"
              disabled={locked || !shown}
              onClick={() => setAnswer(undefined)}
            >
              {t("clearOrder")}
            </Button>
          </div>
        </div>
      )}
      {q.type === "wordMatching" && (
        <div className="matching">
          {q.left.map((option) => {
            const pairs = shown?.type === "pairs" ? shown.values : [];
            const match =
              pairs.find((pair) => pair[0] === option.id)?.[1] ?? "";
            return (
              <label key={option.id}>
                <span>
                  <ContentText value={option.label} />
                </span>
                <select
                  value={match}
                  disabled={locked}
                  onChange={(event) => {
                    const remaining = pairs.filter(
                      (pair) => pair[0] !== option.id,
                    );
                    const value = event.target.value;
                    setAnswer({
                      type: "pairs",
                      values: value
                        ? [...remaining, [option.id, value]]
                        : remaining,
                    });
                  }}
                >
                  <option value="">{t("chooseMatch")}</option>
                  {q.right.map((item) => (
                    <option
                      key={item.id}
                      value={item.id}
                      disabled={pairs.some(
                        (pair) => pair[0] !== option.id && pair[1] === item.id,
                      )}
                    >
                      {"ru" in item.label
                        ? item.label[settings.locale]
                        : settings.script === "both"
                          ? `${item.label.latin} / ${item.label.cyrillic}`
                          : item.label[settings.script]}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      )}
      {showHints &&
        !feedback &&
        exercise.hint &&
        (hintUsed ? (
          <p className="hint">
            <Lightbulb size={16} />
            {exercise.hint[settings.locale]}
          </p>
        ) : (
          <Button
            variant="ghost"
            className="hint-control"
            onClick={() => setHintUsed(true)}
          >
            <Lightbulb size={16} />
            {t("hint")}
          </Button>
        ))}
      {feedback ? (
        <>
          <section className="feedback" aria-live="polite">
            {verdict === "correct" ? (
              <CircleCheck size={22} aria-hidden="true" />
            ) : verdict === "incorrect" ? (
              <CircleX size={22} aria-hidden="true" />
            ) : (
              <CircleHelp size={22} aria-hidden="true" />
            )}
            <div>
              <strong>
                {t(
                  writing && verdict === "review"
                    ? "writingSaved"
                    : feedback.grade.kind,
                )}
              </strong>
              {spokenWord && (
                <p>
                  <SerbianText value={spokenWord.form} />
                </p>
              )}
              <p>{exercise.explanation[settings.locale]}</p>
              {"accepted" in q && feedback.grade.kind !== "correct" && (
                <p className="expected">
                  {t("expected")} ·{" "}
                  {modelAnswer ? (
                    <SerbianText value={modelAnswer} />
                  ) : Array.isArray(q.accepted) ? (
                    q.accepted[0]
                  ) : (
                    q.accepted[settings.locale][0]
                  )}
                </p>
              )}
              {showReferences &&
                exercise.rules.map((id) => {
                  const rule = rulesById.get(id);
                  return (
                    rule && (
                      <Link
                        className="text-link"
                        to={`/reference/${rule.id}`}
                        state={{ from: feedback.lessonId }}
                        key={id}
                      >
                        {t("rule")} · {rule.title[settings.locale]}
                      </Link>
                    )
                  );
                })}
            </div>
          </section>
          <div className="lesson-actions">
            {!feedback.grade.accepted && onRetry && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={async () => {
                  if (await onRetry()) {
                    setAnswer(writing ? feedback.answer : undefined);
                    setHintUsed(false);
                    setStarted(performance.now());
                  }
                }}
              >
                {t(writing ? "writingEdit" : "retry")}
              </Button>
            )}
            {onNext && (
              <Button disabled={pending} onClick={onNext}>
                {t("next")}
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="lesson-actions">
          <Button disabled={!valid || locked} type="submit">
            {submitLabel ?? t(writing ? "writingSave" : "check")}
          </Button>
        </div>
      )}
    </form>
  );
}

function PreviousDrafts({
  refs,
  attempts,
}: {
  refs: string[];
  attempts: Attempt[];
}) {
  const { t } = useTranslation();
  const drafts = refs.flatMap((id) => {
    const source = exercisesById.get(id)!;
    const text = latestWritingDraft(attempts, source);
    return text ? [{ source, text }] : [];
  });
  if (!drafts.length) return null;
  return (
    <details className="reference writing-drafts">
      <summary>{t("writingPrevious")}</summary>
      {drafts.map(({ source, text }) => (
        <blockquote key={source.id}>
          <strong>
            <ContentText value={source.prompt} />
          </strong>
          <p lang="sr">{text}</p>
        </blockquote>
      ))}
    </details>
  );
}
