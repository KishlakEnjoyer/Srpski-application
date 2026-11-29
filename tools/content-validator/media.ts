import { readFile, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ContentPack } from "../../packages/types/src/index.ts";

export const starterPath = fileURLToPath(
  new URL("../../content/seed/starter.json", import.meta.url),
);
export const mediaDirectory = fileURLToPath(
  new URL("../../apps/learner/public/media/", import.meta.url),
);

const maxImageBytes = 1024 * 1024;
const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export async function readImage(path: string) {
  const info = await stat(path);
  if (!info.isFile() || info.size > maxImageBytes) {
    throw new Error(
      `Choose a PNG, JPEG or WebP file no larger than 1 MiB (${path}).`,
    );
  }
  const contents = await readFile(path);
  const ext = extname(path).toLowerCase();
  const matchesFormat =
    (ext === ".png" &&
      contents.subarray(0, 8).equals(pngSignature) &&
      contents.toString("ascii", 12, 16) === "IHDR") ||
    ((ext === ".jpg" || ext === ".jpeg") &&
      contents[0] === 0xff &&
      contents[1] === 0xd8 &&
      contents[2] === 0xff) ||
    (ext === ".webp" &&
      contents.toString("ascii", 0, 4) === "RIFF" &&
      contents.toString("ascii", 8, 12) === "WEBP");
  if (
    contents.length < 24 ||
    contents.length > maxImageBytes ||
    !matchesFormat
  ) {
    throw new Error(`Invalid image or mismatched extension (${path}).`);
  }
  return { contents, extension: ext === ".jpeg" ? ".jpg" : ext };
}

export async function checkPackImages(pack: ContentPack, directory: string) {
  const files = new Set<string>();
  for (const word of pack.words) {
    if (word.illustration) files.add(word.illustration.file);
  }
  for (const lesson of pack.lessons) {
    for (const block of lesson.blocks) {
      if (block.type === "theory" && block.illustration) {
        files.add(block.illustration.file);
      }
    }
  }
  await Promise.all([...files].map((file) => readImage(join(directory, file))));
}

export function checkAudioBytes(file: string, contents: Buffer) {
  const valid =
    file.endsWith(".mp3") &&
    (contents.toString("ascii", 0, 3) === "ID3" ||
      (contents[0] === 0xff && ((contents[1] ?? 0) & 0xe0) === 0xe0));
  if (!valid || contents.length < 128 || contents.length > 512 * 1024) {
    throw new Error(`Invalid audio file or unsupported size (${file}).`);
  }
}

export async function checkPackAudio(pack: ContentPack, directory: string) {
  const files = new Set(
    [
      ...pack.words,
      ...(pack.dialogues ?? []).flatMap(({ turns }) => turns),
    ].flatMap(({ pronunciation }) =>
      pronunciation ? [pronunciation.file] : [],
    ),
  );
  await Promise.all(
    [...files].map(async (file) => {
      const contents = await readFile(join(directory, "audio", file));
      checkAudioBytes(file, contents);
    }),
  );
}
