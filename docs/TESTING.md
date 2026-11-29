# Testing

Use the commands in the README. Rust covers transliteration, answer comparison, scheduling, SQLite migration, record restoration, constraint failures, conflicts and Tauri command dispatch through a mock window runtime. Vitest covers the curriculum and IndexedDB transaction behavior, including a write failure. Playwright covers beginner course order, both orders of the 30-letter chart, a full recall round in which a difficult letter returns, both drill directions, lesson completion, feedback across restart, retyping with the Serbian keyboard, word review, locale/theme settings, corrupt backups, reset, import and a built web visit offline.

Browser tests use isolated profiles and a local preview server. Native verification should use the packaged app, a local profile and a relaunch. Record actual browser, architecture and OS results in [platform verification](PLATFORM_SUPPORT.md).

The browser suite also checks personal vocabulary at phone width and repeats an incorrect B2 exercise after reload without marking its lesson complete. Storage tests cover version 1 backups, IndexedDB reopening and the SQLite migration to version 2. WASM checks every authored exercise's accepted solution.
