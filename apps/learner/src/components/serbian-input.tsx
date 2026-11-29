import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Script } from "@srpski/types";
import { Button } from "@srpski/ui";

const latin = Array.from("čćšžđ");
const cyrillic = Array.from("љњџђћј");

export function SerbianInput({
  label,
  value,
  onChange,
  keyboard,
  disabled,
  id,
  placeholder,
  maxLength = 1000,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange(value: string): void;
  keyboard?: Script;
  disabled?: boolean;
  id: string;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
}) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const [uppercase, setUppercase] = useState(false);
  const cursor = useRef<[number, number] | null>(null);
  const letters =
    keyboard === "both"
      ? [...latin, ...cyrillic]
      : keyboard === "cyrillic"
        ? cyrillic
        : latin;
  const rememberCursor = () => {
    const field = input.current;
    if (field)
      cursor.current = [
        field.selectionStart ?? value.length,
        field.selectionEnd ?? value.length,
      ];
  };

  function insert(symbol: string) {
    const field = input.current;
    if (!field) return;
    const [start, end] = cursor.current ?? [
      field.selectionStart ?? value.length,
      field.selectionEnd ?? value.length,
    ];
    const next = value.slice(0, start) + symbol + value.slice(end);
    if (next.length > field.maxLength) return;
    onChange(next);
    field.focus();
    cursor.current = [start + symbol.length, start + symbol.length];
    requestAnimationFrame(() =>
      field.setSelectionRange(start + symbol.length, start + symbol.length),
    );
  }
  const fieldProps = {
    ref: (field: HTMLInputElement | HTMLTextAreaElement | null) => {
      input.current = field;
    },
    id,
    value,
    maxLength,
    disabled,
    placeholder,
    autoComplete: "off",
    spellCheck: !keyboard,
    onSelect: rememberCursor,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      rememberCursor();
      onChange(event.target.value);
    },
  };
  return (
    <div className="serbian-input">
      <label htmlFor={id} className={placeholder ? "sr-only" : undefined}>
        {label}
      </label>
      {multiline ? (
        <textarea {...fieldProps} rows={5} />
      ) : (
        <input {...fieldProps} type="text" />
      )}
      {keyboard && (
        <div
          className="character-row"
          role="group"
          aria-label={t("specialCharacters")}
        >
          {letters.map((letter) => {
            const symbol = uppercase ? letter.toUpperCase() : letter;
            return (
              <Button
                key={letter}
                variant="secondary"
                size="small"
                onMouseDown={(event) => {
                  event.preventDefault();
                }}
                disabled={disabled}
                onClick={() => insert(symbol)}
              >
                {symbol}
              </Button>
            );
          })}
          <Button
            variant="ghost"
            size="small"
            disabled={disabled}
            aria-pressed={uppercase}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setUppercase((value) => !value)}
          >
            {t("uppercase")}
          </Button>
        </div>
      )}
    </div>
  );
}
