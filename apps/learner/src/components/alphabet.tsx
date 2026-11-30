import { useState } from "react";
import type { Alphabet, PronunciationContrast } from "@srpski/types";
import { Button } from "@srpski/ui";
import { useTranslation } from "react-i18next";
import { SerbianText, useLocale } from "./common";
import { GooglePronunciationLink } from "./pronunciation";

export type AlphabetScript = "cyrillic" | "latin";

export const alphabetScripts = ["cyrillic", "latin"] as const;

export function otherScript(script: AlphabetScript): AlphabetScript {
  return script === "cyrillic" ? "latin" : "cyrillic";
}

export function LetterForm({
  forms,
  script,
}: {
  forms: Alphabet["letters"][number];
  script: AlphabetScript;
}) {
  return (
    <span
      className="letter-form"
      lang={script === "latin" ? "sr-Latn" : "sr-Cyrl"}
    >
      <strong>{forms[script].upper}</strong> {forms[script].lower}
    </span>
  );
}

export function AlphabetChart({ letters }: { letters: Alphabet["letters"] }) {
  const { t } = useTranslation();
  const [order, setOrder] = useState<AlphabetScript>("cyrillic");
  const ordered =
    order === "latin"
      ? [...letters].sort(
          (left, right) => left.latinPosition - right.latinPosition,
        )
      : letters;
  return (
    <div className="alphabet-chart">
      <div
        className="alphabet-toolbar"
        role="group"
        aria-label={t("alphabetOrder")}
      >
        <span>{t("alphabetOrder")}</span>
        {alphabetScripts.map((script) => (
          <Button
            key={script}
            size="small"
            variant={order === script ? "secondary" : "ghost"}
            aria-pressed={order === script}
            onClick={() => setOrder(script)}
          >
            {t(script)}
          </Button>
        ))}
      </div>
      <ol className="alphabet-grid" role="list" aria-label={t("alphabetPairs")}>
        {ordered.map((forms) => (
          <li key={forms.cyrillic.lower}>
            <LetterForm forms={forms} script={order} />
            <span className="letter-correspondence" aria-hidden="true">
              =
            </span>
            <LetterForm forms={forms} script={otherScript(order)} />
          </li>
        ))}
      </ol>
    </div>
  );
}

export function AlphabetPronunciation({
  contrasts,
}: {
  contrasts: PronunciationContrast[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <section
      className="alphabet-pronunciation"
      aria-labelledby="alphabet-pronunciation-title"
    >
      <h3 id="alphabet-pronunciation-title">{t("alphabetPronunciation")}</h3>
      {contrasts.map(({ examples, note }) => (
        <div className="sound-contrast" key={examples[0].letter.cyrillic}>
          <ul role="list">
            {examples.map(({ letter, word }) => (
              <li key={letter.cyrillic}>
                <div>
                  <strong>
                    <SerbianText value={letter} script="both" />
                  </strong>
                  <SerbianText value={word.sr} script="both" />
                  <small>{word.translation[locale]}</small>
                </div>
                <GooglePronunciationLink
                  text={word.sr.cyrillic}
                  label={t("audioGoogleWord", { word: word.sr.cyrillic })}
                />
              </li>
            ))}
          </ul>
          <p>{note[locale]}</p>
        </div>
      ))}
    </section>
  );
}
