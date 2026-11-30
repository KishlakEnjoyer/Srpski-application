import { useTranslation } from "react-i18next";
import type { Backup, Locale, Script, Serbian, Visual } from "@srpski/types";
import { useLearning } from "../store";

export function useData(): Backup {
  return useLearning((state) => state.snapshot!.data);
}

export function useLocale(): Locale {
  return useData().settings.locale;
}

export function SerbianText({
  value,
  className,
  script: override,
}: {
  value: Serbian;
  className?: string;
  script?: Script;
}) {
  const { settings } = useData();
  const script = override ?? settings.script;
  return (
    <span className={className}>
      {script !== "cyrillic" && <span lang="sr-Latn">{value.latin}</span>}
      {script === "both" && (
        <span className="script-divider" aria-hidden="true">
          {" "}
          /{" "}
        </span>
      )}
      {script !== "latin" && <span lang="sr-Cyrl">{value.cyrillic}</span>}
    </span>
  );
}

export function ContentText({ value }: { value: Visual }) {
  const locale = useLocale();
  return "latin" in value ? <SerbianText value={value} /> : value[locale];
}

export function ScreenTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="screen-title">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  );
}

export function DemoNotice() {
  const { t } = useTranslation();
  return (
    <p className="demo-note">
      <span aria-hidden="true" />
      {t("demo")}
    </p>
  );
}

export function useDateFormat(
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
) {
  return new Intl.DateTimeFormat(useLocale(), options);
}
