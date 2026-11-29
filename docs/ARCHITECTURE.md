# Architecture

The learning engine is a platform-independent Rust crate with serde data types and no UI, storage or filesystem dependency. The Wry webview calls its commands through Tauri IPC. Vite uses the wasm-bindgen adapter when building for independent browsers. The content validator and the learner share the same TypeScript runtime contract. The internal contract tests and browser tests exercise the Rust boundary.

The learner's Zustand store coordinates UI actions with a repository and engine. It changes the visible snapshot after a successful commit. Progress and a submission's feedback pointer are written in the same transaction. The learner persists both exposure and review separately. A workspace revision detects competing writes from another tab or app process.

The first slice uses bundled content and a static offline shell. Future content delivery can introduce a signed package loader behind the same authored schema. An Axum modular monolith and Content Studio are planned for publishing and review. Learner accounts and cloud progress do not form part of the publishing API.
