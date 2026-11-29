import { Bookmark, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@srpski/ui";
import type { DisplayWord } from "../content";
import { addWords, useLearning } from "../store";
import { SerbianText, useData } from "./common";
import { ContentImage } from "./content-image";
import { WordPronunciation } from "./pronunciation";

export function WordList({ words }: { words: DisplayWord[] }) {
  const { t } = useTranslation();
  const {
    cards,
    settings: { locale },
  } = useData();
  const pending = useLearning((state) => state.pending);
  const saved = new Set(cards.map((card) => card.wordId));
  return (
    <ul className="word-list">
      {words.map((word) => (
        <li key={word.id} className="word-row">
          <div className="word-head">
            {"illustration" in word && word.illustration && (
              <ContentImage
                image={word.illustration}
                className="word-thumbnail"
              />
            )}
            <div className="word-label">
              <strong>
                <SerbianText value={word.form} />
              </strong>
              <small>
                {"partOfSpeech" in word
                  ? t(`wordKinds_${word.partOfSpeech}`)
                  : t("customWord")}
              </small>
            </div>
            {"partOfSpeech" in word && <WordPronunciation word={word} />}
          </div>
          <div className="word-meanings">
            {"translation" in word ? (
              <span lang={word.translation.locale}>
                {word.translation.text}
              </span>
            ) : (
              word.senses.map((sense) => (
                <div key={sense.translation.en}>
                  {sense.translation[locale]}{" "}
                  {sense.context && <small>{sense.context[locale]}</small>}
                </div>
              ))
            )}
          </div>
          {saved.has(word.id) ? (
            <span className="saved-indicator">
              <Check size={16} /> {t("saved")}
            </span>
          ) : (
            <Button
              variant="secondary"
              size="small"
              disabled={pending}
              onClick={() => void addWords([word.id])}
            >
              <Bookmark size={15} /> <span>{t("addWord")}</span>
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
