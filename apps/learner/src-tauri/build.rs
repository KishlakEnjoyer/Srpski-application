fn main() {
    use tauri_build::{AppManifest, Attributes};
    tauri_build::try_build(
        Attributes::new().app_manifest(AppManifest::new().commands(&[
            "load_snapshot",
            "commit_snapshot",
            "evaluate",
            "reschedule",
            "transcribe",
            "export_backup",
        ])),
    )
    .expect("failed to build Tauri configuration");
}
