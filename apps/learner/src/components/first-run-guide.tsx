import { ArrowRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import type { ContentPack } from "@srpski/types";
import { Button } from "@srpski/ui";
import { generalCourse, pack } from "../content";
import { SerbianText, useLocale } from "./common";

const steps = [
  {
    href: "/",
    pose: "welcome",
    title: "guideWelcomeTitle",
    body: "guideWelcomeBody",
  },
  {
    href: "/course",
    pose: "study",
    title: "guideCourseTitle",
    body: "guideCourseBody",
  },
  {
    href: "/vocabulary",
    pose: "practice",
    title: "guideVocabularyTitle",
    body: "guideVocabularyBody",
  },
  {
    href: "/review",
    pose: "practice",
    title: "guideReviewTitle",
    body: "guideReviewBody",
  },
] as const;

function MilePortrait({ pose }: { pose: (typeof steps)[number]["pose"] }) {
  return (
    <img
      className="guide-pose"
      src={`${import.meta.env.BASE_URL}brand/mile-${pose}.png`}
      alt=""
      width={232}
      height={232}
      decoding="async"
    />
  );
}

function MilePhrase({
  phrases,
}: {
  phrases: NonNullable<ContentPack["milePhrases"]>;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const translationId = useId();
  const [index, setIndex] = useState(() =>
    Math.floor(Math.random() * phrases.length),
  );
  const [showTranslation, setShowTranslation] = useState(false);
  const phrase = phrases[index]!;

  function nextPhrase() {
    // Pick from all indices except the one that is currently visible.
    const next = Math.floor(Math.random() * (phrases.length - 1));
    setIndex(next >= index ? next + 1 : next);
    setShowTranslation(false);
  }

  return (
    <section className="mile-scene" aria-label={t("milePhraseLabel")}>
      <MilePortrait pose="practice" />
      <div className="guide-copy">
        <p className="guide-position">{t("mileName")}</p>
        <p className="guide-speech mile-phrase" aria-live="polite">
          <q>
            <SerbianText value={phrase.sr} />
          </q>
        </p>
        <p
          className="mile-translation"
          id={translationId}
          hidden={!showTranslation}
        >
          {phrase.translation[locale]}
        </p>
      </div>
      <div className="guide-actions">
        <Button
          size="small"
          variant="secondary"
          aria-expanded={showTranslation}
          aria-controls={translationId}
          onClick={() => setShowTranslation(!showTranslation)}
        >
          {t(showTranslation ? "mileHideTranslation" : "mileShowTranslation")}
        </Button>
        <Button size="small" variant="ghost" onClick={nextPhrase}>
          {t("mileNextPhrase")}
        </Button>
      </div>
    </section>
  );
}

function parseStep(value: string | null): number | null {
  if (value === "done") return null;
  const step = Number(value);
  return Number.isInteger(step) && step >= 0 && step < steps.length ? step : 0;
}

function readStep(storageKey: string): number | null {
  try {
    return parseStep(window.localStorage.getItem(storageKey));
  } catch {
    return 0;
  }
}

function writeStep(storageKey: string, step: number | null) {
  try {
    window.localStorage.setItem(
      storageKey,
      step === null ? "done" : String(step),
    );
  } catch {
    // The guide remains usable if storage is disabled.
  }
}

export function FirstRunGuide({
  profileId,
  replay,
}: {
  profileId: string;
  replay: boolean;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const storageKey = `srpski:guide:v1:${profileId}`;
  const [index, setIndex] = useState<number | null>(() =>
    replay ? 0 : readStep(storageKey),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(replay);
  const step = index === null ? undefined : steps[index];

  useEffect(() => {
    if (replay) writeStep(storageKey, 0);
  }, [replay, storageKey]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey) setIndex(parseStep(event.newValue));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);

  useEffect(() => {
    if (!focusHeading.current || step?.href !== pathname) return;
    const frame = window.requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      focusHeading.current = false;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [step, pathname]);

  function save(next: number | null) {
    setIndex(next);
    writeStep(storageKey, next);
  }

  function goTo(next: number) {
    const destination = steps[next];
    if (!destination) return;
    focusHeading.current = true;
    save(next);
    navigate(destination.href);
  }

  function skip() {
    save(null);
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }

  if (index === null || !step || step.href !== pathname) {
    return pathname === "/" && pack.milePhrases ? (
      <MilePhrase phrases={pack.milePhrases} />
    ) : null;
  }
  const last = index === steps.length - 1;

  return (
    <section className="mile-scene" aria-label={t("guideLabel")}>
      <MilePortrait pose={step.pose} />
      <div className="guide-copy">
        <p className="guide-position">
          {t("guideStep", { current: index + 1, total: steps.length })}
        </p>
        <h2 ref={heading} tabIndex={-1}>
          {t(step.title)}
        </h2>
        <p className="guide-speech">
          <q>
            {index === 0 && (
              <>
                <SerbianText
                  value={{ latin: "Zdravo!", cyrillic: "Здраво!" }}
                />{" "}
              </>
            )}
            {t(step.body)}
          </q>
        </p>
      </div>
      <div className="guide-actions">
        {index > 0 && (
          <Button
            size="small"
            variant="secondary"
            onClick={() => goTo(index - 1)}
          >
            {t("guideBack")}
          </Button>
        )}
        <Button
          size="small"
          onClick={() => {
            if (!last) {
              goTo(index + 1);
              return;
            }
            save(null);
            navigate(`/course/${generalCourse.lessons[0]!.lesson.id}`);
          }}
        >
          {t(last ? "guideStart" : "guideForward")}{" "}
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
        <Button size="small" variant="ghost" onClick={skip}>
          {t("guideSkip")}
        </Button>
      </div>
    </section>
  );
}
