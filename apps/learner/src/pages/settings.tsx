import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@srpski/ui";
import {
  exportNativeBackup,
  readBackupFile,
  serializeBackup,
} from "@srpski/platform-adapters";
import {
  localeSchema,
  scriptSchema,
  themeSchema,
  type Backup,
} from "@srpski/types";
import { pack } from "../content";
import { resetLearning, updateSettings, useLearning } from "../store";
import { ScreenTitle, SerbianText, useData } from "../components/common";
import { AudioSpeed } from "../components/pronunciation";

type Confirm = { type: "import"; backup: Backup } | { type: "reset" };

const hasBundledAudio = pack.words.some(({ pronunciation }) => pronunciation);
const scriptExample = { latin: "Zdravo!", cyrillic: "Здраво!" };

export function SettingsPage({ onOpenGuide }: { onOpenGuide: () => void }) {
  const { t } = useTranslation();
  const data = useData();
  const { settings } = data;
  const pending = useLearning((state) => state.pending);
  const error = useLearning((state) => state.error);
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState<
    "invalidBackup" | "sizeError" | "storageError"
  >();
  const [confirm, setConfirm] = useState<Confirm>();
  const [exporting, setExporting] = useState(false);

  function show(action: Confirm) {
    useLearning.getState().dismiss();
    setConfirm(action);
    dialog.current?.showModal();
  }

  async function exportBackup() {
    setMessage(undefined);
    setExporting(true);
    try {
      if (import.meta.env.MODE === "desktop") {
        if (await exportNativeBackup())
          useLearning.getState().notify("exported");
        return;
      }
      const payload = serializeBackup(data);
      const url = URL.createObjectURL(
        new Blob([payload], { type: "application/json" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "srpski-backup.json";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      useLearning.getState().notify("exported");
    } catch (error) {
      setMessage(
        error === "size" || (error instanceof Error && error.message === "size")
          ? "sizeError"
          : "storageError",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <ScreenTitle title={t("settings")} description={t("settingsIntro")} />
      <section className="settings-section">
        <h2>{t("appearance")}</h2>
        <div className="setting-field">
          <label htmlFor="setting-theme">{t("theme")}</label>
          <select
            id="setting-theme"
            value={settings.theme}
            disabled={pending}
            onChange={(event) =>
              void updateSettings({
                theme: themeSchema.parse(event.target.value),
              })
            }
          >
            {themeSchema.options.map((theme) => (
              <option key={theme} value={theme}>
                {t(theme)}
              </option>
            ))}
          </select>
        </div>
        <div className="setting-field">
          <label htmlFor="setting-locale">{t("locale")}</label>
          <select
            id="setting-locale"
            value={settings.locale}
            disabled={pending}
            onChange={(event) =>
              void updateSettings({
                locale: localeSchema.parse(event.target.value),
              })
            }
          >
            <option value="ru" lang="ru">
              Русский
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        </div>
        <fieldset className="script-setting" disabled={pending}>
          <legend>{t("script")}</legend>
          <div className="script-options">
            {scriptSchema.options.map((script) => (
              <label key={script} className="script-option">
                <input
                  type="radio"
                  name="setting-script"
                  value={script}
                  checked={settings.script === script}
                  aria-labelledby={`script-label-${script}`}
                  aria-describedby={`script-example-${script}`}
                  onChange={() => void updateSettings({ script })}
                />
                <span>
                  <span id={`script-label-${script}`}>{t(script)}</span>
                  <span
                    id={`script-example-${script}`}
                    className="script-example"
                  >
                    <SerbianText value={scriptExample} script={script} />
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="setting-field">
          <label htmlFor="setting-orthography">{t("orthography")}</label>
          <select
            id="setting-orthography"
            value={settings.lenient ? "lenient" : "strict"}
            disabled={pending}
            onChange={(event) =>
              void updateSettings({ lenient: event.target.value === "lenient" })
            }
          >
            <option value="strict">{t("strict")}</option>
            <option value="lenient">{t("lenient")}</option>
          </select>
        </div>
      </section>
      {hasBundledAudio && (
        <section className="settings-section">
          <h2>{t("audioTitle")}</h2>
          <div className="setting-field">
            <AudioSpeed />
          </div>
        </section>
      )}
      <section className="settings-section">
        <h2>{t("data")}</h2>
        <p>{t("dataHelp")}</p>
        <div className="button-row">
          <Button
            variant="secondary"
            disabled={pending || exporting}
            onClick={() => void exportBackup()}
          >
            <Download size={16} />
            {t("export")}
          </Button>
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            <Upload size={16} />
            {t("import")}
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => show({ type: "reset" })}
          >
            {t("resetProgress")}
          </Button>
        </div>
        <input
          hidden
          ref={input}
          type="file"
          accept=".json,application/json"
          onChange={async (event) => {
            const selected = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!selected) return;
            setMessage(undefined);
            try {
              show({ type: "import", backup: await readBackupFile(selected) });
            } catch (error) {
              setMessage(
                error instanceof Error && error.message === "size"
                  ? "sizeError"
                  : "invalidBackup",
              );
            }
          }}
        />
        {message && (
          <p className="form-error" role="alert">
            {t(message)}
          </p>
        )}
      </section>
      <section className="settings-section">
        <h2>{t("guideLabel")}</h2>
        <div className="button-row">
          <Button variant="secondary" onClick={onOpenGuide}>
            {t("guideReplay")}
          </Button>
        </div>
      </section>
      <section className="settings-section">
        <h2>{t("sources")}</h2>
        <ul>
          {pack.sources.map((source) => (
            <li key={source.id}>
              <a
                className="text-link"
                href={source.url}
                target="_blank"
                rel="noreferrer"
              >
                {source.title}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <dialog
        ref={dialog}
        aria-labelledby="confirm-title"
        onClose={() => setConfirm(undefined)}
      >
        {confirm && (
          <>
            <h2 id="confirm-title">
              {t(confirm.type === "import" ? "importConfirm" : "resetConfirm")}
            </h2>
            {error && (
              <p className="form-error" role="alert">
                {t(error)}
              </p>
            )}
            <div className="button-row">
              <Button
                variant="secondary"
                autoFocus
                onClick={() => dialog.current?.close()}
              >
                {t("cancel")}
              </Button>
              <Button
                variant="danger"
                disabled={pending}
                onClick={async () => {
                  const done =
                    confirm.type === "import"
                      ? await useLearning
                          .getState()
                          .update(() => confirm.backup, "imported")
                      : await resetLearning();
                  if (done) dialog.current?.close();
                }}
              >
                {t("confirm")}
              </Button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
