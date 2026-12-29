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
        let tx = db.transaction().map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM plugins WHERE host=?", [host])
            .map_err(|e| e.to_string())?;
        for b in items {
            tx.execute(
                "INSERT INTO plugins VALUES(?,?,?,?)",
                params![host, b.id, b.client_bundle_hash, b.client_bundle],
            )
            .map_err(|e| e.to_string())?;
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
