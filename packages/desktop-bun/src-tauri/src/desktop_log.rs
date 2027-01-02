use std::{
    fs,
    io::{self, Write},
    os::unix::fs::OpenOptionsExt,
    path::Path,
    time::SystemTime,
};

fn append(path: &Path, line: &str, limit: u64) -> io::Result<()> {
    if fs::symlink_metadata(path).is_ok_and(|m| m.len() >= limit) {
        fs::rename(path, path.with_extension("log.1"))?;
    }
    let mut file = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .mode(0o600)
        .custom_flags(libc::O_NOFOLLOW)
        .open(path)?;
    writeln!(file, "{line}")
}

pub fn record(event: &str) {
    let memory = fs::read_to_string("/proc/meminfo").unwrap_or_default();
    let stats = memory
        .lines()
        .filter(|s| s.starts_with("MemAvailable:") || s.starts_with("SwapFree:"))
        .collect::<Vec<_>>()
        .join(" ");
    let now = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis();
    let line = format!("time_ms={now} pid={} {event} {stats}", std::process::id());
    eprintln!("{line}");
    if let Some(home) = std::env::var_os("HOME") {
        let dir = Path::new(&home).join(".paseo-positron");
        if let Err(error) = fs::create_dir_all(&dir)
            .and_then(|_| append(&dir.join("desktop.log"), &line, 1024 * 1024))
        {
            eprintln!("Desktop log unavailable: {error}");
        }
    }
}

#[test]
fn rotates_and_retains_only_previous_log() {
    let dir = std::env::temp_dir().join(format!("paseo-log-test-{}", std::process::id()));
    fs::create_dir(&dir).unwrap();
    let path = dir.join("desktop.log");
    for msg in ["first", "second", "third"] {
        append(&path, msg, 5).unwrap();
    }
    assert_eq!(fs::read_to_string(path).unwrap(), "third\n");
    assert_eq!(
        fs::read_to_string(dir.join("desktop.log.1")).unwrap(),
        "second\n"
    );
    fs::remove_dir_all(dir).unwrap();
}
