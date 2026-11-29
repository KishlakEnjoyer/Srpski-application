import { ArrowLeft, ArrowRight, BookOpen, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { Button } from "@srpski/ui";
import type { Backup } from "@srpski/types";
import {
  courses,
  coursesById,
  courseUrl,
  generalCourse,
  levelRange,
  type Course,
} from "../content";
import { progressFor } from "../store";
import { DemoNotice, ScreenTitle, useData } from "../components/common";
import { Missing } from "./lesson";

function CourseRows({
  course,
  level,
}: {
  course: Course;
  level: Course["levels"][number];
}) {
  const { t } = useTranslation();
  const data = useData();
  const locale = data.settings.locale;
  return (
    <div className="course-modules">
      {level.modules.map((module) => (
        <section
          className="course-module"
          key={module.id}
          aria-label={module.title[locale]}
        >
          {module.title[locale] !== course.title[locale] && (
            <h3>{module.title[locale]}</h3>
          )}
          <ol className="course-rows">
            {course.lessons
              .filter((row) => row.module.id === module.id)
              .map(({ lesson, number }) => {
                const progress = progressFor(data, lesson);
                return (
                  <li key={lesson.id}>
                    <Link to={`/course/${lesson.id}`} className="course-row">
                      <span className="lesson-number" aria-hidden="true">
                        {progress?.completed ? (
                          <Check size={19} />
                        ) : (
                          String(number).padStart(2, "0")
                        )}
                      </span>
                      <span className="course-row-copy">
                        <strong>{lesson.title[locale]}</strong>
                        <small>{lesson.summary[locale]}</small>
                        {progress && (
                          <span className="inline-status">
                            {t(progress.completed ? "completed" : "inProgress")}
                          </span>
                        )}
                      </span>
                      <span className="course-row-meta">
                        {t("minutes", { number: lesson.minutes })}
                      </span>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="course-chevron"
                      />
                    </Link>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}

export function courseProgress(data: Backup, course: Course) {
  const { lessons } = course;
  let done = 0;
  let next: Course["lessons"][number] | undefined;
  let latest: Course["lessons"][number] | undefined;
  let lastUpdate = -1;
  for (const row of lessons) {
    const progress = progressFor(data, row.lesson);
    if (progress?.completed) {
      done++;
      continue;
    }
    next ??= row;
    if (progress && progress.updatedAt > lastUpdate) {
      lastUpdate = progress.updatedAt;
      latest = row;
    }
  }
  return {
    done,
    total: lessons.length,
    current: latest ?? next ?? lessons[0]!,
    resumable: latest !== undefined,
  };
}

export function CourseCatalog() {
  const { t } = useTranslation();
  const data = useData();
  const { locale } = data.settings;
  return (
    <>
      <ScreenTitle title={t("courses")} />
      <ul className="catalog-list">
        {courses.map((course) => {
          const { done, total } = courseProgress(data, course);
          return (
            <li key={course.id}>
              <Link
                className={
                  course.id === generalCourse.id
                    ? "catalog-item catalog-featured"
                    : "catalog-item"
                }
                to={courseUrl(course.id)}
              >
                <div className="catalog-copy">
                  <h2>{course.title[locale]}</h2>
                  <p>{course.summary[locale]}</p>
                </div>
                <span className="catalog-meta">
                  <span>{levelRange(course)}</span>
                  <span>
                    {done
                      ? t("lessonProgress", { done, total })
                      : t("courseLessonCount", { count: total })}
                  </span>
                </span>
                <ArrowRight size={20} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      <DemoNotice />
    </>
  );
}

export function CoursePage() {
  const { courseId } = useParams();
  const { t } = useTranslation();
  const data = useData();
  const { locale } = data.settings;
  const course = courseId && coursesById.get(courseId);
  if (!course) return <Missing />;
  const { done, total, current, resumable } = courseProgress(data, course);
  return (
    <div className="course-detail">
      <Link className="text-link back-link" to="/course">
        <ArrowLeft size={16} aria-hidden="true" /> {t("backCatalog")}
      </Link>
      <ScreenTitle
        title={course.title[locale]}
        description={course.summary[locale]}
      />
      <div className="course-overview">
        <Button asChild>
          <Link to={`/course/${current.lesson.id}`}>
            {t(
              resumable || (done > 0 && done < total)
                ? "continueLesson"
                : done === total
                  ? "restartLesson"
                  : "startLesson",
            )}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </Button>
        <p>{t("lessonProgress", { done, total })}</p>
      </div>
      {course.finalAssessment && (
        <div className="course-assessment-actions button-row">
          <Button asChild variant="secondary">
            <Link to={`${courseUrl(course.id)}/assessment`}>
              {t("courseAssessment")}
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to={`/review/practice?course=${course.id}&mode=studied`}>
              {t("courseProgressPractice")}
            </Link>
          </Button>
        </div>
      )}
      {course.levels.map((level) => (
        <section
          className="course-level-section"
          key={level.id}
          aria-labelledby={`level-${level.id}`}
        >
          <div className="level-banner">
            <span className="metric-icon">
              <BookOpen size={23} aria-hidden="true" />
            </span>
            <div>
              <h2 id={`level-${level.id}`}>{level.title[locale]}</h2>
              <p>{t("courseLevel", { level: level.id })}</p>
            </div>
          </div>
          <CourseRows course={course} level={level} />
          <details className="reference">
            <summary>{t("mastery")}</summary>
            <ul>
              {level.mastery.map((item) => (
                <li key={item.en}>{item[locale]}</li>
              ))}
            </ul>
          </details>
        </section>
      ))}
      <DemoNotice />
    </div>
  );
}
