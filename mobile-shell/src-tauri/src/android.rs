use tauri::{
    Manager, Runtime,
    plugin::{Builder, PluginHandle, TauriPlugin},
};

pub fn links<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("paseo-links")
        .setup(|app, api| {
            let handle = api.register_android_plugin("sh.paseo.rust", "LinkPlugin")?;
            app.manage(handle);
            Ok(())
        })
        .build()
}

#[tauri::command]
pub async fn copy_link_url(
    app: tauri::AppHandle,
    url: String,
    menu: Option<bool>,
) -> Result<(), String> {
    super::validate_link(&url)?;
    let plugin = app.state::<PluginHandle<tauri::Wry>>();
    plugin
        .run_mobile_plugin_async::<()>(
            "link",
            serde_json::json!({
                "url": url, "menu": menu.unwrap_or(false)
            }),
        )
        .await
        .map_err(|e| e.to_string())
}
