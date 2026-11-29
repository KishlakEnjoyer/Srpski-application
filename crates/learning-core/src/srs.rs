use serde::{Deserialize, Serialize};

const DAY: u64 = 86_400_000;
const MAX_TIME: u64 = 253_402_300_799_999;

#[derive(Clone, Copy, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Rating {
    Again,
    Hard,
    Good,
    Easy,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Schedule {
    pub due_at: u64,
    pub last_review_at: u64,
    pub interval_days: u32,
    pub repetitions: u32,
    pub lapses: u32,
    pub difficulty: u32,
}

pub fn schedule(previous: Option<&Schedule>, rating: Rating, now: u64) -> Schedule {
    let anchor = previous
        .map_or(now, |state| now.max(state.last_review_at))
        .min(MAX_TIME);
    let interval = previous.map_or(0, |state| state.interval_days).min(365);
    let difficulty = previous.map_or(3, |state| state.difficulty).clamp(1, 5);
    let (next_interval, delay, next_difficulty) = match rating {
        Rating::Again => (0, 10 * 60_000, (difficulty + 1).min(5)),
        Rating::Hard => {
            let days = (interval * 6 / 5).clamp(1, 365);
            (days, u64::from(days) * DAY, (difficulty + 1).min(5))
        }
        Rating::Good => {
            let days = (interval * 2).clamp(1, 365);
            (days, u64::from(days) * DAY, difficulty)
        }
        Rating::Easy => {
            let days = (interval * 3).clamp(4, 365);
            (days, u64::from(days) * DAY, (difficulty - 1).max(1))
        }
    };
    Schedule {
        due_at: (anchor + delay).min(MAX_TIME),
        last_review_at: anchor,
        interval_days: next_interval,
        repetitions: previous
            .map_or(0, |state| state.repetitions)
            .saturating_add(1),
        lapses: previous
            .map_or(0, |state| state.lapses)
            .saturating_add(u32::from(matches!(rating, Rating::Again) && interval > 0)),
        difficulty: next_difficulty,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn schedules_all_ratings_and_handles_clock_rollback() {
        let now = DAY;
        let good = schedule(None, Rating::Good, now);
        assert_eq!(good.due_at, now + DAY);
        assert_eq!(
            schedule(Some(&good), Rating::Good, now + DAY).interval_days,
            2
        );
        let again = schedule(Some(&good), Rating::Again, now - 1);
        assert_eq!(again.due_at, now + 600_000);
        assert_eq!(again.lapses, 1);
        assert_eq!(schedule(Some(&again), Rating::Again, now).lapses, 1);
        assert_eq!(schedule(None, Rating::Easy, now).due_at, now + 4 * DAY);
        assert_eq!(schedule(None, Rating::Hard, now).due_at, now + DAY);
    }
}
