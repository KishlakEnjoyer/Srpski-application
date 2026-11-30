# Srpski implementation checklist

[PROJECT_SPEC.md](PROJECT_SPEC.md) is the requirements baseline. The follow-up design requests replace the desktop sidebar with a masthead and set the theme direction to blue-to-violet gradients. A checked item has working code and the relevant local verification. Platform-specific verification is tracked independently in [platform support](docs/PLATFORM_SUPPORT.md).

## Phase 0 — Discovery

- [x] Inspect the starting workspace and check Node, pnpm, Rust, Cargo and the macOS SDK.
- [x] Stage Rust stable, WebAssembly tooling and browsers. Record the verified versions and environment limits.

## Phase 1 — Architecture

- [x] Define the portable Rust engine, React learner, storage contracts and content package boundaries.
- [x] Define SQLite and IndexedDB schemas, versioned JSON backup and atomic writes.
- [x] Document architecture, licensing boundaries, educational sources, security and validation.

## Phase 2 — Foundation

- [x] Create the pnpm and Cargo workspaces and build React/Vite and Tauri 2 from the same learner source.
- [x] Set up strict TypeScript, routing, translations, theme tokens and shared UI components.
- [x] Move desktop navigation to the masthead and keep labeled bottom navigation in narrow layouts.
- [x] Verify the blue-to-violet day and night palettes, the wordmark, and the two-script home-page specimen at desktop and phone widths.
- [x] Apply the supplied Srpski mark to the masthead, browser tab and desktop icon sources. Verify the packaged macOS resource and Windows ICO sizes.
- [x] Add reproducible checks for types, formatting, ESLint, Rust, content, packaging and browser tests.
- [x] Build the web assets and a local Apple Silicon app bundle.
- [ ] Verify the GitHub Actions workflow on a connected repository.

## Phase 3 — Vertical slice

- [x] Start without registration and create a local UUID profile on web.
- [x] Use the dashboard to start a lesson, read theory and practice using Rust compiled to WASM in browsers.
- [x] Save answers and explanations, resume across reloads, save vocabulary and grade spaced reviews in Chromium and WebKit.
- [x] Verify six A0 lessons, 34 vocabulary entries and 31 exercises in the demo package.
- [x] Exercise single and multiple selection, true/false, fill-in, forward and reverse translation, ordering, matching and transliteration.
- [x] Verify backup download, invalid input, confirmation, reset, restoration and offline reopening in Chromium and WebKit.
- [x] Launch the packaged macOS app and initialize SQLite.
- [x] Verify native Tauri command dispatch, Rust grading, scheduled reviews and SQLite restoration in an automated integration test.
- [ ] Complete and replay the desktop learning, review and backup workflow in the packaged app.

## Phase 4 — P0 completion and hardening

- [x] Deliver local SQLite and IndexedDB adapters under a shared repository, with data independent of authored content.
- [x] Deliver RU/EN, system/light/dark themes, Latin/Cyrillic/Both, special-character input and lookup in both scripts.
- [x] Preserve a typed explanation for a saved answer, with an immediate link to its reference.
- [x] Validate corrupt backups, incompatible package schema, storage failures and a competing writer.
- [x] Begin the beginner course with a sourced history lesson, the complete 30-letter chart, Rust-graded letter exercises and a repeatable two-direction letter drill.
- [x] Preserve existing lesson IDs, lesson versions and saved steps when adding the introductory module.
- [x] Bundle the Serbian state flag and illustrated vocabulary for offline use. Add local image import for vocabulary authors.
- [x] Show correct and incorrect results with accessible green and red feedback in both themes.
- [x] Introduce Mile in an optional four-step first-run guide with Russian and English dialogue, three poses, profile-local resumption and replay from Settings.
- [x] Present Mile with a larger transparent portrait and quoted dialogue directly in the responsive page layout.
- [x] Move Settings to a labeled gear in the masthead. Save personal Serbian words with learner-entered translations, search in either script and include the words in spaced review and backups.
- [x] Verify dictionary and practice control spacing at phone and desktop widths, including word labels, save buttons and review ratings.
- [x] Keep Mile on Home after the tour with ten random Serbian phrases, script-aware text and an optional Russian or English translation. Verify phrase changes and offline use in Chromium and WebKit.
- [ ] Expand database migration fixtures and move routine writes to incremental transactions before scaling learner histories.
- [ ] Harden browser quota and eviction recovery and the visible failure/retry flow.
- [ ] Verify Windows, Linux and Intel macOS builds and critical workflows. Establish release signing and notarization.
- [x] Complete the eight-topic A0 starter sequence and cover all ten starter A1 topics in five lessons.
- [x] Add A2–B2 lessons and reading passages. Starter v8 contains 25 lessons, 72 vocabulary entries and 126 exercises across all five levels.
- [x] Expand Mile to 34 bilingual, two-script home phrases for everyday use, recall and encouragement.
- [x] Add an eight-course catalog with the original 25-lesson course and seven A1–A2 topic courses. Preserve existing lesson links, progress and next-lesson order within each course.
- [x] Put completed lesson and saved and due word counts on Home. Show all courses in a responsive carousel with touch, arrow controls and keyboard navigation.
- [x] Provide open writing tasks in About Me with local draft saving, revision, self-review criteria and reuse of earlier drafts in the final profile.
- [x] Verify the catalog and the expanded wordmark and home greeting letter spacing at desktop and narrow phone widths.
- [x] Audit the general course against the University of Novi Sad syllabus and CEFR descriptors. Expand it to 44 lessons, including 12 at B2 with comparable source texts, advanced forms and guided writing.
- [x] Offer a voluntary two-question check after every general-course lesson and a 20-question final covering A0–B2. Record answers independently of lesson progression and show explanations and scores after submission.
- [x] Teach the pronunciation of Ђ/Đ, Џ/Dž, Ћ/Ć, Ч/Č, Љ/Lj and Њ/Nj with paired examples and Serbian audio links. Keep the guide available after the alphabet lesson is completed.
- [x] Revise 60 lesson-check questions across all 44 general-course lessons. Verify both directions of full-sentence transcription, answer review and progress from the previous alphabet lesson version.
- [x] Make continuing the course the primary action on the results screen. Add tagged examples to each script choice in Settings and verify both flows at phone width.
- [x] Introduce the beta in the README with desktop and mobile screenshots, a Russian learner guide, and local build instructions.
- [x] Produce and inspect the Windows x64 NSIS installer. Add GitHub Actions for Windows packaging, first launch checks, a draft prerelease, and manual Pages deployment.
- [x] Package the Apple Silicon beta as a release ZIP and verify the app bundle after extraction.
- [x] Pass the unsigned Windows installer and first-launch smoke test on a GitHub-hosted Windows runner for `v0.1.0`.
- [x] Add a local Windows release build with Authenticode and timestamp verification, and regenerate the installer checksum after signing.
- [ ] Verify a publicly trusted signature on the installer, installed app, and uninstaller on a clean Windows machine, and publish the signed build.
- [ ] Obtain human linguistic review before publishing the starter course. Confirm code and content licensing for distribution.

## Phase 4 — P1

- [ ] TipTap notes, anchored highlights, lesson favorites and copied excerpts that survive content updates.
- [x] Offer practice sets by level and topic with random, studied and recent-mistake modes, a question limit and optional hints. Grade and persist practice attempts independently of lesson completion.
- [x] Start course-scoped practice from actual lesson progress, including submitted questions in in-progress lessons.
- [x] Offer three authored dialogues with Mile in Practice. Provide optional translation and Serbian playback through Google Translate, grade replies and unlock a saved recall exercise for the last phrase.
- [x] Keep a single active Mile line after grading and retries, replace it on the next turn and clear it when the dialogue finishes.
- [ ] Add a dedicated error-history view, more fine-grained rule and skill filters, and deterministic review scheduling.
- [ ] Standalone, searchable grammar reference and an extended taxonomy.
- [ ] Progress analytics, activity time, topic accuracy, assessment history and optional declarative achievements.
- [ ] SRS history UI, collection filters, new-card limits, difficult and forgotten words, separate direction progress and a scheduler evaluation for FSRS.
- [x] Open course vocabulary directly in Google Translate with Serbian as the source language. Verify the handoff on the web and from the packaged macOS app.
- [ ] Roll out in-app Google Cloud Serbian pronunciation with speed controls and offline caching. The player and import command are implemented. Synthesizing and checking the clips requires an authenticated Google Cloud project.
- [ ] Axum/PostgreSQL/SQLx content API with OpenAPI, paginated endpoints, tracing and health checks. Add Docker development services.
- [ ] Authenticated Content Studio with TipTap, CRUD, block ordering, preview, search, filters, import/export, editorial status and publication history.
- [ ] Validate rich content, enforce admin session and upload controls and test publication failures.
- [ ] Deliver signed, checksummed content updates with atomic activation and stable links across versions.
- [ ] Track editorial source rights, attribution, review evidence, content versions and language standards.

## P2 — Extended course and platforms

- [ ] Verify Android and iOS builds, safe areas, keyboard, touch and local persistence.
- [ ] Review licensing and quality for srLex and other corpora. Implement a dataset importer and separate compact lexical packages.
- [ ] Add lexical forms, morphology, examples, collections and expanded study modes.
- [ ] Add editing, declension, conjugation, dictation, reading comprehension, dialogue completion and remaining exercise formats.
- [ ] Activate and review the 14 authored listening exercises and upload the six Mile lines for in-app playback with Google Cloud Serbian audio.
- [ ] Extend the reviewed A1–A2 curriculum, authenticated package delivery and entry assessment.

## P3 — Advanced learning

- [ ] Author and review B1–B2 courses, mock exams and valid skill assessments aligned with CEFR descriptors.
- [ ] Add optional accounts and sync with consent, portability and conflict handling.
- [ ] Add conversation scenarios and grammar tutoring grounded in the verified knowledge base.
- [ ] Evaluate ML personalization, writing practice, speech-to-text and evidence-based pronunciation feedback.

Update this checklist after each verified milestone. Record the commands run, platform and outstanding issues in the milestone report.
