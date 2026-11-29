import { useEffect, useRef, useState } from "react";
import {
  BookOpenText,
  GraduationCap,
  Home as HomeIcon,
  Layers3,
  Settings,
  X,
} from "lucide-react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@srpski/ui";
import { Home } from "./pages/home";
import { CourseCatalog, CoursePage } from "./pages/courses";
import { AssessmentPage } from "./pages/assessment";
import { LessonPage, Missing, ReferencePage } from "./pages/lesson";
import { Review, Vocabulary } from "./pages/vocabulary";
import { SettingsPage } from "./pages/settings";
import { AlphabetReview } from "./pages/alphabet-review";
import { ListeningPractice, Practice } from "./pages/practice";
import { DialogueCatalog, DialoguePage } from "./pages/dialogues";
import { FirstRunGuide } from "./components/first-run-guide";
import { useLearning } from "./store";

const nav = [
  { href: "/", label: "home", icon: HomeIcon },
  { href: "/course", label: "courses", icon: GraduationCap },
  { href: "/vocabulary", label: "vocabulary", icon: BookOpenText },
  { href: "/review", label: "review", icon: Layers3 },
] as const;
const logo = `${import.meta.env.BASE_URL}icon.png`;

export function App() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const snapshot = useLearning((state) => state.snapshot);
  const error = useLearning((state) => state.error);
  const notice = useLearning((state) => state.notice);
  const dismiss = useLearning((state) => state.dismiss);
  const open = useLearning((state) => state.open);
  const main = useRef<HTMLElement>(null);
  const [guideReplay, setGuideReplay] = useState<{
    profileId: string;
    count: number;
  }>();
  const locale = snapshot?.data.settings.locale;
  const theme = snapshot?.data.settings.theme;

  useEffect(() => {
    void open();
  }, [open]);
  useEffect(() => {
    document.documentElement.lang = locale ?? "ru";
    if (locale) void i18n.changeLanguage(locale);
  }, [locale, i18n]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme ?? "system";
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const updateThemeColor = () => {
      const dark =
        theme === "dark" ||
        ((theme ?? "system") === "system" && system.matches);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#111327" : "#f4f5fc");
    };
    updateThemeColor();
    system.addEventListener("change", updateThemeColor);
    return () => system.removeEventListener("change", updateThemeColor);
  }, [theme]);
  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  if (!snapshot)
    return (
      <main className="startup">
        <img
          className="brand-logo"
          src={logo}
          alt="Srpski"
          width={42}
          height={42}
        />
        {error ? (
          <>
            <p role="alert">{t(error)}</p>
            <Button onClick={() => void open()}>{t("retry")}</Button>
          </>
        ) : (
          <div role="status">
            <p>{t("loading")}</p>
            <div className="skeleton" />
          </div>
        )}
      </main>
    );

  const profileId = snapshot.data.profile.id;
  const replayCount =
    guideReplay?.profileId === profileId ? guideReplay.count : 0;

  return (
    <div className="app-shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {t("skip")}
      </a>
      <header className="masthead">
        <div className="masthead-inner">
          <Link to="/" className="wordmark" aria-label="Srpski">
            <img
              className="brand-logo"
              src={logo}
              alt=""
              width={42}
              height={42}
            />
            <span>Srpski</span>
          </Link>
          <nav className="chapter-nav" aria-label={t("navigation")}>
            {nav.map(({ href, label, icon: Icon }) => (
              <NavLink
                key={href}
                className="chapter-link"
                end={href === "/"}
                to={href}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{t(label)}</span>
              </NavLink>
            ))}
          </nav>
          <div className="masthead-tools">
            <Link
              to="/settings"
              className="script-shortcut"
              aria-label={t("script")}
            >
              <span aria-hidden="true">
                A<span className="script-mini">Ћ</span>
              </span>
              <span>{t(snapshot.data.settings.script)}</span>
            </Link>
            <NavLink
              to="/settings"
              className="settings-link button button-icon button-ghost"
              aria-label={t("settings")}
              title={t("settings")}
            >
              <Settings size={21} strokeWidth={1.85} aria-hidden="true" />
            </NavLink>
          </div>
        </div>
      </header>
      <main id="main-content" ref={main} tabIndex={-1} className="main-area">
        <FirstRunGuide
          key={`${profileId}:${replayCount}`}
          profileId={profileId}
          replay={replayCount > 0}
        />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/course" element={<CourseCatalog />} />
          <Route path="/course/path/:courseId" element={<CoursePage />} />
          <Route
            path="/course/path/:courseId/assessment"
            element={<AssessmentPage />}
          />
          <Route path="/course/:lessonId" element={<LessonPage />} />
          <Route
            path="/course/:lessonId/assessment"
            element={<AssessmentPage />}
          />
          <Route path="/reference/:ruleId" element={<ReferencePage />} />
          <Route path="/vocabulary" element={<Vocabulary />} />
          <Route path="/review" element={<Review />} />
          <Route path="/review/alphabet" element={<AlphabetReview />} />
          <Route path="/review/practice" element={<Practice />} />
          <Route path="/review/listening" element={<ListeningPractice />} />
          <Route path="/review/dialogues" element={<DialogueCatalog />} />
          <Route path="/review/dialogues/:sceneId" element={<DialoguePage />} />
          <Route
            path="/settings"
            element={
              <SettingsPage
                onOpenGuide={() => {
                  setGuideReplay({ profileId, count: replayCount + 1 });
                  navigate("/");
                }}
              />
            }
          />
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      {(error || notice) && (
        <div
          className={`toast ${error ? "toast-error" : ""}`}
          role={error ? "alert" : "status"}
        >
          <span>{t(error ?? notice!)}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("close")}
            onClick={dismiss}
          >
            <X size={17} />
          </Button>
        </div>
      )}
    </div>
  );
}
