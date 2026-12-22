// Solo el arranque: nada de lógica en Rust (ADR 0006).
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_keyring::init())
        .run(tauri::generate_context!())
        .expect("no se pudo abrir Forja");
}
