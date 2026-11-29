import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@srpski/ui";
import { generalCourse, lessons, wordForCard } from "../content";
import { dueCards, progressFor } from "../store";
import { DemoNotice, SerbianText, useData } from "../components/common";
import { CourseCarousel } from "../components/course-carousel";
import { courseProgress } from "./courses";

export function Home() {
  const { t } = useTranslation();
  const data = useData();
  const { done, total, current, resumable } = courseProgress(
    data,
    generalCourse,
  );
  const due = dueCards(data, Date.now()).filter(wordForCard).length;
  const saved = data.cards.filter(wordForCard).length;
  const completed = lessons.filter(
    ({ lesson }) => progressFor(data, lesson)?.completed,
  ).length;
  const numbers = new Intl.NumberFormat(data.settings.locale);
  return (
    <div className="home-view">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            <SerbianText value={{ latin: "Zdravo!", cyrillic: "Здраво!" }} />
          </h1>
          <p>{t("homeIntro")}</p>
          <Button asChild className="hero-action">
            <Link to={`/course/${current.lesson.id}`}>
              {t(
                resumable
                  ? "continueLesson"
                  : done === total
                    ? "restartLesson"
                    : "startLesson",
              )}{" "}
              <ArrowRight size={17} />
            </Link>
          </Button>
        </div>
        <dl className="script-specimen">
          <div>
            <dt lang="sr-Latn">Latinica</dt>
            <dd lang="sr-Latn">
              Ć <span>Nj</span>
            </dd>
          </div>
          <div>
            <dt lang="sr-Cyrl">Ћирилица</dt>
            <dd lang="sr-Cyrl">
              Ћ <span>Њ</span>
            </dd>
          </div>
        </dl>
      </section>
      <section className="home-stats" aria-labelledby="home-stats-title">
        <h2 id="home-stats-title">{t("homeStats")}</h2>
        <dl>
          <div>
            <dt>{t("homeCompletedLessons")}</dt>
            <dd>{numbers.format(completed)}</dd>
          </div>
          <div>
            <dt>{t("homeSavedWords")}</dt>
            <dd>{numbers.format(saved)}</dd>
          </div>
          <div>
            <dt>
              <Link to="/review">
                {t("homeDueWords")}{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </dt>
            <dd>{numbers.format(due)}</dd>
          </div>
        </dl>
      </section>
      <CourseCarousel />
      <DemoNotice />
    </div>
  );
}
