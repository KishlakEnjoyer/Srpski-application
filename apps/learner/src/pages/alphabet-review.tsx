import { useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { Alphabet } from "@srpski/types";
import { Button } from "@srpski/ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  AlphabetChart,
  alphabetScripts,
  LetterForm,
  otherScript,
  type AlphabetScript,
} from "../components/alphabet";
import { ScreenTitle } from "../components/common";
import { alphabetLesson, starterAlphabet } from "../content";
import { Missing } from "./lesson";

function shuffledLetters(letters: Alphabet["letters"]) {
  const shuffled = [...letters];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const next = Math.floor(Math.random() * (index + 1));
    const letter = shuffled[index]!;
    shuffled[index] = shuffled[next]!;
    shuffled[next] = letter;
  }
  return shuffled;
}

function AlphabetSession({
  letters,
  script,
}: {
  letters: Alphabet["letters"];
  script: AlphabetScript;
}) {
  const { t } = useTranslation();
  const [queue, setQueue] = useState(() => shuffledLetters(letters));
  const [revealed, setRevealed] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);
  const [current, ...remaining] = queue;

  function advance(repeat: boolean) {
    if (!current || !revealed) return;
    setQueue(repeat ? [...remaining, current] : remaining);
    setRevealed(false);
    primary.current?.focus();
  }

  return (
    <section className="letter-practice">
      {current ? (
        <>
          <div
            className="letter-practice-status"
            aria-live="polite"
            aria-atomic="true"
          >
            <p>
              {t("alphabetProgress", {
                done: letters.length - queue.length,
                total: letters.length,
              })}
            </p>
            <h2>{t(script === "latin" ? "recallCyrillic" : "recallLatin")}</h2>
            <div className="letter-practice-pair">
              <div className="letter-prompt">
                <LetterForm forms={current} script={script} />
              </div>
              {revealed && (
                <>
                  <span className="letter-correspondence" aria-hidden="true">
                    =
                  </span>
                  <div className="letter-answer">
                    <LetterForm forms={current} script={otherScript(script)} />
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="button-row letter-practice-actions">
            <Button
              ref={primary}
              onClick={() => (revealed ? advance(false) : setRevealed(true))}
            >
              {t(revealed ? "alphabetRecalled" : "reveal")}
            </Button>
            {revealed && (
              <Button variant="secondary" onClick={() => advance(true)}>
                {t("alphabetRepeatLetter")}
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="letter-practice-status" role="status">
          <h2>{t("alphabetComplete", { total: letters.length })}</h2>
          <Button
            variant="secondary"
            onClick={() => setQueue(shuffledLetters(letters))}
          >
            {t("alphabetNewRound")}
          </Button>
        </div>
      )}
    </section>
  );
}

export function AlphabetReview() {
  const { t } = useTranslation();
  const [script, setScript] = useState<AlphabetScript>("cyrillic");
  if (!starterAlphabet || !alphabetLesson) return <Missing />;

  return (
    <div className="lesson-view">
      <Link to="/review" className="text-link back-link">
        <ArrowLeft size={16} /> {t("backToReview")}
      </Link>
      <ScreenTitle
        title={t("alphabetPractice")}
        description={t("alphabetPracticeHelp")}
      />
      <div
        className="alphabet-toolbar"
        role="group"
        aria-label={t("alphabetDirection")}
      >
        {alphabetScripts.map((source) => (
          <Button
            key={source}
            variant={script === source ? "secondary" : "ghost"}
            aria-pressed={script === source}
            onClick={() => setScript(source)}
          >
            {t(source === "latin" ? "latinToCyrillic" : "cyrillicToLatin")}
          </Button>
        ))}
      </div>
      <AlphabetSession
        key={script}
        letters={starterAlphabet.letters}
        script={script}
      />
      <details className="alphabet-reference">
        <summary>{t("alphabetOpenChart")}</summary>
        <AlphabetChart letters={starterAlphabet.letters} />
      </details>
      <Link to={`/course/${alphabetLesson.id}`} className="text-link">
        {t("alphabetBackToLesson")}
      </Link>
    </div>
  );
}
