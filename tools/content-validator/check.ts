import { readFile } from "node:fs/promises";
import { validatePack } from "../../packages/types/src/index.ts";
import {
  checkPackAudio,
  checkPackImages,
  mediaDirectory,
  starterPath,
} from "./media.ts";

try {
  const path = process.argv[2] ?? starterPath;
  const data = validatePack(JSON.parse(await readFile(path, "utf8")));
  const directory = process.argv[3] ?? mediaDirectory;
  await Promise.all([
    checkPackImages(data, directory),
    checkPackAudio(data, directory),
  ]);
  console.log(
    `${data.manifest.id} v${data.manifest.contentVersion}: ${data.courses.length} courses, ${data.lessons.length} lessons, ${data.words.length} words, ${data.exercises.length} exercises (${data.manifest.reviewStatus})`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
