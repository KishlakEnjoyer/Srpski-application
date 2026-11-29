import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs, promisify } from "node:util";
import { format } from "prettier";
import {
  validatePack,
  type Pronunciation,
  type Serbian,
} from "../../packages/types/src/index.ts";
import {
  checkAudioBytes,
  checkPackAudio,
  mediaDirectory,
  starterPath,
} from "./media.ts";

const defaultVoice = "sr-RS-Chirp3-HD-Kore";
const locale = "sr-RS";
const run = promisify(execFile);

async function accessToken() {
  const explicit = process.env.SRPSKI_GOOGLE_ACCESS_TOKEN?.trim();
  if (explicit) return explicit;
  try {
    const { stdout } = await run(
      "gcloud",
      ["auth", "application-default", "print-access-token"],
      {
        timeout: 20_000,
      },
    );
    if (stdout.trim()) return stdout.trim();
  } catch {
    // Authentication is an authoring step. The learner never receives a credential.
  }
  throw new Error(
    "Configure Google application-default credentials or set SRPSKI_GOOGLE_ACCESS_TOKEN.",
  );
}

async function synthesize(
  text: string,
  voice: string,
  project: string,
  token: string,
) {
  const response = await fetch(
    "https://texttospeech.googleapis.com/v1/text:synthesize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-goog-user-project": project,
      },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: locale, name: voice },
        audioConfig: { audioEncoding: "MP3" },
      }),
      signal: AbortSignal.timeout(25_000),
    },
  );
  if (!response.ok)
    throw new Error(
      `Google Cloud Text-to-Speech returned HTTP ${response.status}.`,
    );
  const result: unknown = await response.json();
  if (
    !result ||
    typeof result !== "object" ||
    !("audioContent" in result) ||
    typeof result.audioContent !== "string" ||
    result.audioContent.length > 700_000
  ) {
    throw new Error("Invalid audio response from Google Cloud Text-to-Speech.");
  }
  const contents = Buffer.from(result.audioContent, "base64");
  checkAudioBytes("google.mp3", contents);
  return contents;
}

try {
  const { values, positionals } = parseArgs({
    options: {
      project: { type: "string" },
      voice: { type: "string", default: defaultVoice },
      "dry-run": { type: "boolean" },
    },
    allowPositionals: true,
  });
  if (
    !positionals.length ||
    (positionals.some((value) => value === "all" || value === "dialogues") &&
      positionals.length !== 1)
  ) {
    throw new Error(
      "Usage: pnpm content:google-audio [--dry-run] [--project PROJECT_ID] [--voice VOICE] <content.id ... | all | dialogues>",
    );
  }
  const voice = values.voice;
  if (!/^sr-RS-(?:Standard-B|Chirp3-HD-[A-Za-z]+)$/.test(voice)) {
    throw new Error("Choose a Google Cloud voice for Serbian (sr-RS).");
  }
  const original = await readFile(starterPath, "utf8");
  const pack = validatePack(JSON.parse(original));
  const words = pack.words.map((word) => [word.id, word] as const);
  const lines = (pack.dialogues ?? []).flatMap(({ turns }) =>
    turns.map((turn) => [turn.exerciseId, turn] as const),
  );
  const byId = new Map<
    string,
    { form: Serbian; pronunciation?: Pronunciation }
  >([...words, ...lines]);
  const selected =
    positionals[0] === "all"
      ? words
      : positionals[0] === "dialogues"
        ? lines
        : [...new Set(positionals)].map((id) => {
            const entry = byId.get(id);
            if (!entry) throw new Error(`Unknown pronunciation ID: ${id}`);
            return [id, entry] as const;
          });
  const pending = selected.filter(
    ([, { pronunciation }]) => pronunciation?.source.voice !== voice,
  );
  const characters = [
    ...new Set(pending.map(([, { form }]) => form.cyrillic)),
  ].reduce((total, text) => total + Array.from(text).length, 0);
  console.log(`${pending.length} entries, ${characters} characters, ${voice}`);
  if (!values["dry-run"] && pending.length) {
    const project = values.project ?? process.env.GOOGLE_CLOUD_PROJECT;
    if (!project?.trim())
      throw new Error(
        "Select the billing project with --project or GOOGLE_CLOUD_PROJECT.",
      );
    const token = await accessToken();
    const clips = new Map<string, { file: string; contents: Buffer }>();
    for (const [id, entry] of pending) {
      const text = entry.form.cyrillic;
      let clip = clips.get(text);
      if (!clip) {
        const contents = await synthesize(text, voice, project, token);
        const stamp = createHash("sha256")
          .update(contents)
          .digest("hex")
          .slice(0, 16);
        clip = {
          file: `google-${id.slice(0, 64)}-${stamp}.mp3`,
          contents,
        };
        clips.set(text, clip);
      }
      entry.pronunciation = {
        file: clip.file,
        locale,
        transcript: text,
        source: { kind: "googleCloud", voice },
      };
    }
    pack.manifest.contentVersion++;
    const updated = await format(JSON.stringify(validatePack(pack)), {
      parser: "json",
    });
    const audioDirectory = join(mediaDirectory, "audio");
    await mkdir(audioDirectory, { recursive: true });
    for (const { file, contents } of clips.values()) {
      await writeFile(join(audioDirectory, file), contents);
    }
    await checkPackAudio(pack, mediaDirectory);
    const staged = join(
      dirname(starterPath),
      `.srpski-audio-${process.pid}.json`,
    );
    try {
      await writeFile(staged, updated, { flag: "wx" });
      if ((await readFile(starterPath, "utf8")) !== original) {
        throw new Error(
          "The curriculum changed during audio generation. Run the command again.",
        );
      }
      await rename(staged, starterPath);
    } finally {
      await rm(staged, { force: true });
    }
    console.log(
      `Saved ${clips.size} Google Cloud recordings in curriculum v${pack.manifest.contentVersion}.`,
    );
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
