CREATE TABLE profile (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    id TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL CHECK (created_at >= 0),
    revision INTEGER NOT NULL CHECK (revision >= 0),
    locale TEXT NOT NULL CHECK (locale IN ('ru', 'en')),
    theme TEXT NOT NULL CHECK (theme IN ('system', 'light', 'dark')),
    script TEXT NOT NULL CHECK (script IN ('latin', 'cyrillic', 'both')),
    lenient INTEGER NOT NULL CHECK (lenient IN (0, 1))
) STRICT;

CREATE TABLE attempts (
    id TEXT PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profile(singleton) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    exercise_version INTEGER NOT NULL CHECK (exercise_version > 0),
    answer TEXT NOT NULL CHECK (json_valid(answer)),
    kind TEXT NOT NULL,
    accepted INTEGER NOT NULL CHECK (accepted IN (0, 1)),
    duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
    hint_used INTEGER NOT NULL CHECK (hint_used IN (0, 1)),
    skills TEXT NOT NULL CHECK (json_valid(skills)),
    at INTEGER NOT NULL CHECK (at >= 0)
) STRICT;

CREATE TABLE progress (
    lesson_id TEXT PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profile(singleton) ON DELETE CASCADE,
    lesson_version INTEGER NOT NULL CHECK (lesson_version > 0),
    step INTEGER NOT NULL CHECK (step >= 0),
    completed INTEGER NOT NULL CHECK (completed IN (0, 1)),
    feedback_id TEXT REFERENCES attempts(id),
    updated_at INTEGER NOT NULL CHECK (updated_at >= 0)
) STRICT;

CREATE TABLE cards (
    word_id TEXT PRIMARY KEY,
    profile_id INTEGER NOT NULL REFERENCES profile(singleton) ON DELETE CASCADE,
    added_at INTEGER NOT NULL CHECK (added_at >= 0),
    due_at INTEGER,
    last_review_at INTEGER,
    interval_days INTEGER,
    repetitions INTEGER,
    lapses INTEGER,
    difficulty INTEGER
) STRICT;

CREATE TABLE reviews (
    id TEXT PRIMARY KEY,
    word_id TEXT NOT NULL REFERENCES cards(word_id) ON DELETE CASCADE,
    rating TEXT NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
    at INTEGER NOT NULL CHECK (at >= 0)
) STRICT;

CREATE INDEX attempts_lesson ON attempts(lesson_id, at);
CREATE INDEX cards_due ON cards(due_at);
CREATE INDEX reviews_word ON reviews(word_id, at);
