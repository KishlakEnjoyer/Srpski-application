import { Fragment, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Attempt, Dialogue, Exercise, Serbian } from "@srpski/types";
import { Button } from "@srpski/ui";
import { ScreenTitle, SerbianText, useData } from "../components/common";
import { ExerciseView } from "../components/exercise";
import {
  GooglePronunciationLink,
  PronunciationButton,
} from "../components/pronunciation";
import { exercisesById, lessonsById, pack } from "../content";
import { submitPractice, useLearning } from "../store";
import { Missing } from "./lesson";

const portrait = `${import.meta.env.BASE_URL}brand/mile-practice.png`;
const catalog = "/review/dialogues";

function modelReply(exercise: Exercise): Serbian {
  const question = exercise.question;
  if (question.type !== "singleChoice")
    throw new Error("Expected dialogue choices");
  const label = question.options.find(
    ({ id }) => id === question.correct,
  )?.label;
  if (!label || !("latin" in label))
    throw new Error("Expected a Serbian dialogue reply");
  return label;
}

function canRecall(scene: Dialogue, attempts: Attempt[]) {
  const last = exercisesById.get(scene.turns.at(-1)!.exerciseId)!;
  return attempts.some(
    (attempt) =>
      attempt.exerciseId === last.id &&
      attempt.exerciseVersion === last.version &&
      attempt.grade.accepted,
  );
}

export function DialogueCatalog() {
  const { t } = useTranslation();
  const {
    settings: { locale },
    attempts,
  } = useData();
  return (
    <div className="lesson-view dialogue-view">
      <Link className="text-link back-link" to="/review">
        <ArrowLeft size={16} aria-hidden="true" /> {t("backToReview")}
      </Link>
      <ScreenTitle
        title={t("dialoguesTitle")}
        description={t("dialoguesEntry")}
      />
      <ul className="dialogue-catalog">
        {pack.dialogues?.map((scene) => {
          const path = `${catalog}/${scene.id}`;
          return (
            <li key={scene.id}>
              <Link className="practice-entry" to={path}>
                <div>
                  <h2>{scene.title[locale]}</h2>
                  <p>{scene.setup[locale]}</p>
                </div>
                <span className="dialogue-level">
                  {lessonsById.get(scene.lessonId)?.level.id}
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              {canRecall(scene, attempts) && (
                <Link
                  className="text-link dialogue-recall-link"
                  to={`${path}?mode=recall`}
                >
                  {t("dialogueRecall")}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DialoguePage() {
  const { t } = useTranslation();
  const { sceneId } = useParams();
  const [params] = useSearchParams();
  const {
    settings: { locale },
    attempts,
  } = useData();
  const scene = pack.dialogues?.find(({ id }) => id === sceneId);
  if (!scene) return <Missing />;
  const recall = params.get("mode") === "recall" && canRecall(scene, attempts);
  return (
    <div className="lesson-view dialogue-view">
      <Link className="text-link back-link" to={catalog}>
        <ArrowLeft size={16} aria-hidden="true" /> {t("backToDialogues")}
      </Link>
      <ScreenTitle
        title={scene.title[locale]}
        description={recall ? undefined : scene.setup[locale]}
      />
      {recall ? (
        <DialogueRecall key={scene.id} scene={scene} />
      ) : (
        <DialogueRound key={scene.id} scene={scene} />
      )}
    </div>
  );
}

function DialogueRound({ scene }: { scene: Dialogue }) {
  const { t } = useTranslation();
  const pending = useLearning((state) => state.pending);
  const [position, setPosition] = useState(0);
  const [feedback, setFeedback] = useState<Attempt>();
  const turn = scene.turns[position];
  if (!turn) {
    return (
      <section className="completion" aria-live="polite">
        <h2>{t("dialogueDone")}</h2>
        <div className="lesson-actions">
          <Button asChild>
            <Link to="?mode=recall">{t("dialogueRecall")}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to={catalog}>{t("backToDialogues")}</Link>
          </Button>
        </div>
      </section>
    );
  }
  const exercise = exercisesById.get(turn.exerciseId)!;
  return (
    <>
      {position > 0 && (
        <details className="dialogue-history">
          <summary>{t("dialogueHistory")}</summary>
          <ol>
            {scene.turns.slice(0, position).map((previous) => (
              <li key={previous.exerciseId}>
                <p>
                  <strong>{t("mileName")}</strong>{" "}
                  <SerbianText value={previous.form} />
                </p>
                <p>
                  <strong>{t("dialogueYou")}</strong>{" "}
                  <SerbianText
                    value={modelReply(exercisesById.get(previous.exerciseId)!)}
                  />
                </p>
              </li>
            ))}
          </ol>
        </details>
      )}
      <Fragment key={turn.exerciseId}>
        <MileLine turn={turn} />
        <ExerciseView
          exercise={exercise}
          feedback={feedback}
          pending={pending}
          showReferences={false}
          onSubmit={async (answer, duration, hintUsed) => {
            setFeedback(
              await submitPractice(
                scene.lessonId,
                exercise,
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
          onNext={
            feedback?.grade.accepted
              ? () => {
                  setFeedback(undefined);
                  setPosition(position + 1);
                }
              : undefined
          }
        />
      </Fragment>
    </>
  );
}

function MileLine({ turn }: { turn: Dialogue["turns"][number] }) {
  const { t } = useTranslation();
  const {
    settings: { locale },
  } = useData();
  return (
    <div className="dialogue-line">
      <img src={portrait} alt="" width={144} height={144} />
      <div>
        <p className="dialogue-speaker">{t("mileName")}</p>
        <p className="dialogue-quote" aria-live="polite">
          <q>
            <SerbianText value={turn.form} />
          </q>
        </p>
        <div className="dialogue-tools">
          {turn.pronunciation ? (
            <PronunciationButton clip={turn.pronunciation} />
          ) : (
            <GooglePronunciationLink
              text={turn.form.cyrillic}
              label={t("audioGoogleLine")}
            />
          )}
          <details>
            <summary>
              <span>{t("mileShowTranslation")}</span>
              <span>{t("mileHideTranslation")}</span>
            </summary>
            <p>{turn.translation[locale]}</p>
          </details>
        </div>
      </div>
    </div>
  );
}

function DialogueRecall({ scene }: { scene: Dialogue }) {
  const { t } = useTranslation();
  const pending = useLearning((state) => state.pending);
  const [feedback, setFeedback] = useState<Attempt>();
  const exercise = exercisesById.get(scene.recall)!;
  const last = exercisesById.get(scene.turns.at(-1)!.exerciseId)!;
  return (
    <>
      <ExerciseView
        exercise={exercise}
        modelAnswer={modelReply(last)}
        feedback={feedback}
        pending={pending}
        showHints={false}
        showReferences={false}
        onSubmit={async (answer, duration, hintUsed) => {
          setFeedback(
            await submitPractice(
              scene.lessonId,
              exercise,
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
      />
      {feedback && (
        <Link className="text-link dialogue-recall-link" to={catalog}>
          {t("backToDialogues")}
        </Link>
      )}
    </>
  );
}
