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
