use rusqlite::{Connection, params};

pub(crate) fn preference(
    db: &Connection,
    key: &str,
    value: Option<String>,
    writing: bool,
) -> rusqlite::Result<Option<String>> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY,value TEXT)")?;
    // A NULL row remembers deletion. A stale WebView copy must never resurrect a removed host.
    if writing {
        db.execute(
            "INSERT INTO preferences (key,value) VALUES (?,?)
             ON CONFLICT(key) DO UPDATE SET value=excluded.value
             WHERE preferences.value IS NOT excluded.value",
            params![key, value],
        )?;
        return Ok(value);
    } else if value.is_some() {
        db.execute(
            "INSERT OR IGNORE INTO preferences (key,value) VALUES (?,?)",
            params![key, value],
        )?;
    }
    use rusqlite::OptionalExtension;
    Ok(db
        .query_row("SELECT value FROM preferences WHERE key=?", [key], |row| {
            row.get::<_, Option<String>>(0)
        })
        .optional()?
        .flatten())
}
