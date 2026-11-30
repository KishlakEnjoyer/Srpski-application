import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  backupSchema,
  emptyBackup,
  validatePack,
} from "../packages/types/src/index.ts";

test("answers Mile in Serbian, recovers from a wrong reply and recalls the phrase after reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/#/review");
  await page.getByRole("link", { name: /Диалоги с Миле/ }).click();
  await expect(page.getByRole("link", { name: /Знакомство/ })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Дорога до почты/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Повторить фразу по памяти" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: /В кафе/ }).click();
  await expect(
    page.getByText("Dobar dan! Šta želite da popijete?", { exact: true }),
  ).toHaveAttribute("lang", "sr-Latn");
  const google = page.getByRole("link", {
    name: "Прослушать реплику Миле в Google Переводчике",
  });
  const url = new URL((await google.getAttribute("href"))!);
  expect(url.hostname).toBe("translate.google.com");
  expect(url.searchParams.get("sl")).toBe("sr");
  expect(url.searchParams.get("text")).toBe(
    "Добар дан! Шта желите да попијете?",
  );
  const translation = page.getByText("Добрый день! Что будете пить?", {
    exact: true,
  });
  await expect(translation).toBeHidden();
  await page.getByText("Показать перевод", { exact: true }).click();
  await expect(translation).toBeVisible();
  await page.getByText("Скрыть перевод", { exact: true }).click();
  await expect(translation).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );

  const check = page.getByRole("button", { name: "Проверить", exact: true });
  const next = page.getByRole("button", { name: "Продолжить", exact: true });
  const retry = page.getByRole("button", {
    name: "Попробовать ещё раз",
    exact: true,
  });
  const exercise = page.locator(".exercise-panel");
  const mileLine = page.locator(".dialogue-line");
  await expect(mileLine).toHaveCount(1);
  await page
    .getByRole("button", { name: "Samo vodu, molim vas.", exact: true })
    .click();
  await check.click();
  await expect(exercise).toHaveAttribute("data-verdict", "incorrect");
  await expect(mileLine).toHaveCount(1);
  await expect(next).toHaveCount(0);
  await retry.click();
  await expect(mileLine).toHaveCount(1);
  await page
    .getByRole("button", { name: "Jedan čaj, molim vas.", exact: true })
    .click();
  await check.click();
  await expect(exercise).toHaveAttribute("data-verdict", "correct");
  await expect(mileLine).toHaveCount(1);
  await next.click();
  await expect(mileLine).toHaveCount(1);
  await expect(mileLine).toContainText("Izvolite. Da li želite još nešto?");
  await page.getByText("Предыдущие реплики", { exact: true }).click();
  await expect(page.locator(".dialogue-history")).toContainText(
    "Jedan čaj, molim vas.",
  );
  await page
    .getByRole("button", { name: "Račun, molim vas.", exact: true })
    .click();
  await check.click();
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Диалог завершён" }),
  ).toBeVisible();
  await expect(mileLine).toHaveCount(0);
  await page
    .getByRole("link", { name: "К диалогам", exact: true })
    .first()
    .click();
  await page.reload();
  await page.getByRole("link", { name: "Повторить фразу по памяти" }).click();
  const input = page.getByRole("textbox", { name: "Ваш ответ" });
  await expect(
    page.getByText("Račun, molim vas.", { exact: true }),
  ).toHaveCount(0);
  await input.fill("Donosite večeru.");
  await check.click();
  await expect(exercise).toHaveAttribute("data-verdict", "review");
  await expect(
    page.getByText("Račun, molim vas.", { exact: true }),
  ).toBeVisible();
  await retry.click();
  await input.fill("Рачун молим вас");
  await check.click();
  await expect(exercise).toHaveAttribute("data-verdict", "correct");
});

test("opens a curriculum word in Google Translate with Serbian set as the source", async ({
  page,
  context,
}) => {
  await context.route("https://translate.google.com/**", (route) =>
    route.fulfill({
      body: "Google Translate test page",
      contentType: "text/plain",
    }),
  );
  await page.goto("/#/vocabulary");
  const audio = page.getByRole("link", {
    name: "Прослушать čaj в Google Переводчике",
    exact: true,
  });
  await expect(audio).toBeVisible();
  const opened = context.waitForEvent("page");
  await audio.click();
  const translate = await opened;
  await expect(translate.locator("body")).toHaveText(
    "Google Translate test page",
  );
  const url = new URL(translate.url());
  expect(url.origin).toBe("https://translate.google.com");
  expect(url.searchParams.get("sl")).toBe("sr");
  expect(url.searchParams.get("tl")).toBe("ru");
  expect(url.searchParams.get("text")).toBe("чај");
  await page.getByRole("link", { name: "Тренажёр", exact: true }).click();
  await expect(page.getByRole("link", { name: /На слух/ })).toHaveCount(0);
  await page.goto("/#/review/listening");
  await expect(
    page.getByText("Для тренировки нужны аудиозаписи из Google Cloud."),
  ).toBeVisible();
});

test("offers an optional lesson check and practices only material reached in the course", async ({
  page,
}) => {
  await page.goto("/#/course/path/course.general");
  const practice = page.getByRole("link", { name: "Тренировка по прогрессу" });
  await practice.click();
  await expect(page.getByRole("combobox", { name: "Режим" })).toHaveValue(
    "studied",
  );
  await expect(
    page.getByRole("button", { name: "Начать тренировку" }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "К программе курса" }).click();
  await page.getByRole("link", { name: "Начать урок", exact: true }).click();
  const next = page.getByRole("button", { name: "Продолжить", exact: true });
  const check = page.getByRole("button", { name: "Проверить", exact: true });
  await next.click();
  await next.click();
  await page.getByRole("button", { name: "Южнославянские языки" }).click();
  await check.click();
  await page.getByRole("link", { name: "К программе курса" }).click();
  await practice.click();
  await expect(page.getByText("1 задание в подходе")).toBeVisible();
  await page.getByRole("link", { name: "К программе курса" }).click();
  await page
    .getByRole("link", { name: "Продолжить урок", exact: true })
    .click();
  await next.click();
  await page.getByRole("button", { name: "Вук Караджич" }).click();
  await check.click();
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Закрепим материал?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Продолжить", exact: true }),
  ).toHaveAttribute("href", "#/course/lesson.alphabet");
  await page
    .getByRole("link", { name: "Закрепить материал", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Контрольная по уроку" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Обе записи могут быть сербскими." })
    .click();
  await page.getByRole("button", { name: "Ответить", exact: true }).click();
  await expect(page.locator(".feedback")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Оба экспоната относятся к XIX веку." })
    .click();
  await page.getByRole("button", { name: "Завершить контрольную" }).click();
  await expect(page.getByText("Правильно выполнено 1 из 2")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Разбор ответов" }),
  ).toBeVisible();
  const result = page.locator(".completion");
  const continueLesson = result.getByRole("link", { name: "Продолжить урок" });
  await expect(continueLesson).toHaveClass(/button-primary/);
  await expect(
    result.getByRole("button", { name: "Пройти контрольную ещё раз" }),
  ).toHaveClass(/button-ghost/);
  await continueLesson.click();
  await expect(
    page.getByRole("heading", { name: "Сербский алфавит" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "К программе курса" }).click();
  await practice.click();
  await expect(page.getByText("2 задания в подходе")).toBeVisible();
  await page.getByRole("combobox", { name: "Уровень" }).selectOption("B2");
  await expect(
    page.getByRole("button", { name: "Начать тренировку" }),
  ).toBeDisabled();
});

test("retains a completed version-one alphabet lesson and checks whole sentences in both directions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const now = Date.now();
  const backup = emptyBackup(now);
  backup.settings.script = "both";
  backup.progress.push({
    lessonId: "lesson.alphabet",
    lessonVersion: 1,
    completed: true,
    step: 6,
    feedbackId: null,
    updatedAt: now,
  });
  await page.goto("/#/settings");
  await page.locator("input[type=file]").setInputFiles({
    name: "alphabet-v1.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.getByRole("button", { name: "Подтвердить" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Резервная копия восстановлена",
  );
  await page.goto("/#/course/lesson.alphabet");
  await expect(
    page.getByRole("heading", { name: "Урок завершён" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Как звучат сложные буквы" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Закрепить материал" }).click();

  const question = page.locator(".exercise-panel h2");
  const answer = page.getByRole("textbox", { name: "Ваш ответ" });
  await expect(question.locator("[lang='sr-Cyrl']")).toHaveText(
    "Ђак чита код куће.",
  );
  await expect(question.locator("[lang='sr-Latn']")).toHaveCount(0);
  await answer.fill("Džak čita kod kuće.");
  await page.getByRole("button", { name: "Ответить", exact: true }).click();
  await expect(question.locator("[lang='sr-Latn']")).toHaveText(
    "Džak je pored kuće.",
  );
  await expect(question.locator("[lang='sr-Cyrl']")).toHaveCount(0);
  await answer.fill("Џак је поред куће.");
  await page.getByRole("button", { name: "Завершить контрольную" }).click();
  await expect(page.getByText("Правильно выполнено 1 из 2")).toBeVisible();
  await page.getByText("Задание 1 · Проверьте ответ", { exact: true }).click();
  await expect(
    page.getByText("Đak čita kod kuće.", { exact: true }),
  ).toHaveAttribute("lang", "sr-Latn");
  const next = page.getByRole("link", { name: "Продолжить урок", exact: true });
  await expect(next).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Две письменности", level: 1 }),
  ).toBeVisible();
});

test("runs the final course test through B2 and reports results without advancing lessons", async ({
  page,
}) => {
  const pack = validatePack(
    JSON.parse(
      await readFile(
        new URL("../content/seed/starter.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  const course = pack.courses.find(({ id }) => id === "course.general")!;
  const selected = course.finalAssessment!;
  await page.goto("/#/course/path/course.general");
  await expect(
    page.getByRole("link", { name: /Передаём суть текста другому читателю/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Итоговая контрольная", exact: true })
    .click();
  for (const [index, entry] of selected.entries()) {
    const question = pack.exercises.find(
      ({ id }) => id === entry.exerciseId,
    )!.question;
    let answer: string;
    if (question.type === "trueFalse") {
      const correct = question.correct === "true";
      answer = (index === 0 ? !correct : correct) ? "Верно" : "Неверно";
    } else if (question.type === "singleChoice") {
      const option = question.options.find(
        ({ id }) => id === question.correct,
      )!;
      answer = "latin" in option.label ? option.label.latin : option.label.ru;
    } else {
      throw new Error("Unexpected question format in the bundled final test");
    }
    await page.getByRole("button", { name: answer, exact: true }).click();
    await page
      .getByRole("button", {
        name:
          index + 1 === selected.length ? "Завершить контрольную" : "Ответить",
        exact: true,
      })
      .click();
  }
  await expect(page.getByText("Правильно выполнено 19 из 20")).toBeVisible();
  const b2 = page.locator(".assessment-levels > div").filter({ hasText: "B2" });
  await expect(b2).toContainText("Правильно выполнено 4 из 4");
  await page.getByText("Задание 1 · Проверьте ответ", { exact: true }).click();
  await expect(
    page.getByText(/Исторические памятники сербской письменности/),
  ).toBeVisible();
  await page
    .locator(".completion")
    .getByRole("link", { name: "К программе курса" })
    .click();
  await expect(page.getByText("Пройдено уроков: 0 из 44")).toBeVisible();
});

test("shows home statistics and navigates the course carousel at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  const stats = page.getByRole("region", { name: "Твоя статистика" });
  await expect(stats.locator("dd")).toHaveText(["0", "0", "0"]);
  await expect(
    stats.getByRole("link", { name: "Слов к повторению" }),
  ).toHaveAttribute("href", "#/review");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(page.locator(".course-rows")).toHaveCount(0);

  const carousel = page.getByRole("region", { name: "Курсы", exact: true });
  const track = carousel.getByRole("list");
  const previous = carousel.getByRole("button", { name: "Предыдущие курсы" });
  const next = carousel.getByRole("button", { name: "Следующие курсы" });
  await expect(track.getByRole("listitem")).toHaveCount(8);
  await expect(
    carousel.getByRole("link", { name: "Все курсы" }),
  ).toHaveAttribute("href", "#/course");
  await expect(previous).toBeDisabled();
  await next.click();
  await expect
    .poll(() => track.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect(previous).toBeEnabled();
  await track.press("ArrowLeft");
  await expect(previous).toBeDisabled();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  await track.evaluate((element) =>
    element.scrollTo({ left: element.scrollWidth }),
  );
  await expect(next).toBeDisabled();
  await track.getByRole("link", { name: /^Переезд в Сербию/ }).click();
  await expect(
    page.getByRole("heading", { name: "Переезд в Сербию", level: 1 }),
  ).toBeVisible();
});

test("Mile shows the first-run tour, resumes it, and lets the learner skip or replay it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  const guide = page.getByRole("region", { name: "Знакомство с Миле" });
  const phrase = page.getByRole("region", { name: "Фраза от Миле" });
  const mark = page
    .getByRole("link", { name: "Srpski", exact: true })
    .locator("img");
  await expect
    .poll(() => mark.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(128);
  await expect(
    guide.getByRole("heading", { name: "Привет, я Миле" }),
  ).toBeVisible();
  await expect(guide.locator("q")).toContainText(
    "Покажу, с чего начать сербский",
  );
  await expect(guide.locator("q [lang='sr-Latn']")).toHaveText("Zdravo!");
  await expect(phrase).toHaveCount(0);
  await expect(guide).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(guide).toHaveCSS("box-shadow", "none");
  const pose = guide.locator("img");
  await expect(pose).toHaveAttribute("src", /mile-welcome\.png$/);
  await expect
    .poll(() => pose.evaluate((image: HTMLImageElement) => image.naturalHeight))
    .toBe(420);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  const mobilePose = await pose.boundingBox();
  expect(mobilePose?.width).toBeGreaterThan(128);
  const guideBounds = await guide.boundingBox();
  const heroBounds = await page.locator(".hero").boundingBox();
  expect(heroBounds?.y).toBeGreaterThan(
    (guideBounds?.y ?? 0) + (guideBounds?.height ?? 0),
  );
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect.poll(async () => (await pose.boundingBox())?.width).toBe(232);
  await page.setViewportSize({ width: 375, height: 780 });

  const advance = () =>
    guide.getByRole("button", { name: "Дальше", exact: true }).click();
  await advance();
  await expect(page).toHaveURL(/#\/course$/);
  await expect(
    guide.getByRole("heading", { name: "Начнём с самого начала" }),
  ).toBeFocused();
  await expect(pose).toHaveAttribute("src", /mile-study\.png$/);
  await page.reload();
  await expect(guide.getByText("2 из 4", { exact: true })).toBeVisible();
  await advance();
  await expect(page).toHaveURL(/#\/vocabulary$/);
  await expect(pose).toHaveAttribute("src", /mile-practice\.png$/);
  await guide.getByRole("button", { name: "Пропустить", exact: true }).click();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  await page.reload();
  await expect(guide).toHaveCount(0);
  await expect(phrase).toBeVisible();

  await page.getByRole("link", { name: "Настройки", exact: true }).click();
  await page
    .getByRole("button", { name: "Повторить знакомство с Миле" })
    .click();
  await expect(guide.getByText("1 из 4", { exact: true })).toBeVisible();
  await page.reload();
  await expect(guide.getByText("1 из 4", { exact: true })).toBeVisible();
  await advance();
  await advance();
  await advance();
  await expect(page).toHaveURL(/#\/review$/);
  await guide.getByRole("button", { name: "К первому уроку" }).click();
  await expect(
    page.getByRole("heading", { name: "Краткая история сербского языка" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  await expect(guide).toHaveCount(0);
  await expect(phrase).toBeVisible();
});

test("Mile offers another Serbian phrase with a hidden translation and respects script and language", async ({
  page,
}) => {
  const { milePhrases } = JSON.parse(
    await readFile(
      new URL("../content/seed/starter.json", import.meta.url),
      "utf8",
    ),
  ) as typeof import("../content/seed/starter.json");
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  const mile = page.getByRole("region", { name: "Фраза от Миле" });
  const latin = mile.locator("q [lang='sr-Latn']");
  const cyrillic = mile.locator("q [lang='sr-Cyrl']");
  const show = mile.getByRole("button", { name: "Показать перевод" });
  const next = mile.getByRole("button", { name: "Другая фраза" });
  const original = await latin.textContent();
  const entry = milePhrases.find(({ sr }) => sr.latin === original)!;
  await expect(cyrillic).toHaveCount(0);
  await expect(mile).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(mile.locator("img")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  await expect(
    mile.getByText(entry.translation.ru, { exact: true }),
  ).toBeHidden();
  await show.click();
  await expect(
    mile.getByText(entry.translation.ru, { exact: true }),
  ).toBeVisible();
  await mile.getByRole("button", { name: "Скрыть перевод" }).click();
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await show.click();
  await next.click();
  await expect(latin).not.toHaveText(original!);
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await expect(mile.locator(".mile-translation")).toBeHidden();

  await page.getByRole("link", { name: "Настройки", exact: true }).click();
  await expect(mile).toHaveCount(0);
  const scripts = page.getByRole("group", { name: "Сербская письменность" });
  await expect(scripts.locator("[lang='sr-Latn']")).toHaveText([
    "Zdravo!",
    "Zdravo!",
  ]);
  await expect(scripts.locator("[lang='sr-Cyrl']")).toHaveText([
    "Здраво!",
    "Здраво!",
  ]);
  const bothScripts = scripts.getByRole("radio", { name: /Обе письменности/ });
  await bothScripts.click();
  await expect(bothScripts).toBeChecked();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  const bothLatin = await latin.textContent();
  const both = milePhrases.find(({ sr }) => sr.latin === bothLatin)!;
  await expect(cyrillic).toHaveText(both.sr.cyrillic);
  await page.getByRole("link", { name: "Настройки", exact: true }).click();
  const cyrillicScript = scripts.getByRole("radio", { name: /^Кириллица/ });
  await cyrillicScript.click();
  await expect(cyrillicScript).toBeChecked();
  await page.locator("#setting-locale").selectOption("en");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  const english = page.getByRole("region", { name: "A phrase from Mile" });
  const onlyCyrillic = english.locator("q [lang='sr-Cyrl']");
  const current = await onlyCyrillic.textContent();
  const englishEntry = milePhrases.find(({ sr }) => sr.cyrillic === current)!;
  await expect(english.locator("q [lang='sr-Latn']")).toHaveCount(0);
  await english.getByRole("button", { name: "Show translation" }).click();
  await expect(
    english.getByText(englishEntry.translation.en, { exact: true }),
  ).toBeVisible();
});

test("shows eight courses and reuses a saved personal draft in a later lesson", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  await page.getByRole("link", { name: "Курсы", exact: true }).click();
  const catalog = page.locator(".catalog-list");
  await expect(catalog.getByRole("listitem")).toHaveCount(8);
  for (const name of [
    "Сербский с нуля",
    "Про себя",
    "Спорт",
    "Части тела",
    "Еда",
    "Полезные фразы",
    "Учёба в школе и университете",
    "Переезд в Сербию",
  ]) {
    await expect(
      catalog.getByRole("link", { name: new RegExp(`^${name}`) }),
    ).toBeVisible();
  }
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  await catalog.getByRole("link", { name: /^Про себя/ }).click();
  await expect(
    page.getByRole("heading", { name: "Про себя", level: 1 }),
  ).toBeVisible();
  await page.getByRole("link", { name: /^Как меня зовут и откуда я/ }).click();
  const next = page.getByRole("button", { name: "Продолжить", exact: true });
  const check = page.getByRole("button", { name: "Проверить", exact: true });
  await next.click();
  await next.click();
  await page.getByRole("textbox", { name: "Ваш ответ" }).fill("se");
  await check.click();
  await next.click();
  await page.getByRole("button", { name: "iz", exact: true }).click();
  await check.click();
  await next.click();
  await page
    .getByRole("button", { name: "U Novom Sadu.", exact: true })
    .click();
  await check.click();
  await next.click();

  const draft = page.getByRole("textbox", { name: "Твой текст" });
  const original = "Zovem se Sofija. Ja sam iz Niša.";
  const revised = "Зовем се Софија. Ја сам из Ниша.";
  await draft.fill(original);
  await page.getByRole("button", { name: "Сохранить текст" }).click();
  await expect(page.getByText("Текст сохранён", { exact: true })).toBeVisible();
  await page.reload();
  await expect(draft).toHaveValue(original);
  await page.getByRole("button", { name: "Исправить текст" }).click();
  await expect(draft).toHaveValue(original);
  await draft.fill(revised);
  await page.getByRole("button", { name: "Сохранить текст" }).click();
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Урок завершён" }),
  ).toBeVisible();
  await expect(page.locator(".completed-draft")).toHaveText(revised);
  await expect(
    page.getByRole("link", { name: "Продолжить", exact: true }),
  ).toHaveAttribute("href", "#/course/lesson.about-me-routine");
  await page
    .getByRole("link", { name: "К программе курса", exact: true })
    .click();
  await expect(page.getByText("Пройдено уроков: 1 из 3")).toBeVisible();
  await page.getByRole("link", { name: /^Короткий рассказ о себе/ }).click();
  await next.click();
  await next.click();
  await page
    .getByRole("button", { name: "Volim da čitam i da crtam.", exact: true })
    .click();
  await check.click();
  await next.click();
  await page.getByRole("button", { name: "Da trči.", exact: true }).click();
  await check.click();
  await next.click();
  await page.getByRole("button", { name: "Učim srpski.", exact: true }).click();
  await page
    .getByRole("button", { name: "Volim da čitam.", exact: true })
    .click();
  await check.click();
  await next.click();
  await page
    .getByText("Твои тексты из предыдущих уроков", { exact: true })
    .click();
  await expect(page.getByText(revised, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Твоя статистика" }).locator("dd").first(),
  ).toHaveText("1");
  await page
    .getByRole("region", { name: "Курсы", exact: true })
    .getByRole("link", { name: /^Сербский с нуля/ })
    .click();
  await expect(page.getByText("Пройдено уроков: 0 из 44")).toBeVisible();
});

test("completes a local lesson, restores feedback and reviews a saved word", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Zdravo!" })).toBeVisible();
  const desktopNav = page.getByRole("navigation", {
    name: "Основная навигация",
  });
  expect((await desktopNav.boundingBox())?.y).toBeLessThan(70);
  await expect(page.locator(".hero")).toHaveCSS(
    "background-image",
    /linear-gradient/,
  );
  await page.getByRole("link", { name: "Курсы", exact: true }).click();
  await page.getByRole("link", { name: /^Сербский с нуля/ }).click();
  await page.getByRole("link", { name: /Две письменности/ }).click();
  await expect(
    page.getByRole("heading", { name: "Две письменности", level: 1 }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  const teaImage = page.getByRole("img", {
    name: "Прозрачный стакан с чёрным чаем",
  });
  await expect(teaImage).toBeVisible();
  await expect
    .poll(() =>
      teaImage.evaluate(
        (element) => (element as HTMLImageElement).naturalWidth,
      ),
    )
    .toBe(384);
  await page
    .getByRole("button", { name: "Сохранить слово", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByRole("button", { name: "kuća", exact: true }).click();
  await page.getByRole("button", { name: "Проверить", exact: true }).click();
  await expect(
    page.getByText("Проверьте ответ", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".feedback")).toHaveCSS(
    "color",
    "rgb(165, 39, 50)",
  );
  await expect(
    page.getByRole("button", { name: "kuća", exact: true }),
  ).toHaveCSS("border-top-color", "rgb(165, 39, 50)");
  await page.reload();
  await expect(
    page.getByText("Проверьте ответ", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Справка/ }).click();
  await expect(page.getByText("Частые ошибки")).toBeVisible();
  await page.getByRole("link", { name: "Продолжить урок" }).click();
  await page.getByRole("button", { name: "Попробовать ещё раз" }).click();
  await page.getByRole("button", { name: "čaj", exact: true }).click();
  const check = () =>
    page.getByRole("button", { name: "Проверить", exact: true }).click();
  const next = () =>
    page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await check();
  await expect(page.getByText("Верно", { exact: true })).toBeVisible();
  await expect(page.locator(".feedback")).toHaveCSS(
    "color",
    "rgb(23, 100, 59)",
  );
  await expect(
    page.getByRole("button", { name: "čaj", exact: true }),
  ).toHaveCSS("border-top-color", "rgb(23, 100, 59)");
  await next();
  const input = page.getByRole("textbox", { name: "Ваш ответ" });
  await input.fill("kuca");
  await check();
  await expect(page.getByText("Проверьте диакритические знаки")).toBeVisible();
  await page.getByRole("button", { name: "Попробовать ещё раз" }).click();
  await input.fill("kuca");
  await input.evaluate((element) =>
    (element as HTMLInputElement).setSelectionRange(2, 3),
  );
  await page.getByRole("button", { name: "ć", exact: true }).click();
  await expect(input).toHaveValue("kuća");
  await expect(input).toBeFocused();
  await check();
  await next();
  await input.fill("школа");
  await check();
  await next();
  await page.getByRole("button", { name: "ljudi", exact: true }).click();
  await page.getByRole("button", { name: "džep", exact: true }).click();
  await check();
  await next();
  await page.getByRole("button", { name: "Неверно", exact: true }).click();
  await check();
  await next();
  await page.getByLabel("žaba").selectOption("frog");
  await page.getByLabel("njiva").selectOption("field");
  await page.getByLabel("džep").selectOption("pocket");
  await check();
  await next();
  await expect(
    page.getByRole("heading", { name: "Урок завершён" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Тренажёр", exact: true }).click();
  await expect(teaImage).toHaveCount(0);
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(teaImage).toBeVisible();
  await page.getByRole("button", { name: "Хорошо" }).click();
  await expect(page.getByText(/Следующее повторение/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Следующее повторение/)).toBeVisible();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Твоя статистика" }).locator("dd"),
  ).toHaveText(["1", "1", "0"]);
});

test("opens settings with the gear and keeps a personal word in the dictionary and review queue", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const gear = page.getByRole("link", { name: "Настройки", exact: true });
  await expect(gear).toHaveText("");
  await expect(gear.locator("svg")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);
  await gear.click();
  await expect(
    page.getByRole("heading", { name: "Настройки", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Словарь", exact: true }).click();
  await page.getByRole("button", { name: "Добавить своё слово" }).click();
  await page
    .getByRole("textbox", { name: "Слово или фраза на сербском" })
    .fill("мајица");
  await page
    .getByRole("textbox", { name: "Перевод", exact: true })
    .fill("футболка");
  await page
    .getByRole("button", { name: "Сохранить слово", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "Мои слова", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".word-row")).toContainText("majica");
  await page.reload();
  await page.getByRole("textbox", { name: /Поиск/ }).fill("мајица");
  await expect(page.locator(".word-row")).toHaveCount(1);
  await expect(page.locator(".word-row")).toContainText("футболка");
  await page.getByRole("link", { name: "Тренажёр", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "majica", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Показать ответ", exact: true })
    .click();
  await expect(page.getByText("футболка", { exact: true })).toBeVisible();
});

test("builds a B2 practice set and repeats a persisted mistake without changing lesson progress", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  await page.getByRole("link", { name: "Курсы", exact: true }).click();
  await page.getByRole("link", { name: /^Сербский с нуля/ }).click();
  await expect(
    page.getByRole("link", { name: /Аргументы и позиция автора/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Тренажёр", exact: true }).click();
  await page.getByRole("link", { name: /Подборка упражнений/ }).click();
  const selectTopic = async () => {
    await page
      .getByRole("combobox", { name: "Уровень", exact: true })
      .selectOption("B2");
    await page
      .getByRole("combobox", { name: "Тема", exact: true })
      .selectOption("lesson.verb-aspect");
  };
  await selectTopic();
  await expect(page.getByText("5 заданий в подходе")).toBeVisible();
  await page.getByRole("checkbox", { name: "Разрешить подсказки" }).uncheck();
  await page.evaluate(() => {
    Math.random = () => 0;
  });
  await page.getByRole("button", { name: "Начать тренировку" }).click();
  await expect(
    page.getByRole("button", { name: "Показать подсказку" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "napisala", exact: true }).click();
  await page.getByRole("button", { name: "Проверить", exact: true }).click();
  await expect(
    page.getByText("Проверьте ответ", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await selectTopic();
  await page.getByRole("combobox", { name: "Режим" }).selectOption("mistakes");
  await expect(page.getByText("1 задание в подходе")).toBeVisible();
  await page.getByRole("button", { name: "Начать тренировку" }).click();
  await page.getByRole("button", { name: "pisala", exact: true }).click();
  await page.getByRole("button", { name: "Проверить", exact: true }).click();
  await expect(page.getByText("Верно", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await expect(page.getByText("Правильно выполнено 1 из 1")).toBeVisible();
  await page.getByRole("button", { name: "Собрать новую подборку" }).click();
  await expect(
    page.getByRole("button", { name: "Начать тренировку" }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Главная", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Твоя статистика" }).locator("dd").first(),
  ).toHaveText("0");
});

test("exports, rejects invalid input, confirms reset and restores local data and preferences", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Словарь", exact: true }).click();
  await page.getByRole("textbox", { name: /Поиск/ }).fill("џеп");
  await expect(page.locator(".word-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Сохранить слово" }).click();
  await page.getByRole("link", { name: "Курсы", exact: true }).click();
  await page.getByRole("link", { name: /^Сербский с нуля/ }).click();
  await page.getByRole("link", { name: /Две письменности/ }).click();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByRole("link", { name: "Настройки", exact: true }).click();
  await page.getByLabel("Тема", { exact: true }).selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const bothScripts = page.getByRole("radio", { name: "Обе письменности" });
  await bothScripts.click();
  await expect(bothScripts).toBeChecked();
  await page.getByLabel("Язык интерфейса").selectOption("en");
  await expect(
    page.getByRole("heading", { name: "Settings", exact: true }),
  ).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const download = await downloading;
  const path = await download.path();
  if (!path) throw new Error("Missing backup download");
  const backup = backupSchema.parse(JSON.parse(await readFile(path, "utf8")));
  expect(backup.cards).toHaveLength(1);
  expect(backup.progress).toMatchObject([
    { lessonId: "lesson.script", lessonVersion: 1, step: 1 },
  ]);
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":2}'),
  });
  await expect(page.getByRole("alert")).toContainText("damaged");
  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("status")).toContainText("Progress reset");
  await page.locator("input[type=file]").setInputFiles(path);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("status")).toContainText("Backup restored");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Continue lesson" }),
  ).toHaveAttribute("href", "#/course/lesson.script");
  await page.getByRole("link", { name: "Vocabulary", exact: true }).click();
  await page.getByRole("button", { name: "My words" }).click();
  const saved = page.locator(".word-row");
  await expect(saved).toHaveCount(1);
  await expect(saved.getByText("džep", { exact: true })).toBeVisible();
  await expect(saved.getByText("џеп", { exact: true })).toBeVisible();
});

test("reopens the built app offline with cached WASM and no horizontal scroll on a narrow screen", async ({
  page,
  context,
  browserName,
}) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  const mobileNav = page.getByRole("navigation", {
    name: "Основная навигация",
  });
  expect((await mobileNav.boundingBox())?.y).toBeGreaterThan(700);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(375);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (navigator.serviceWorker.controller) return;
    await new Promise<void>((resolve) =>
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => resolve(),
        { once: true },
      ),
    );
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Zdravo!" })).toBeVisible();
  await page.getByRole("button", { name: "Пропустить", exact: true }).click();
  const mile = page.getByRole("region", { name: "Фраза от Миле" });
  await mile.getByRole("button", { name: "Показать перевод" }).click();
  await expect(mile.locator(".mile-translation")).toBeVisible();
  const milePose = mile.locator("img");
  await expect(milePose).toHaveAttribute("src", /mile-practice\.png$/);
  await expect
    .poll(() =>
      milePose.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.getByRole("link", { name: "Начать урок" }).click();
  const flag = page.getByRole("img", {
    name: "Красная, синяя и белая горизонтальные полосы с гербом у древка",
  });
  await flag.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      flag.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBe(330);
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page
    .getByRole("button", { name: "Южнославянские языки", exact: true })
    .click();
  await page.getByRole("button", { name: "Проверить", exact: true }).click();
  await expect(page.getByText("Верно", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Словарь", exact: true }).click();
  await page.getByRole("textbox", { name: /Поиск/ }).fill("čaj");
  const photo = page.getByRole("img", {
    name: "Прозрачный стакан с чёрным чаем",
  });
  await expect(photo).toBeVisible();
  await expect
    .poll(() =>
      photo.evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBe(384);
  expect(["chromium", "webkit"]).toContain(browserName);
});

test("uses semantic green and red feedback in dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/course/lesson.script");
  const next = page.getByRole("button", { name: "Продолжить", exact: true });
  await next.click();
  await next.click();
  const check = page.getByRole("button", { name: "Проверить", exact: true });
  await page.getByRole("button", { name: "kuća", exact: true }).click();
  await check.click();
  await expect(page.locator(".feedback")).toHaveCSS(
    "color",
    "rgb(255, 179, 181)",
  );
  await page.getByRole("button", { name: "Попробовать ещё раз" }).click();
  await page.getByRole("button", { name: "čaj", exact: true }).click();
  await check.click();
  await expect(page.locator(".feedback")).toHaveCSS(
    "color",
    "rgb(163, 235, 186)",
  );
});

test("starts with history, teaches the full alphabet and repeats a forgotten letter in the same round", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 780 });
  await page.goto("/");
  await page.getByRole("link", { name: "Начать урок" }).click();
  await expect(
    page.getByRole("heading", { name: "Краткая история сербского языка" }),
  ).toBeVisible();
  await expect(page.getByText(/Мирославово Евангелие, рукопись/)).toBeVisible();
  await page.getByText("Источники материалов", { exact: true }).click();
  await expect(
    page.getByRole("link", { name: /National Museum of Serbia/ }),
  ).toBeVisible();
  const next = page.getByRole("button", { name: "Продолжить", exact: true });
  const check = page.getByRole("button", { name: "Проверить", exact: true });
  await next.click();
  await expect(
    page.getByText(/В 1818 году вышло первое издание/),
  ).toBeVisible();
  await next.click();
  await page.getByRole("button", { name: "Южнославянские языки" }).click();
  await check.click();
  await expect(page.getByText("Верно", { exact: true })).toBeVisible();
  await next.click();
  await page.getByRole("button", { name: "Вук Караджич" }).click();
  await check.click();
  await next.click();
  await page.getByRole("link", { name: "Продолжить", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Сербский алфавит" }),
  ).toBeVisible();
  const pronunciation = page.getByRole("region", {
    name: "Как звучат сложные буквы",
  });
  await expect(pronunciation.locator("strong [lang='sr-Cyrl']")).toHaveText([
    "Џ",
    "Ђ",
    "Ч",
    "Ћ",
    "Љ",
    "Њ",
  ]);
  const clip = pronunciation.getByRole("link", { name: /ђак/i });
  const audioUrl = new URL((await clip.getAttribute("href"))!);
  expect(audioUrl.searchParams.get("sl")).toBe("sr");
  expect(audioUrl.searchParams.get("text")).toBe("ђак");
  await next.click();

  const chart = page.getByRole("list", { name: "Пары букв алфавита" });
  const rows = chart.getByRole("listitem");
  await expect(
    page.getByRole("heading", { name: "Все 30 букв" }),
  ).toBeInViewport();
  await expect(rows).toHaveCount(30);
  await expect(rows.first().locator("[lang=sr-Cyrl]")).toHaveText("А а");
  await expect(rows.last().locator("[lang=sr-Cyrl]")).toHaveText("Ш ш");
  await page.getByRole("button", { name: "Латиница", exact: true }).click();
  await expect(rows.last().locator("[lang=sr-Latn]")).toHaveText("Ž ž");
  await page.getByRole("link", { name: "Повторять буквы" }).click();

  const prompt = page.locator(".letter-prompt .letter-form");
  const answer = page.locator(".letter-answer .letter-form");
  const reveal = page.getByRole("button", {
    name: "Показать ответ",
    exact: true,
  });
  const recalled = page.getByRole("button", { name: "Вспомнил", exact: true });
  await expect(prompt).toHaveAttribute("lang", "sr-Cyrl");
  const first = await prompt.innerText();
  await reveal.click();
  await expect(answer).toHaveAttribute("lang", "sr-Latn");
  await page.getByRole("button", { name: "Повторить эту букву" }).click();
  await expect(page.getByText("Пройдено букв: 0 из 30")).toBeVisible();
  await expect(prompt).not.toHaveText(first);

  for (let letter = 0; letter < 29; letter++) {
    await reveal.click();
    await recalled.click();
  }
  await expect(prompt).toHaveText(first);
  await reveal.click();
  await recalled.click();
  await expect(
    page.getByRole("heading", { name: "Вы повторили все 30 букв" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Латиница → кириллица" }).click();
  await expect(prompt).toHaveAttribute("lang", "sr-Latn");
  await reveal.click();
  await expect(answer).toHaveAttribute("lang", "sr-Cyrl");
  await page.getByRole("link", { name: "К уроку об алфавите" }).click();
  await expect(chart).toBeVisible();
  await next.click();
  await page.getByRole("button", { name: "V", exact: true }).click();
  await check.click();
  await expect(page.getByText("Верно", { exact: true })).toBeVisible();
});
