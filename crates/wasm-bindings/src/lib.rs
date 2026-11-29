use learning_core::{Answer, Question, Rating, Schedule};
use serde::Deserialize;
use wasm_bindgen::prelude::*;

#[derive(Deserialize)]
struct GradeInput {
    question: Question,
    answer: Answer,
    lenient: bool,
}

#[derive(Deserialize)]
struct ScheduleInput {
    previous: Option<Schedule>,
    rating: Rating,
    now: u64,
}

#[wasm_bindgen]
pub fn evaluate(input: &str) -> Result<String, JsError> {
    let input: GradeInput = serde_json::from_str(input)?;
    Ok(serde_json::to_string(&learning_core::grade(
        &input.question,
        &input.answer,
        input.lenient,
    ))?)
}

#[wasm_bindgen]
pub fn reschedule(input: &str) -> Result<String, JsError> {
    let input: ScheduleInput = serde_json::from_str(input)?;
    Ok(serde_json::to_string(&learning_core::schedule(
        input.previous.as_ref(),
        input.rating,
        input.now,
    ))?)
}

#[wasm_bindgen]
pub fn to_cyrillic(text: &str) -> String {
    learning_core::cyrillic(text)
}

#[wasm_bindgen]
pub fn to_latin(text: &str) -> String {
    learning_core::latin(text)
}
