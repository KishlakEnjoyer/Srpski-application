# ADR 0001 — Local learning

Accepted for the first vertical slice.

A static, bundled curriculum is independent from the learner's data. Stable IDs and content versions connect them. The React learner uses a repository for local records and an engine interface for grading, transliteration and scheduling. Native builds use typed Tauri commands and SQLite. Web builds use Dexie and the same Rust engine through wasm-bindgen. No learning flow needs an account or server.

Persist each submission and its feedback pointer together, and each review and its updated card together. Use optimistic revisions across tabs or windows. Imports replace the profile and all records in one transaction. The database schema, backup format and content schema are versioned separately.
