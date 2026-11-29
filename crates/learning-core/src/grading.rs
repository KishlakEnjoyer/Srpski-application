use std::collections::BTreeSet;

use serde::{Deserialize, Serialize};
use unicode_normalization::UnicodeNormalization;

use crate::script::{cyrillic, latin, scripts};

#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum Answer {
    Text { value: String },
    Choices { values: Vec<String> },
    Ordered { values: Vec<String> },
    Pairs { values: Vec<[String; 2]> },
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Script {
    Either,
    Latin,
    Cyrillic,
    Translation,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum Question {
    SingleChoice {
        correct: String,
    },
    TrueFalse {
        correct: String,
    },
    MultipleChoice {
        correct: Vec<String>,
    },
    FillInBlank {
        accepted: Vec<String>,
        script: Script,
    },
    TypedTranslation {
        accepted: Vec<String>,
        script: Script,
    },
    ReverseTranslation {
        accepted: Vec<String>,
        script: Script,
    },
    Transliteration {
        accepted: Vec<String>,
        script: Script,
    },
    SentenceOrdering {
        correct: Vec<String>,
    },
    WordMatching {
        correct: Vec<[String; 2]>,
    },
    GuidedWriting,
}

#[derive(Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ResultKind {
    Correct,
    Incorrect,
    PartiallyCorrect,
    DiacriticError,
    WrongWordOrder,
    UnsupportedAnswer,
    NeedsReview,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Grade {
    pub kind: ResultKind,
    pub accepted: bool,
}

fn normalized(text: &str) -> String {
    text.nfc()
        .collect::<String>()
        .trim()
        .trim_end_matches(['.', '!', '?', '…'])
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
        .nfc()
        .collect()
}

// A supplied, different diacritic is substantive. Only plain letters may stand
// in for omitted marks. Latin "dj" is also recognized as an approximation of đ.
fn missing_marks(entered: &str, expected: &str) -> bool {
    let mut actual = entered.chars().peekable();
    let mut missing = false;
    for wanted in expected.chars() {
        let Some(typed) = actual.next() else {
            return false;
        };
        if typed == wanted {
            continue;
        }
        match (typed, wanted) {
            ('c', 'č' | 'ć') | ('s', 'š') | ('z', 'ž') | ('d', 'đ') => {
                if wanted == 'đ' && actual.peek() == Some(&'j') {
                    actual.next();
                }
                missing = true;
            }
            _ => return false,
        }
    }
    missing && actual.next().is_none()
}

fn compare_text(entered: &str, accepted: &[String], script: &Script, open: bool) -> ResultKind {
    use ResultKind::*;
    let entered = normalized(entered);
    if entered.is_empty() {
        return UnsupportedAnswer;
    }
    if matches!(script, Script::Translation) {
        return if accepted.iter().any(|form| normalized(form) == entered) {
            Correct
        } else {
            NeedsReview
        };
    }

    let (lat, cyr, foreign) = scripts(&entered);
    if (lat && cyr)
        || (matches!(script, Script::Latin) && cyr)
        || (matches!(script, Script::Cyrillic) && lat)
    {
        return UnsupportedAnswer;
    }
    let forms: Vec<String> = accepted.iter().map(|form| normalized(form)).collect();
    if forms.iter().any(|form| form == &entered)
        || (matches!(script, Script::Either)
            && !foreign
            && forms
                .iter()
                .any(|form| cyrillic(form) == cyrillic(&entered)))
    {
        return Correct;
    }
    if lat
        && forms
            .iter()
            .any(|form| missing_marks(&entered, &latin(form)))
    {
        return DiacriticError;
    }
    if open { NeedsReview } else { Incorrect }
}

fn compare_sets<T: Ord>(given: &[T], correct: &[T]) -> ResultKind {
    let found: BTreeSet<_> = given.iter().collect();
    let expected: BTreeSet<_> = correct.iter().collect();
    if given.len() != found.len() {
        ResultKind::UnsupportedAnswer
    } else if found == expected {
        ResultKind::Correct
    } else if !found.is_disjoint(&expected) {
        ResultKind::PartiallyCorrect
    } else {
        ResultKind::Incorrect
    }
}

pub fn grade(question: &Question, answer: &Answer, lenient: bool) -> Grade {
    use Answer::*;
    use Question::*;
    use ResultKind::*;
    let kind = match (question, answer) {
        (SingleChoice { correct } | TrueFalse { correct }, Choices { values })
            if values.len() == 1 =>
        {
            compare_sets(values, std::slice::from_ref(correct))
        }
        (MultipleChoice { correct }, Choices { values }) => compare_sets(values, correct),
        (WordMatching { correct }, Pairs { values }) => {
            if values
                .iter()
                .map(|pair| &pair[0])
                .collect::<BTreeSet<_>>()
                .len()
                != values.len()
                || values
                    .iter()
                    .map(|pair| &pair[1])
                    .collect::<BTreeSet<_>>()
                    .len()
                    != values.len()
            {
                UnsupportedAnswer
            } else {
                compare_sets(values, correct)
            }
        }
        (SentenceOrdering { correct }, Ordered { values }) => {
            if values == correct {
                Correct
            } else if compare_sets(values, correct) == Correct {
                WrongWordOrder
            } else {
                Incorrect
            }
        }
        (
            TypedTranslation { accepted, script } | ReverseTranslation { accepted, script },
            Text { value },
        ) => compare_text(value, accepted, script, true),
        (
            FillInBlank { accepted, script } | Transliteration { accepted, script },
            Text { value },
        ) => compare_text(value, accepted, script, false),
        (GuidedWriting, Text { value }) if !value.trim().is_empty() => NeedsReview,
        _ => UnsupportedAnswer,
    };
    let accepted = kind == Correct || (kind == DiacriticError && lenient);
    Grade { kind, accepted }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn text(value: &str) -> Answer {
        Answer::Text {
            value: value.into(),
        }
    }

    #[test]
    fn normalizes_serbian_without_erasing_written_diacritics() {
        let q = Question::FillInBlank {
            accepted: vec!["Učim srpski jezik.".into()],
            script: Script::Either,
        };
        assert_eq!(
            grade(&q, &text(" UC\u{30c}IM  srpski jezik! "), false).kind,
            ResultKind::Correct
        );
        assert!(grade(&q, &text("Учим српски језик"), false).accepted);
        assert!(!grade(&q, &text("Ucim srpski jezik"), false).accepted);
        assert_eq!(
            grade(&q, &text("Ucim srpski jezik"), false).kind,
            ResultKind::DiacriticError
        );
        assert!(grade(&q, &text("Ucim srpski jezik"), true).accepted);
        assert_eq!(
            grade(&q, &text("Ućim srpski jezik"), true).kind,
            ResultKind::Incorrect
        );
        assert_eq!(
            grade(&q, &text("Učim српски jezik"), true).kind,
            ResultKind::UnsupportedAnswer
        );
    }

    #[test]
    fn honors_target_script_and_does_not_guess_open_translations() {
        let transliteration = Question::Transliteration {
            accepted: vec!["Љиља".into()],
            script: Script::Cyrillic,
        };
        assert_eq!(
            grade(&transliteration, &text("Ljilja"), true).kind,
            ResultKind::UnsupportedAnswer
        );
        assert!(grade(&transliteration, &text("ЉИЉА"), false).accepted);
        let open = Question::ReverseTranslation {
            accepted: vec!["Thank you.".into()],
            script: Script::Translation,
        };
        assert_eq!(
            grade(&open, &text("Thanks"), false).kind,
            ResultKind::NeedsReview
        );
    }

    #[test]
    fn detects_order_and_incomplete_selections() {
        let ordering = Question::SentenceOrdering {
            correct: vec!["a".into(), "b".into()],
        };
        assert_eq!(
            grade(
                &ordering,
                &Answer::Ordered {
                    values: vec!["b".into(), "a".into()]
                },
                false
            )
            .kind,
            ResultKind::WrongWordOrder
        );
        let multi = Question::MultipleChoice {
            correct: vec!["a".into(), "b".into()],
        };
        assert_eq!(
            grade(
                &multi,
                &Answer::Choices {
                    values: vec!["a".into()]
                },
                false
            )
            .kind,
            ResultKind::PartiallyCorrect
        );
    }

    #[test]
    fn guided_writing_preserves_open_answers_without_guessing_a_grade() {
        let question = Question::GuidedWriting;
        for value in ["Zovem se Lea.", "Зовем се Никола."] {
            let result = grade(&question, &text(value), false);
            assert_eq!(result.kind, ResultKind::NeedsReview);
            assert!(!result.accepted);
        }
        assert_eq!(
            grade(&question, &text(" "), false).kind,
            ResultKind::UnsupportedAnswer
        );
    }
}
