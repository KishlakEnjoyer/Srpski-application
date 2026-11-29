import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  validatePack,
  engineQuestion,
  gradeSchema,
  type Answer,
} from "../packages/types/src/index.ts";
import {
  initSync,
  evaluate,
  to_cyrillic,
  to_latin,
} from "../packages/platform-adapters/src/wasm/srpski_wasm.js";
import raw from "../content/seed/starter.json";

test("the Rust WASM engine accepts authored solutions and sends open drafts to self-review", () => {
  initSync({
    module: Uint8Array.from(
      readFileSync("packages/platform-adapters/src/wasm/srpski_wasm_bg.wasm"),
    ),
  });
  const pack = validatePack(raw);
  for (const { id, question, passage } of pack.exercises) {
    if (passage) {
      expect(to_cyrillic(passage.latin), id).toBe(passage.cyrillic);
      expect(to_latin(passage.cyrillic), id).toBe(passage.latin);
    }
    for (const locale of ["ru", "en"] as const) {
      const q = engineQuestion(question, locale);
      let answer: Answer;
      switch (q.type) {
        case "singleChoice":
        case "trueFalse":
          answer = { type: "choices", values: [q.correct] };
          break;
        case "multipleChoice":
          answer = { type: "choices", values: q.correct };
          break;
        case "sentenceOrdering":
          answer = { type: "ordered", values: q.correct };
          break;
        case "wordMatching":
          answer = { type: "pairs", values: q.correct };
          break;
        case "guidedWriting":
          answer = {
            type: "text",
            value: locale === "ru" ? "Зовем се Миа." : "Zovem se Mia.",
          };
          break;
        default:
          answer = { type: "text", value: q.accepted[0]! };
      }
      const result = gradeSchema.parse(
        JSON.parse(
          evaluate(JSON.stringify({ question: q, answer, lenient: false })),
        ),
      );
      expect(result, `${id} (${locale})`).toEqual(
        q.type === "guidedWriting"
          ? { kind: "needs_review", accepted: false }
          : { kind: "correct", accepted: true },
      );
    }
  }
  const alphabet = pack.lessons[1]?.blocks.find(
    (block) => block.type === "alphabet",
  );
  if (!alphabet) throw new Error("Missing alphabet block");
  for (const { latin, cyrillic } of alphabet.letters) {
    expect(to_cyrillic(latin.lower), latin.lower).toBe(cyrillic.lower);
    expect(to_cyrillic(latin.upper), latin.upper).toBe(cyrillic.upper);
    expect(to_latin(cyrillic.lower), cyrillic.lower).toBe(latin.lower);
  }
  for (const word of pack.words) {
    expect(to_cyrillic(word.form.latin), word.id).toBe(word.form.cyrillic);
    expect(to_latin(word.form.cyrillic), word.id).toBe(word.form.latin);
  }
  for (const { id, sr } of pack.milePhrases ?? []) {
    expect(to_cyrillic(sr.latin), id).toBe(sr.cyrillic);
    expect(to_latin(sr.cyrillic), id).toBe(sr.latin);
  }
});
