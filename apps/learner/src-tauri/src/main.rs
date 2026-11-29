#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    io::Write,
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};

use learning_core::{Answer, Grade, Question, Rating, Schedule};
use srpski_storage::Store;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn load_snapshot(store: State<'_, Mutex<Store>>) -> Result<serde_json::Value, &'static str> {
    let now = clock()?;
    store
        .lock()
        .map_err(|_| "storage")?
        .snapshot(now)
        .map_err(|e| e.code())
}

#[tauri::command]
fn commit_snapshot(
    store: State<'_, Mutex<Store>>,
    expected: u32,
    payload: String,
) -> Result<(), &'static str> {
    store
        .lock()
        .map_err(|_| "storage")?
        .commit(expected, &payload)
        .map_err(|e| e.code())
}

#[tauri::command]
fn evaluate(question: Question, answer: Answer, lenient: bool) -> Grade {
    learning_core::grade(&question, &answer, lenient)
}

#[tauri::command]
fn reschedule(previous: Option<Schedule>, rating: Rating, now: u64) -> Schedule {
    learning_core::schedule(previous.as_ref(), rating, now)
}

#[tauri::command]
fn transcribe(text: String, cyrillic: bool) -> Result<String, &'static str> {
    if text.len() > 4096 {
        return Err("invalid_data");
    }
    Ok(if cyrillic {
        learning_core::cyrillic(&text)
    } else {
        learning_core::latin(&text)
    })
}

fn clock() -> Result<u64, &'static str> {
    Ok(SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|_| "clock")?
        .as_millis() as u64)
}

#[tauri::command]
async fn export_backup(app: AppHandle) -> Result<bool, &'static str> {
    tauri::async_runtime::spawn_blocking(move || {
        let store = app.state::<Mutex<Store>>();
        let snapshot = store
            .lock()
            .map_err(|_| "storage")?
            .snapshot(clock()?)
            .map_err(|e| e.code())?;
        let bytes = serde_json::to_vec(&snapshot["data"]).map_err(|_| "storage")?;
        if bytes.len() > 5 * 1024 * 1024 {
            return Err("size");
        }
        let Some(file) = app
            .dialog()
            .file()
            .set_file_name("srpski-backup.json")
            .add_filter("JSON", &["json"])
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let path = file.into_path().map_err(|_| "storage")?;
        let dir = path.parent().ok_or("storage")?;
        let mut temp = tempfile::NamedTempFile::new_in(dir).map_err(|_| "storage")?;
        temp.write_all(&bytes).map_err(|_| "storage")?;
        temp.as_file().sync_all().map_err(|_| "storage")?;
        temp.persist(path).map_err(|_| "storage")?;
        Ok(true)
    })
    .await
    .map_err(|_| "storage")?
}

fn app_context<R: tauri::Runtime>() -> tauri::Context<R> {
    tauri::generate_context!()
}

fn main() {
    let result = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            app.manage(Mutex::new(Store::open(dir.join("srpski.sqlite3"))?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            load_snapshot,
            commit_snapshot,
            evaluate,
            reschedule,
            transcribe,
            export_backup
        ])
        .run(app_context());
    if let Err(error) = result {
        eprintln!("Srpski could not start: {error}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};
    use tauri::{
        WebviewWindow,
        test::{self, MockRuntime},
        webview::InvokeRequest,
    };

    fn invoke(window: &WebviewWindow<MockRuntime>, cmd: &str, body: Value) -> Value {
        test::get_ipc_response(
            window,
            InvokeRequest {
                cmd: cmd.into(),
                callback: tauri::ipc::CallbackFn(0),
                error: tauri::ipc::CallbackFn(1),
                url: "tauri://localhost".parse().unwrap(),
                body: tauri::ipc::InvokeBody::Json(body),
                headers: Default::default(),
                invoke_key: test::INVOKE_KEY.into(),
            },
        )
        .unwrap()
        .deserialize()
        .unwrap()
    }

    #[test]
    fn learning_commands_restore_progress_and_schedule() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("srpski.sqlite3");
        let app = test::mock_builder()
            .manage(Mutex::new(Store::open(&path).unwrap()))
            .invoke_handler(tauri::generate_handler![
                load_snapshot,
                commit_snapshot,
                evaluate,
                reschedule
            ])
            .build(app_context())
            .unwrap();
        let window = tauri::WebviewWindowBuilder::new(
            &app,
            "main",
            tauri::WebviewUrl::App("index.html".into()),
        )
        .build()
        .unwrap();
        let mut backup = invoke(&window, "load_snapshot", json!({}))["data"].clone();
        let answer = json!({"type":"text","value":"кућа"});
        let grade = invoke(
            &window,
            "evaluate",
            json!({
                "answer": answer, "lenient": false,
                "question": {"type":"fillInBlank", "accepted":["kuća"],"script":"either"}
            }),
        );
        assert_eq!(grade, json!({"kind":"correct","accepted":true}));
        let time = backup["profile"]["createdAt"].as_u64().unwrap();
        let attempt_id = "20e85ddc-ecb3-407b-a07d-6d70b8766011";
        backup["attempts"] = json!([{"id":attempt_id,"lessonId":"lesson.script",
            "exerciseId":"exercise.script.house","exerciseVersion":1,"answer":answer,"grade":grade,
            "durationMs":800,"hintUsed":false,"skills":["script"],"at":time}]);
        backup["progress"] = json!([{"lessonId":"lesson.script","lessonVersion":1,
            "step":2,"completed":false,"feedbackId":attempt_id,"updatedAt":time}]);
        backup["cards"] = json!([{"wordId":"word.house","addedAt":time,"schedule":null}]);
        invoke(
            &window,
            "commit_snapshot",
            json!({"expected":0,"payload":backup.to_string()}),
        );

        let schedule = invoke(
            &window,
            "reschedule",
            json!({"previous":null,"rating":"good","now":time}),
        );
        assert_eq!(schedule["dueAt"], time + 86_400_000);
        backup["cards"][0]["schedule"] = schedule;
        backup["reviews"] = json!([{"id":"1bef77a3-4da8-49c4-9934-2988bdea720c",
            "wordId":"word.house","rating":"good","at":time}]);
        invoke(
            &window,
            "commit_snapshot",
            json!({"expected":1,"payload":backup.to_string()}),
        );

        let mut reopened = Store::open(path).unwrap();
        assert_eq!(
            reopened.snapshot(time).unwrap(),
            json!({"revision":2,"data":backup})
        );
    }
}
