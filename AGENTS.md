# Working on Srpski

[PROJECT_SPEC.md](PROJECT_SPEC.md) is the canonical product specification. Apply later explicit user changes where relevant and record their scope. Track remaining and verified work in the root [ROADMAP.md](ROADMAP.md). Keep working code between milestones and check the behavior before marking a requirement complete.

Use English for source code and technical documentation. User-facing learner strings require Russian and English. Include an authored Latin and Cyrillic form for Serbian terms. Mark script-specific text with a Serbian language tag.

Keep assessment, transliteration and scheduling in learning-core. Route local persistence through LearningRepository. The web and native adapters share the backup format. Use the current app-data directory on native and IndexedDB on web.

Preserve existing content IDs. Bump an entity version when changing its teaching contract. Add explicit migrations when storage changes and update the backup and content contracts independently. Check old data and atomic failure as well as the normal path.

For a new exercise kind, add an authored Zod schema, render it in the exercise component, model it in the Rust enum and add content and grading tests. Keep correct answers and feedback in curriculum data. Return needs_review for an unrecognized open translation. Keep this distinct from an accepted response.

Use real educational sources and record the scope of each reference. Write original examples and exercises. Automated checks cannot assign human_reviewed or published. Use the content validator for every content change.

Run pnpm content:check, pnpm check:types, pnpm lint, pnpm test and pnpm build for learner changes. For domain or native work run cargo fmt, cargo clippy and cargo test. Use the Playwright suite with the production web build for product workflow changes. Test native packaging and behavior on the platform before reporting support.

After each stage, run the relevant tests and builds, resolve failures, and update ROADMAP.md and platform verification. Record exact limitations and keep unimplemented requirements open. Keep the next implementation increment focused on the highest available priority.
