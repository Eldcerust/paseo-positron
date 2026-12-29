include!("../../src-tauri/src/preferences.rs");
#[test]
fn survives_upgrade_and_removal() {
    let path = std::env::temp_dir().join(format!("paseo-test-{}.sqlite",std::process::id()));
    let key="@paseo:daemon-registry";
    {
        let db=Connection::open(&path).unwrap();
        assert_eq!(preference(&db,key,Some("old".into()),false).unwrap().unwrap(),"old");
        preference(&db,key,Some("paired".into()),true).unwrap();
        preference(&db,"@paseo:app-settings",Some("dark".into()),true).unwrap();
    }
    let db=Connection::open(&path).unwrap();
    assert_eq!(preference(&db,key,None,false).unwrap().unwrap(),"paired");
    assert_eq!(preference(&db,key,Some("stale".into()),false).unwrap().unwrap(),"paired");
    assert_eq!(preference(&db,"@paseo:app-settings",None,false).unwrap().unwrap(),"dark");
    preference(&db,key,None,true).unwrap();
    assert!(preference(&db,key,Some("old".into()),false).unwrap().is_none());
    drop(db);
    std::fs::remove_file(path).unwrap();
}

#[test]
fn unchanged_preferences_and_tombstones_do_not_rewrite_rows() {
    let db = Connection::open_in_memory().unwrap();
    for value in [Some("draft".to_string()), None] {
        preference(&db, "key", value.clone(), true).unwrap();
        let before = db.total_changes();
        for _ in 0..100 {
            preference(&db, "key", value.clone(), true).unwrap();
        }
        assert_eq!(db.total_changes(), before);
    }
}
