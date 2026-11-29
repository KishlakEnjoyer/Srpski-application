use std::{path::Path, time::Duration};

use rusqlite::{Connection, TransactionBehavior, params};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use uuid::Uuid;

const MAX_PAYLOAD: usize = 5 * 1024 * 1024;
const MAX_TIME: u64 = 253_402_300_799_999;

#[derive(Debug, thiserror::Error)]
pub enum StorageError {
    #[error("database operation failed")]
    Sql(#[from] rusqlite::Error),
    #[error("unsupported database version")]
    Version,
    #[error("invalid local data")]
    Invalid,
    #[error("concurrent update")]
    Conflict,
}

impl StorageError {
    pub fn code(&self) -> &'static str {
        match self {
            Self::Conflict => "conflict",
            Self::Invalid => "invalid_data",
            Self::Version => "unsupported_storage",
            Self::Sql(_) => "storage",
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Profile {
    id: String,
    created_at: u64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Settings {
    locale: String,
    theme: String,
    script: String,
    lenient: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Progress {
    lesson_id: String,
    lesson_version: u32,
    step: u32,
    completed: bool,
    feedback_id: Option<String>,
    updated_at: u64,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Attempt {
    id: String,
    lesson_id: String,
    exercise_id: String,
    exercise_version: u32,
    answer: learning_core::Answer,
    grade: learning_core::Grade,
    duration_ms: u64,
    hint_used: bool,
    skills: Vec<String>,
    at: u64,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Card {
    word_id: String,
    added_at: u64,
    schedule: Option<learning_core::Schedule>,
    #[serde(default)]
    custom_word: Option<PersonalWord>,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct PersonalWord {
    form: SerbianForm,
    translation: PersonalTranslation,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct SerbianForm {
    latin: String,
    cyrillic: String,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct PersonalTranslation {
    locale: String,
    text: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Review {
    id: String,
    word_id: String,
    rating: learning_core::Rating,
    at: u64,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Backup {
    version: u32,
    profile: Profile,
    settings: Settings,
    attempts: Vec<Attempt>,
    progress: Vec<Progress>,
    cards: Vec<Card>,
    reviews: Vec<Review>,
}

fn invalid<T>(value: serde_json::Result<T>) -> Result<T, StorageError> {
    value.map_err(|_| StorageError::Invalid)
}

fn valid_id(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 100
        && value
            .bytes()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || b"._-".contains(&c))
}

fn valid_uuid(value: &str) -> bool {
    Uuid::parse_str(value).is_ok_and(|uuid| !uuid.is_nil() && uuid.to_string() == value)
}

fn valid_word_text(value: &str) -> bool {
    !value.is_empty() && value == value.trim() && value.encode_utf16().count() <= 240
}

fn validate(backup: &Backup) -> bool {
    matches!(backup.version, 1 | 2)
        && valid_uuid(&backup.profile.id)
        && backup.profile.created_at <= MAX_TIME
        && matches!(backup.settings.locale.as_str(), "en" | "ru")
        && matches!(backup.settings.theme.as_str(), "light" | "dark" | "system")
        && matches!(
            backup.settings.script.as_str(),
            "latin" | "cyrillic" | "both"
        )
        && backup.progress.iter().all(|p| {
            valid_id(&p.lesson_id)
                && p.lesson_version > 0
                && p.step <= 10_000
                && p.updated_at <= MAX_TIME
                && p.feedback_id.as_ref().is_none_or(|id| {
                    !p.completed
                        && backup
                            .attempts
                            .iter()
                            .any(|a| a.id == *id && a.lesson_id == p.lesson_id)
                })
        })
        && backup.attempts.iter().all(|a| {
            valid_uuid(&a.id)
                && valid_id(&a.lesson_id)
                && valid_id(&a.exercise_id)
                && a.exercise_version > 0
                && a.at <= MAX_TIME
                && a.duration_ms <= 86_400_000
                && a.skills.len() <= 20
                && a.skills.iter().all(|s| valid_id(s))
                && match &a.answer {
                    learning_core::Answer::Text { value } => value.chars().count() <= 1_000,
                    learning_core::Answer::Choices { values }
                    | learning_core::Answer::Ordered { values } => {
                        values.len() <= 40 && values.iter().all(|id| valid_id(id))
                    }
                    learning_core::Answer::Pairs { values } => {
                        values.len() <= 40 && values.iter().flatten().all(|id| valid_id(id))
                    }
                }
        })
        && backup.cards.iter().all(|c| {
            valid_id(&c.word_id)
                && c.added_at <= MAX_TIME
                && c.custom_word.as_ref().is_none_or(|word| {
                    backup.version == 2
                        && c.word_id.strip_prefix("personal.").is_some_and(valid_uuid)
                        && valid_word_text(&word.form.latin)
                        && valid_word_text(&word.form.cyrillic)
                        && valid_word_text(&word.translation.text)
                        && matches!(word.translation.locale.as_str(), "ru" | "en")
                })
                && c.schedule.as_ref().is_none_or(|s| {
                    s.last_review_at >= c.added_at
                        && s.due_at >= s.last_review_at
                        && s.due_at <= MAX_TIME
                        && s.interval_days <= 365
                        && s.repetitions > 0
                        && s.lapses <= s.repetitions
                        && (1..=5).contains(&s.difficulty)
                })
        })
        && backup
            .reviews
            .iter()
            .all(|r| valid_uuid(&r.id) && valid_id(&r.word_id) && r.at <= MAX_TIME)
}

pub struct Store(Connection);

impl Store {
    pub fn open(path: impl AsRef<Path>) -> Result<Self, StorageError> {
        let mut conn = Connection::open(path)?;
        conn.busy_timeout(Duration::from_secs(4))?;
        conn.pragma_update(None, "foreign_keys", true)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let version: u32 = tx.pragma_query_value(None, "user_version", |row| row.get(0))?;
        if version > 2 {
            return Err(StorageError::Version);
        }
        if version == 0 {
            tx.execute_batch(include_str!("../migrations/001_initial.sql"))?;
        }
        if version < 2 {
            tx.execute_batch(include_str!("../migrations/002_personal_words.sql"))?;
            tx.pragma_update(None, "user_version", 2)?;
        }
        tx.commit()?;
        Ok(Self(conn))
    }

    pub fn snapshot(&mut self, now: u64) -> Result<Value, StorageError> {
        if now > MAX_TIME {
            return Err(StorageError::Invalid);
        }
        self.0.execute(
            "INSERT OR IGNORE INTO profile VALUES(1, ?1, ?2, 0, 'ru', 'system', 'latin', 0)",
            params![Uuid::new_v4().to_string(), now as i64],
        )?;
        let json: String = self
            .0
            .query_row(include_str!("read.sql"), [], |row| row.get(0))?;
        invalid(serde_json::from_str(&json))
    }

    pub fn commit(&mut self, expected: u32, payload: &str) -> Result<(), StorageError> {
        if payload.len() > MAX_PAYLOAD {
            return Err(StorageError::Invalid);
        }
        let backup: Backup = invalid(serde_json::from_str(payload))?;
        if !validate(&backup) {
            return Err(StorageError::Invalid);
        }
        let tx = self
            .0
            .transaction_with_behavior(TransactionBehavior::Immediate)?;
        let revision: u32 = tx.query_row("SELECT revision FROM profile", [], |row| row.get(0))?;
        if revision != expected {
            return Err(StorageError::Conflict);
        }
        tx.execute("DELETE FROM progress", [])?;
        tx.execute("DELETE FROM profile", [])?;
        tx.execute(
            "INSERT INTO profile VALUES(1, ?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                backup.profile.id,
                backup.profile.created_at as i64,
                expected.checked_add(1).ok_or(StorageError::Invalid)?,
                backup.settings.locale,
                backup.settings.theme,
                backup.settings.script,
                backup.settings.lenient
            ],
        )?;
        {
            let mut query =
                tx.prepare("INSERT INTO attempts VALUES(?1,1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)")?;
            for a in backup.attempts {
                let kind = invalid(serde_json::to_value(a.grade.kind))?;
                query.execute(params![
                    a.id,
                    a.lesson_id,
                    a.exercise_id,
                    a.exercise_version,
                    invalid(serde_json::to_string(&a.answer))?,
                    kind.as_str(),
                    a.grade.accepted,
                    a.duration_ms as i64,
                    a.hint_used,
                    invalid(serde_json::to_string(&a.skills))?,
                    a.at as i64
                ])?;
            }
        }
        {
            let mut query = tx.prepare("INSERT INTO progress VALUES(?1,1,?2,?3,?4,?5,?6)")?;
            for p in backup.progress {
                query.execute(params![
                    p.lesson_id,
                    p.lesson_version,
                    p.step,
                    p.completed,
                    p.feedback_id,
                    p.updated_at as i64
                ])?;
            }
        }
        {
            let mut query = tx.prepare("INSERT INTO cards VALUES(?1,1,?2,?3,?4,?5,?6,?7,?8,?9)")?;
            for card in backup.cards {
                let s = card.schedule.as_ref();
                query.execute(params![
                    card.word_id,
                    card.added_at as i64,
                    s.map(|x| x.due_at as i64),
                    s.map(|x| x.last_review_at as i64),
                    s.map(|x| x.interval_days),
                    s.map(|x| x.repetitions),
                    s.map(|x| x.lapses),
                    s.map(|x| x.difficulty),
                    card.custom_word
                        .as_ref()
                        .map(serde_json::to_string)
                        .transpose()
                        .map_err(|_| StorageError::Invalid)?
                ])?;
            }
        }
        {
            let mut query = tx.prepare("INSERT INTO reviews VALUES(?1,?2,?3,?4)")?;
            for r in backup.reviews {
                let rating = invalid(serde_json::to_value(r.rating))?;
                query.execute(params![r.id, r.word_id, rating.as_str(), r.at as i64])?;
            }
        }
        tx.commit()?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn migrates_v1_cards_and_preserves_personal_words_in_v2() {
        let path = std::env::temp_dir().join(format!("srpski-{}.sqlite3", Uuid::new_v4()));
        let old = Connection::open(&path).unwrap();
        old.execute_batch(include_str!("../migrations/001_initial.sql"))
            .unwrap();
        old.pragma_update(None, "user_version", 1).unwrap();
        old.execute(
            "INSERT INTO profile VALUES(1,?1,1,0,'ru','system','latin',0)",
            [Uuid::new_v4().to_string()],
        )
        .unwrap();
        old.execute(
            "INSERT INTO cards(word_id,profile_id,added_at) VALUES('word.one',1,2)",
            [],
        )
        .unwrap();
        drop(old);

        let mut store = Store::open(&path).unwrap();
        let mut data = store.snapshot(3).unwrap()["data"].clone();
        assert_eq!(data["version"], 2);
        assert_eq!(data["cards"][0]["wordId"], "word.one");
        let custom = json!({
            "wordId": format!("personal.{}", Uuid::new_v4()),
            "addedAt": 3, "schedule": null,
            "customWord": { "form": { "latin": "majica", "cyrillic": "мајица" },
                            "translation": { "locale": "ru", "text": "футболка" } }
        });
        data["cards"].as_array_mut().unwrap().push(custom.clone());
        store.commit(0, &data.to_string()).unwrap();
        drop(store);
        let mut reopened = Store::open(&path).unwrap();
        let cards = reopened.snapshot(5).unwrap()["data"]["cards"].clone();
        assert!(cards.as_array().unwrap().contains(&custom));
        data["version"] = json!(1);
        assert!(matches!(
            reopened.commit(1, &data.to_string()),
            Err(StorageError::Invalid)
        ));
        drop(reopened);
        std::fs::remove_file(path).unwrap();
    }
    #[test]
    fn migration_persistence_conflict_and_atomic_rollback() {
        let path = std::env::temp_dir().join(format!("srpski-{}.sqlite3", Uuid::new_v4()));
        let mut store = Store::open(&path).unwrap();
        let original = store.snapshot(1).unwrap();
        let mut backup = original["data"].clone();
        backup["settings"]["locale"] = json!("en");
        backup["cards"] = json!([{"wordId":"word.one","addedAt":5,"schedule": {
            "dueAt":20,"lastReviewAt":10,"intervalDays":1,"repetitions":1,"lapses":0,"difficulty":3
        }}]);
        backup["reviews"] =
            json!([{"id":Uuid::new_v4().to_string(),"wordId":"word.one","rating":"good","at":10}]);
        backup["attempts"] = json!([{
            "id":Uuid::new_v4().to_string(), "lessonId":"lesson.one", "exerciseId":"exercise.one",
            "exerciseVersion":1, "answer":{"type":"text","value":"Да"},
            "grade":{"kind":"correct","accepted":true}, "durationMs":0,"hintUsed":false,"skills":["greetings"],"at":3
        }]);
        backup["progress"] = json!([{"lessonId":"lesson.one","lessonVersion":1,"step":1,"completed":false,
            "updatedAt":3,"feedbackId":backup["attempts"][0]["id"]}]);
        store.commit(0, &backup.to_string()).unwrap();
        drop(store);
        let mut store = Store::open(&path).unwrap();
        assert_eq!(
            store.snapshot(20).unwrap(),
            json!({"revision":1,"data":backup})
        );
        assert!(matches!(
            store.commit(0, &backup.to_string()),
            Err(StorageError::Conflict)
        ));
        let mut bad = backup.clone();
        bad["reviews"][0]["wordId"] = json!("word.unknown");
        assert!(store.commit(1, &bad.to_string()).is_err());
        assert_eq!(store.snapshot(20).unwrap()["data"], backup);
        assert!(store.commit(1, "{\"version\":2}").is_err());
        store.0.pragma_update(None, "user_version", 3).unwrap();
        drop(store);
        assert!(matches!(Store::open(&path), Err(StorageError::Version)));
        std::fs::remove_file(path).unwrap();
    }
}
