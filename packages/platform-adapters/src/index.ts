import { invoke } from "@tauri-apps/api/core";
import {
  gradeSchema,
  scheduleSchema,
  snapshotSchema,
  type Answer,
  type EngineQuestion,
  type Grade,
  type Rating,
  type Schedule,
} from "@srpski/types";
import {
  type LearningRepository,
  RevisionConflict,
  serializeBackup,
} from "./repository";

export { readBackupFile } from "./repository";
export { RevisionConflict, serializeBackup };
export type { LearningRepository };

export function exportNativeBackup(): Promise<boolean> {
  return invoke("export_backup");
}

export function openNativeUrl(url: string): Promise<void> {
  return invoke("plugin:opener|open_url", { url });
}

export interface LearningEngine {
  evaluate(
    question: EngineQuestion,
    answer: Answer,
    lenient: boolean,
  ): Promise<Grade>;
  reschedule(
    previous: Schedule | null,
    rating: Rating,
    now: number,
  ): Promise<Schedule>;
  toLatin(text: string): Promise<string>;
  toCyrillic(text: string): Promise<string>;
}

interface WasmModule {
  default(): Promise<unknown>;
  evaluate(json: string): string;
  reschedule(json: string): string;
  to_latin(text: string): string;
  to_cyrillic(text: string): string;
}

export async function platform(): Promise<{
  repository: LearningRepository;
  engine: LearningEngine;
}> {
  if (import.meta.env.MODE === "desktop") {
    return {
      repository: {
        load: async () => snapshotSchema.parse(await invoke("load_snapshot")),
        commit: async (expected, data) => {
          try {
            await invoke("commit_snapshot", {
              expected,
              payload: serializeBackup(data),
            });
          } catch (error) {
            if (error === "conflict") throw new RevisionConflict();
            throw error;
          }
        },
      },
      engine: {
        evaluate: async (question, answer, lenient) =>
          gradeSchema.parse(
            await invoke("evaluate", { question, answer, lenient }),
          ),
        reschedule: async (previous, rating, now) =>
          scheduleSchema.parse(
            await invoke("reschedule", { previous, rating, now }),
          ),
        toLatin: (text) => invoke("transcribe", { text, cyrillic: false }),
        toCyrillic: (text) => invoke("transcribe", { text, cyrillic: true }),
      },
    };
  }

  const modules = import.meta.glob<WasmModule>("./wasm/srpski_wasm.js");
  const loadEngine = modules["./wasm/srpski_wasm.js"];
  if (!loadEngine) throw new Error("missing_wasm");
  const [wasm, { WebRepository }] = await Promise.all([
    loadEngine(),
    import("./web"),
  ]);
  await wasm.default();
  return {
    repository: new WebRepository(),
    engine: {
      evaluate: async (question, answer, lenient) =>
        gradeSchema.parse(
          JSON.parse(
            wasm.evaluate(JSON.stringify({ question, answer, lenient })),
          ),
        ),
      reschedule: async (previous, rating, now) =>
        scheduleSchema.parse(
          JSON.parse(
            wasm.reschedule(JSON.stringify({ previous, rating, now })),
          ),
        ),
      toLatin: async (text) => wasm.to_latin(text),
      toCyrillic: async (text) => wasm.to_cyrillic(text),
    },
  };
}
