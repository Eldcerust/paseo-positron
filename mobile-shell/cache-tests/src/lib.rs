#![cfg(test)]
include!("../../src-tauri/src/cache.rs");
fn make() -> Bundle {
    Bundle {
        id: "one".into(),
        client_bundle: "abc".into(),
        client_bundle_hash: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
            .into(),
    }
}
#[test]
fn integrity_and_isolation() {
    let mut db = Connection::open_in_memory().unwrap();
    cache(&mut db, "a", Some(vec![make()])).unwrap();
    assert!(cache(&mut db, "b", None).unwrap().is_empty());
    assert!(cache(&mut db, "a", Some(vec![make(), make()])).is_err());
    let mut bad = make();
    bad.client_bundle.push('!');
    assert!(cache(&mut db, "a", Some(vec![bad])).is_err());
    assert_eq!(cache(&mut db, "a", None).unwrap()[0].client_bundle, "abc");
    db.execute("UPDATE plugins SET body='changed'", []).unwrap();
    assert!(cache(&mut db, "a", None).unwrap().is_empty());
}
mod persistence;

#[test]
fn repeated_sync_only_changes_modified_plugins() {
    let mut db = Connection::open_in_memory().unwrap();
    let batch = || {
        let mut two = make();
        two.id = "two".into();
        vec![make(), two]
    };
    cache(&mut db, "a", Some(batch())).unwrap();
    let changes = db.total_changes();
    for _ in 0..100 {
        cache(&mut db, "a", Some(batch())).unwrap();
    }
    assert_eq!(db.total_changes(), changes);
    db.execute("UPDATE plugins SET body='damaged' WHERE id='one'", []).unwrap();
    cache(&mut db, "a", Some(batch())).unwrap();
    assert_eq!(db.total_changes(), changes + 2);
    assert_eq!(cache(&mut db, "a", None).unwrap().len(), 2);
    cache(&mut db, "a", Some(vec![make()])).unwrap();
    assert_eq!(db.total_changes(), changes + 3);
    cache(&mut db, "a", Some(vec![])).unwrap();
    assert!(cache(&mut db, "a", None).unwrap().is_empty());
}

#[cfg(target_os = "linux")]
#[test]
fn unchanged_disk_sync_has_no_write_syscalls() {
    fn writes() -> u64 {
        let io = std::fs::read_to_string("/proc/thread-self/io").unwrap();
        io.lines().find_map(|s| s.strip_prefix("syscw: ")).unwrap().parse().unwrap()
    }
    let path = std::env::temp_dir().join(format!("paseo-writes-{}.sqlite", std::process::id()));
    let mut db = Connection::open(&path).unwrap();
    let batch = || {
        let mut plugin = make();
        plugin.client_bundle = "x".repeat(128 * 1024);
        plugin.client_bundle_hash = hex::encode(Sha256::digest(plugin.client_bundle.as_bytes()));
        vec![plugin]
    };
    cache(&mut db, "phone", Some(batch())).unwrap();
    let start = writes();
    for _ in 0..25 {
        cache(&mut db, "phone", Some(batch())).unwrap();
    }
    let delta = writes() - start;
    drop(db);
    std::fs::remove_file(path).unwrap();
    assert_eq!(delta, 0);
}

#[test]
fn mobile_tools_follow_only_the_workspace_host() {
    let mut db = Connection::open_in_memory().unwrap();
    assert!(cache(&mut db, "a", None).unwrap().is_empty());
    let mut hub = make();
    hub.id = "pill-hub".into();
    let mut export = make();
    export.id = "paseo-exporter-fork".into();
    cache(&mut db, "a", Some(vec![hub])).unwrap();
    cache(&mut db, "b", Some(vec![export])).unwrap();
    for (host, expected) in [("a", "pill-hub"), ("b", "paseo-exporter-fork")] {
        let entries = cache(&mut db, host, None).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].id, expected);
    }
    cache(&mut db, "a", Some(vec![])).unwrap();
    assert!(cache(&mut db, "a", None).unwrap().is_empty());
    assert_eq!(cache(&mut db, "b", None).unwrap().len(), 1);
}
