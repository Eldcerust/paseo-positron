use serde_json::Value;
use std::{
    ffi::{CStr, CString, c_char, c_void},
    sync::{Mutex, OnceLock},
};
use tauri::Manager;
use tokio::sync::oneshot;
static APP: OnceLock<tauri::AppHandle> = OnceLock::new();
static TAP: Mutex<Option<Value>> = Mutex::new(None);
unsafe extern "C" {
    fn paseo_runs(count: i32, action: i32, context: *mut c_void);
    fn paseo_install();
    fn paseo_notify(json: *const c_char, context: *mut c_void);
}
pub fn install(handle: tauri::AppHandle) {
    if APP.set(handle).is_ok() {
        unsafe { paseo_install() }
    }
}
fn dispatch(script: &str) {
    if let Some(w) = APP.get().and_then(|a| a.get_webview_window("main")) {
        let _ = w.eval(script);
    }
}
#[unsafe(no_mangle)]
pub extern "C" fn paseo_active(active: bool) {
    dispatch(&format!(
        "window.dispatchEvent(new CustomEvent('paseo-ios-active',{{detail:{active}}}))"
    ));
}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn paseo_tapped(json: *const c_char) {
    if json.is_null() {
        return;
    }
    if let Ok(data) = serde_json::from_slice(unsafe { CStr::from_ptr(json) }.to_bytes()) {
        if let Ok(mut tap) = TAP.lock() {
            *tap = Some(data);
        }
        dispatch("window.dispatchEvent(new Event('paseo-ios-tap'))");
    }
}
#[tauri::command]
pub fn take_ios_tap() -> Option<Value> {
    TAP.lock().ok()?.take()
}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn paseo_result(context: *mut c_void, success: bool) {
    // Each native completion owns exactly one sender, even if the view has closed.
    let tx = unsafe { Box::from_raw(context.cast::<oneshot::Sender<bool>>()) };
    let _ = tx.send(success);
}
#[tauri::command]
pub async fn ios_notify(payload: Option<Value>) -> Result<bool, String> {
    let json = match payload {
        Some(v) if v["title"].is_string() => {
            Some(CString::new(v.to_string()).map_err(|e| e.to_string())?)
        }
        Some(_) => return Err("Missing notification title".into()),
        None => None,
    };
    let (tx, rx) = oneshot::channel::<bool>();
    unsafe {
        paseo_notify(
            json.as_ref().map_or(std::ptr::null(), |v| v.as_ptr()),
            Box::into_raw(Box::new(tx)).cast(),
        )
    };
    rx.await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn ios_runs(count: i32, action: Option<String>) -> Result<String, String> {
    let mode = match action.as_deref() {
        None => 0,
        Some("start") => 1,
        Some("stop") => 2,
        Some("status") => 3,
        _ => return Err("Invalid activity action".into()),
    };
    let (tx, rx) = oneshot::channel::<String>();
    unsafe { paseo_runs(count, mode, Box::into_raw(Box::new(tx)).cast()) }
    rx.await.map_err(|e| e.to_string())
}

// Swift completes each request exactly once, including permission and signing failures.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn paseo_activity_status(context: *mut c_void, text: *const c_char) {
    let tx = unsafe { Box::from_raw(context.cast::<oneshot::Sender<String>>()) };
    let message = unsafe { CStr::from_ptr(text) }
        .to_string_lossy()
        .into_owned();
    let _ = tx.send(message);
}
