import { useEffect, useId, useState } from "react";
import { ArrowUpRight, LoaderCircle, Square, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Pronunciation, VocabularyWord } from "@srpski/types";
import { openNativeUrl } from "@srpski/platform-adapters";
import { playAudio, setAudioSpeed, stopAudio, useAudio } from "../audio";
import { useData } from "./common";

export function WordPronunciation({ word }: { word: VocabularyWord }) {
  const { t } = useTranslation();
  const {
    settings: { script },
  } = useData();
  const display = word.form[script === "cyrillic" ? "cyrillic" : "latin"];
  if (word.pronunciation)
    return <PronunciationButton clip={word.pronunciation} word={display} />;
  return (
    <GooglePronunciationLink
      text={word.form.cyrillic}
      label={t("audioGoogleWord", { word: display })}
    />
  );
}

export function GooglePronunciationLink({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const { t } = useTranslation();
  const {
    settings: { locale },
  } = useData();
  const [failed, setFailed] = useState(false);
  const url = new URL("https://translate.google.com/");
  url.search = new URLSearchParams({
    sl: "sr",
    tl: locale,
    text,
    op: "translate",
  }).toString();
  return (
    <span className="pronunciation">
      <a
        className="audio-toggle audio-external"
        href={url.href}
        target="_blank"
        rel="noreferrer"
        title={label}
        aria-label={label}
        onClick={(event) => {
          if (import.meta.env.MODE !== "desktop") return;
          event.preventDefault();
          setFailed(false);
          void openNativeUrl(url.href).catch(() => setFailed(true));
        }}
      >
        <Volume2 size={17} aria-hidden="true" />
        <ArrowUpRight size={12} aria-hidden="true" />
      </a>
      {failed && (
        <small className="audio-error" role="status">
          {t("audioGoogleError")}
        </small>
      )}
    </span>
  );
}

export function PronunciationButton({
  clip,
  word,
  onPlaying,
}: {
  clip: Pronunciation;
  word?: string;
  onPlaying?: () => void;
}) {
  const { t } = useTranslation();
  const owner = useId();
  const file = clip.file;
  const status = useAudio(({ playback }) =>
    playback?.owner === owner ? playback.status : undefined,
  );
  const busy = status === "loading" || status === "playing";
  const label = busy
    ? t("audioStop")
    : word
      ? t("audioListenWord", { word })
      : t("audioListen");
  const Icon = status === "loading" ? LoaderCircle : busy ? Square : Volume2;

  useEffect(() => () => stopAudio(owner), [owner, file]);

  return (
    <span className="pronunciation">
      <button
        type="button"
        className="audio-toggle"
        aria-label={label}
        title={label}
        data-playback={status}
        onClick={() =>
          busy ? stopAudio(owner) : playAudio(owner, clip, onPlaying)
        }
      >
        <Icon size={17} aria-hidden="true" />
        {!word && <span>{label}</span>}
      </button>
      {status === "error" && (
        <small className="audio-error" role="status">
          {t("audioError")}
        </small>
      )}
    </span>
  );
}

export function AudioSpeed() {
  const { t } = useTranslation();
  const speed = useAudio((state) => state.speed);
  return (
    <label className="audio-speed">
      {t("audioSpeed")}
      <select
        value={speed}
        onChange={(event) =>
          setAudioSpeed(event.target.value === "1" ? 1 : 0.75)
        }
      >
        <option value="1">1×</option>
        <option value="0.75">0.75×</option>
      </select>
    </label>
  );
}
