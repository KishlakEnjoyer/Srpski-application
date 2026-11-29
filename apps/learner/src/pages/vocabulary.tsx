import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Layers3, Plus } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@srpski/ui";
import type { Rating } from "@srpski/types";
import {
  listeningQuestions,
  pack,
  starterAlphabet,
  wordForCard,
  type DisplayWord,
} from "../content";
import { addPersonalWord, dueCards, reviewWord, useLearning } from "../store";
import {
  ScreenTitle,
  SerbianText,
  useData,
  useDateFormat,
} from "../components/common";
import { SerbianInput } from "../components/serbian-input";
import { WordList } from "../components/word-list";
import { ContentImage } from "../components/content-image";
import { AudioSpeed, WordPronunciation } from "../components/pronunciation";

export function Vocabulary() {
  const { t } = useTranslation();
  const data = useData();
  const engine = useLearning((state) => state.engine);
  const pending = useLearning((state) => state.pending);
  const [search, setSearch] = useState("");
  const [translated, setTranslated] = useState({ original: "", latin: "" });
  const [mine, setMine] = useState(false);
  const [adding, setAdding] = useState(false);
  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const input = search.normalize("NFC").trim().toLowerCase();
  useEffect(() => {
    let current = true;
    if (engine)
      void engine
        .toLatin(input)
        .then((latin) => {
          if (current) setTranslated({ original: input, latin });
        })
        .catch(() => {});
    return () => {
      current = false;
    };
  }, [engine, input]);
  const saved = new Set(data.cards.map((card) => card.wordId));
  const personal = data.cards
    .filter((card) => card.customWord)
    .sort((a, b) => b.addedAt - a.addedAt)
    .flatMap((card) => wordForCard(card) ?? []);
  const listed = [
    ...personal,
    ...pack.words.filter((word) => !mine || saved.has(word.id)),
  ];
  const result = listed.filter(
    (word) =>
      [
        word.form.latin,
        word.form.cyrillic,
        ...("translation" in word
          ? [word.translation.text]
          : word.senses.flatMap((sense) => Object.values(sense.translation))),
      ].some((value) => value.toLowerCase().includes(input)) ||
      (translated.original === input &&
        word.form.latin.includes(translated.latin)),
  );
  return (
    <>
      <ScreenTitle
        title={t("vocabulary")}
        description={t("wordsSaved", { count: saved.size })}
      />
      <Button
        variant="secondary"
        aria-expanded={adding}
        onClick={() => setAdding(!adding)}
      >
        <Plus size={17} aria-hidden="true" /> {t("addPersonalWord")}
      </Button>
      {adding && (
        <form
          className="word-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!word.trim() || !translation.trim()) return;
            if (
              await addPersonalWord(
                word.normalize("NFC").trim(),
                translation.normalize("NFC").trim(),
              )
            ) {
              setWord("");
              setTranslation("");
              setSearch("");
              setMine(true);
              setAdding(false);
            }
          }}
        >
          <SerbianInput
            id="personal-word"
            label={t("personalWordField")}
            value={word}
            onChange={setWord}
            keyboard="both"
            maxLength={120}
            disabled={pending}
          />
          <div className="serbian-input">
            <label htmlFor="personal-translation">
              {t("personalTranslationField")}
            </label>
            <input
              id="personal-translation"
              type="text"
              maxLength={240}
              value={translation}
              onChange={(event) => setTranslation(event.target.value)}
              disabled={pending}
            />
          </div>
          <Button
            type="submit"
            disabled={pending || !word.trim() || !translation.trim()}
          >
            {t("addWord")}
          </Button>
        </form>
      )}
      <div className="filters">
        <div className="segmented">
          <Button
            variant={mine ? "ghost" : "secondary"}
            aria-pressed={!mine}
            onClick={() => setMine(false)}
          >
            {t("allWords")}
          </Button>
          <Button
            variant={mine ? "secondary" : "ghost"}
            aria-pressed={mine}
            onClick={() => setMine(true)}
          >
            {t("personalVocabulary")}
          </Button>
        </div>
        <SerbianInput
          id="search"
          label={t("searchWords")}
          value={search}
          onChange={setSearch}
          keyboard={data.settings.script}
        />
      </div>
      {result.some(
        (entry) => "pronunciation" in entry && entry.pronunciation,
      ) && (
        <div className="vocabulary-audio">
          <AudioSpeed />
        </div>
      )}
      {result.length > 0 ? (
        <WordList words={result} />
      ) : (
        <div className="empty-panel">
          <BookOpen size={28} />
          <p>{t(mine && !listed.length ? "noSaved" : "noMatches")}</p>
        </div>
      )}
    </>
  );
}

const ratings: Rating[] = ["again", "hard", "good", "easy"];

function ReviewCard({ word }: { word: DisplayWord }) {
  const { t } = useTranslation();
  const {
    settings: { locale },
  } = useData();
  const pending = useLearning((state) => state.pending);
  const [revealed, setRevealed] = useState(false);
  return (
    <article className="review-card">
      <div className="review-face">
        <Layers3 size={24} />
        <h2>
          <SerbianText value={word.form} />
        </h2>
      </div>
      {revealed ? (
        <div className="review-answer" aria-live="polite">
          {"partOfSpeech" in word && <WordPronunciation word={word} />}
          {"illustration" in word && word.illustration && (
            <ContentImage
              image={word.illustration}
              className="review-illustration"
            />
          )}
          <ul>
            {"translation" in word ? (
              <li lang={word.translation.locale}>{word.translation.text}</li>
            ) : (
              word.senses.map((sense) => (
                <li key={sense.translation.en}>{sense.translation[locale]}</li>
              ))
            )}
          </ul>
          <p>{t("ratePrompt")}</p>
          <div className="rating-row">
            {ratings.map((rating) => (
              <Button
                key={rating}
                variant={rating === "good" ? "primary" : "secondary"}
                disabled={pending}
                onClick={() => void reviewWord(word.id, rating)}
              >
                {t(rating)}
              </Button>
            ))}
          </div>
        </div>
      ) : (
        <Button onClick={() => setRevealed(true)}>{t("reveal")}</Button>
      )}
    </article>
  );
}

export function Review() {
  const { t } = useTranslation();
  const data = useData();
  const dateFormat = useDateFormat();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const queue = dueCards(data, now).flatMap((card) => wordForCard(card) ?? []);
  const word = queue[0];
  const next = data.cards
    .flatMap((card) =>
      card.schedule && wordForCard(card) ? [card.schedule.dueAt] : [],
    )
    .sort((a, b) => a - b)[0];
  return (
    <>
      <ScreenTitle title={t("review")} />
      <div className="practice-links">
        <Link className="practice-entry" to="/review/practice">
          <div>
            <h2>{t("practiceSessions")}</h2>
            <p>{t("practiceEntry")}</p>
          </div>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        {!!pack.dialogues?.length && (
          <Link className="practice-entry" to="/review/dialogues">
            <div>
              <h2>{t("dialoguesTitle")}</h2>
              <p>{t("dialoguesEntry")}</p>
            </div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        {!!listeningQuestions.length && (
          <Link className="practice-entry" to="/review/listening">
            <div>
              <h2>{t("listeningTitle")}</h2>
              <p>{t("listeningEntry")}</p>
            </div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
        {starterAlphabet && (
          <Link className="practice-entry" to="/review/alphabet">
            <div>
              <h2>{t("alphabetPractice")}</h2>
              <p>
                {t("alphabetReviewEntry", {
                  total: starterAlphabet.letters.length,
                })}
              </p>
            </div>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
      {word ? (
        <>
          <p className="review-count">
            {t("reviewTitle")} · {t("dueCount", { count: queue.length })}
          </p>
          <ReviewCard key={word.id} word={word} />
        </>
      ) : (
        <div className="empty-panel">
          <Layers3 size={30} />
          <p>{t("noReviews")}</p>
          {next !== undefined && next > now && (
            <p>{t("nextReview", { date: dateFormat.format(next) })}</p>
          )}
          <Button asChild variant="secondary">
            <Link to="/vocabulary">{t("openVocabulary")}</Link>
          </Button>
        </div>
      )}
    </>
  );
}
