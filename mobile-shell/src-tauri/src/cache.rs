use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Bundle {
    id: String,
    client_bundle_hash: String,
    client_bundle: String,
}
impl Bundle {
    fn valid(&self) -> bool {
        hex::encode(Sha256::digest(self.client_bundle.as_bytes())) == self.client_bundle_hash
    }
}

pub(crate) fn cache(
    db: &mut Connection,
    host: &str,
    bundles: Option<Vec<Bundle>>,
) -> Result<Vec<Bundle>, String> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS plugins(host TEXT,id TEXT,hash TEXT,body TEXT,PRIMARY KEY(host,id))").map_err(|e|e.to_string())?;
    if let Some(items) = bundles {
        if !items.iter().all(Bundle::valid) {
            return Err("Invalid plugin digest".into());
        }
        let mut incoming = std::collections::HashSet::with_capacity(items.len());
        if items.iter().any(|b| !incoming.insert(b.id.as_str())) {
            return Err("Duplicate plugin ID".into());
        }
        let tx = db
            .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)
            .map_err(|e| e.to_string())?;
        // Keep large unchanged bundles in place. Compare the body as well so
        // replacing a damaged entry repairs it even if its stored hash is intact.
        {
            let mut list = tx
                .prepare("SELECT id FROM plugins WHERE host=?")
                .map_err(|e| e.to_string())?;
            let ids = list
                .query_map([host], |r| r.get::<_, String>(0))
                .map_err(|e| e.to_string())?
                .collect::<rusqlite::Result<Vec<_>>>()
                .map_err(|e| e.to_string())?;
            for id in ids {
                if !incoming.contains(id.as_str()) {
                    tx.execute(
                        "DELETE FROM plugins WHERE host=? AND id=?",
                        params![host, id],
                    )
                    .map_err(|e| e.to_string())?;
                }
            }
            let mut upsert = tx
                .prepare(
                    "INSERT INTO plugins(host,id,hash,body) VALUES(?,?,?,?)
                 ON CONFLICT(host,id) DO UPDATE SET hash=excluded.hash, body=excluded.body
                 WHERE plugins.hash IS NOT excluded.hash OR plugins.body IS NOT excluded.body",
                )
                .map_err(|e| e.to_string())?;
            for b in &items {
                upsert
                    .execute(params![host, b.id, b.client_bundle_hash, b.client_bundle])
                    .map_err(|e| e.to_string())?;
            }
        }
        tx.commit().map_err(|e| e.to_string())?;
        return Ok(vec![]);
    }
    let mut q = db
        .prepare("SELECT id,hash,body FROM plugins WHERE host=? ORDER BY id")
        .map_err(|e| e.to_string())?;
    let rows = q
        .query_map([host], |r| {
            Ok(Bundle {
                id: r.get(0)?,
                client_bundle_hash: r.get(1)?,
                client_bundle: r.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.filter(|v| v.as_ref().map_or(true, Bundle::valid))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())
}

// These are candidates for the host's hash negotiation only. The catalog and
// client approval policy still decide which code may be installed.
pub(crate) fn with_tools_clients(mut cached: Vec<Bundle>) -> Vec<Bundle> {
    for (id, source) in [
        ("pill-hub", include_str!("../../tools-clients/pill-hub.js")),
        (
            "shell-yeah",
            include_str!("../../tools-clients/shell-yeah.js"),
        ),
        (
            "workspace-links-fork",
            include_str!("../../tools-clients/workspace-links-fork.js"),
        ),
    ] {
        if !cached.iter().any(|entry| entry.id == id) {
            cached.push(Bundle {
                id: id.into(),
                client_bundle_hash: hex::encode(Sha256::digest(source.as_bytes())),
                client_bundle: source.into(),
            });
        }
    }
    cached
}
