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
