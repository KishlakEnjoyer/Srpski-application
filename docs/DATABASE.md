# Local persistence

SQLite schema version 2 adds optional personal word data to saved cards and migrates version 1 in a single transaction. The desktop file is srpski.sqlite3 under the system app-data directory for app.srpski.learner. Dexie manages IndexedDB schema version 1 and separate stores for profile metadata, attempts, progress, saved cards and reviews. Its saved card records support the new optional data without a store upgrade.

Timestamps are UTC epoch milliseconds. A profile has a UUID. Learning records reference stable content IDs. Attempts record the exercise version, typed response, grade, duration, hint use, skills and time. Reviews save the rating while the separate card holds scheduling state. An in-progress lesson records the version, step and last feedback ID.

Adapters replace a bounded snapshot in a single transaction after a revision check. This keeps the first implementation consistent and supports rollback. Each update currently rewrites the bounded set of records, with a 5 MiB limit. Incremental commits and migration fixtures should precede larger histories.

Backup format version 2 is a portable JSON snapshot. A personal card carries its Serbian Latin and Cyrillic forms and the learner's translation with its language. Version 1 backups are read as version 2 with their existing cards intact. Both adapters validate imports before committing. An import replaces the profile and learning records. A reset creates a fresh profile and clears learning history while keeping interface preferences.
