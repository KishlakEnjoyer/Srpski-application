import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { format } from "prettier";
import { validatePack } from "../../packages/types/src/index.ts";
import {
  checkPackImages,
  mediaDirectory,
  readImage,
  starterPath,
} from "./media.ts";

try {
  const [wordId, path, ru, en] = process.argv.slice(2);
  if (
    process.argv.length !== 6 ||
    !wordId ||
    !path ||
    !ru?.trim() ||
    !en?.trim()
  ) {
    throw new Error(
      'Usage: pnpm content:attach-image word.school <image-path> "<Russian alt>" "<English alt>"',
    );
  }
  const original = await readFile(starterPath, "utf8");
  const pack = validatePack(JSON.parse(original));
  const word = pack.words.find(({ id }) => id === wordId);
  if (!word) throw new Error(`Unknown vocabulary ID: ${wordId}`);

  const { contents, extension } = await readImage(path);
  const stamp = createHash("sha256")
    .update(contents)
    .digest("hex")
    .slice(0, 16);
  const file = `${word.id.slice(0, 65)}-${stamp}${extension}`;
  word.illustration = { file, alt: { ru: ru.trim(), en: en.trim() } };
  pack.manifest.contentVersion++;
  const updated = await format(JSON.stringify(validatePack(pack)), {
    parser: "json",
  });

  await mkdir(mediaDirectory, { recursive: true });
  const asset = join(mediaDirectory, file);
  try {
    await writeFile(asset, contents, { flag: "wx" });
  } catch (error) {
    if (
      !(error instanceof Error && "code" in error && error.code === "EEXIST") ||
      !(await readFile(asset)).equals(contents)
    ) {
      throw error;
    }
  }
  await checkPackImages(pack, mediaDirectory);

  const temporary = await mkdtemp(join(dirname(starterPath), ".srpski-media-"));
  try {
    const staged = join(temporary, "starter.json");
    await writeFile(staged, updated);
    if ((await readFile(starterPath, "utf8")) !== original) {
      throw new Error(
        "The curriculum changed during the import. Run the command again.",
      );
    }
    await rename(staged, starterPath);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
  console.log(
    `Attached ${file} to ${wordId} in curriculum v${pack.manifest.contentVersion}.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
