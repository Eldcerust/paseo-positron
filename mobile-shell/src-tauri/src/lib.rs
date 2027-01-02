#[cfg(target_os = "android")]
mod android;
mod cache;
#[cfg(target_os = "ios")]
mod notifications;
use cache::{Bundle, cache};
use rusqlite::Connection;
use tauri::Manager;
#[tauri::command]
async fn plugin_cache(
    app: tauri::AppHandle,
    host: String,
    bundles: Option<Vec<Bundle>>,
) -> Result<Vec<Bundle>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let mut db = Connection::open(dir.join("plugins.sqlite")).map_err(|e| e.to_string())?;
        // The workspace host supplies every plugin, including Pill Hub and its tabs.
        // A cold cache must return empty so the host sends its own client code.
        // Never seed this with packaged clients or another host's entries.
        cache(&mut db, &host, bundles)
    })
    .await
    .map_err(|e| e.to_string())?
}
fn validate_link(url: &str) -> Result<(), String> {
    let parsed = tauri::Url::parse(url).map_err(|e| e.to_string())?;
    if !matches!(parsed.scheme(), "https" | "http") {
        return Err("Unsupported URL".into());
    }
    Ok(())
}

#[cfg(target_os = "ios")]
#[tauri::command]
fn copy_link_url(app: tauri::AppHandle, url: String, menu: Option<bool>) -> Result<(), String> {
    validate_link(&url)?;
    let value = std::ffi::CString::new(url).map_err(|e| e.to_string())?;
    unsafe extern "C" {
        fn copy_link(url: *const std::ffi::c_char);
        fn show_link(url: *const std::ffi::c_char);
    }
    app.run_on_main_thread(move || unsafe {
        if menu.unwrap_or(false) {
            show_link(value.as_ptr())
        } else {
            copy_link(value.as_ptr())
        }
    })
    .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "android")]
    let builder = builder
        .plugin(android::links())
        .invoke_handler(tauri::generate_handler![
            android::copy_link_url,
            plugin_cache,
            preference
        ]);
    #[cfg(target_os = "ios")]
    let builder = builder.invoke_handler(tauri::generate_handler![
        notifications::ios_notify,
        notifications::ios_runs,
        notifications::take_ios_tap,
        plugin_cache,
        copy_link_url,
        preference
    ]);
    builder
        .setup(|app| {
            #[cfg(target_os = "ios")]
            notifications::install(app.handle().clone());
            let window =
                tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?;
            #[cfg(target_os = "ios")]
            let window = window.with_input_accessory_view_builder(|_| None);
            #[cfg(target_os = "android")]
            let window = window.initialization_script("window.__PASEO_ANDROID__=true;");
            let window = window
                .initialization_script(include_str!("../../ios-interactions.js"))
                .initialization_script(include_str!("../../pill-gestures.js"));
            window.build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Paseo startup failed");
}

mod preferences;
#[tauri::command]
async fn preference(
    app: tauri::AppHandle,
    key: String,
    value: Option<String>,
    writing: bool,
) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let db = Connection::open(dir.join("preferences.sqlite3")).map_err(|e| e.to_string())?;
        preferences::preference(&db, &key, value, writing).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
