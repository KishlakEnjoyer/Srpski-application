import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@srpski/ui";
import { courses, courseUrl, generalCourse, levelRange } from "../content";
import { useLocale } from "./common";

export function CourseCarousel() {
  const { t } = useTranslation();
  const locale = useLocale();
  const headingId = useId();
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(courses.length > 1);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const updateControls = () => {
      const end = track.scrollWidth - track.clientWidth;
      setCanGoBack(track.scrollLeft > 1);
      setCanGoForward(track.scrollLeft < end - 1);
    };
    const observer = new ResizeObserver(updateControls);
    observer.observe(track);
    track.addEventListener("scroll", updateControls, { passive: true });
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", updateControls);
    };
  }, []);

  function scroll(direction: -1 | 1) {
    const track = trackRef.current;
    const first = track?.children[0];
    const second = track?.children[1];
    if (!track || !first || !second) return;
    const step =
      second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    track.scrollBy({ left: direction * step });
  }

  return (
    <section className="course-carousel" aria-labelledby={headingId}>
      <div className="course-carousel-header">
        <h2 id={headingId}>{t("courses")}</h2>
        <div className="course-carousel-actions">
          <Link to="/course" className="text-link">
            {t("allCourses")}
          </Link>
          <div className="course-carousel-arrows">
            <Button
              size="icon"
              variant="secondary"
              aria-label={t("previousCourses")}
              aria-controls={trackId}
              disabled={!canGoBack}
              onClick={() => scroll(-1)}
            >
              <ArrowLeft size={17} aria-hidden="true" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              aria-label={t("nextCourses")}
              aria-controls={trackId}
              disabled={!canGoForward}
              onClick={() => scroll(1)}
            >
              <ArrowRight size={17} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
      <ul
        id={trackId}
        ref={trackRef}
        className="course-carousel-track"
        aria-labelledby={headingId}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            scroll(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {courses.map((course) => (
          <li key={course.id} className="course-carousel-slide">
            <Link
              to={courseUrl(course.id)}
              className={
                course.id === generalCourse.id
                  ? "course-preview course-preview-general"
                  : "course-preview"
              }
            >
              <h3>{course.title[locale]}</h3>
              <p>{course.summary[locale]}</p>
              <div className="course-preview-footer">
                <span>
                  {levelRange(course)} ·{" "}
                  {t("courseLessonCount", { count: course.lessons.length })}
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
