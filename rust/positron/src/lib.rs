//! One synchronous request at a time per Wasm instance. The JS bridge copies
//! input into aligned scratch space and never keeps a view across memory growth.
use serde::Deserialize;
use std::cell::RefCell;

const CAPACITY: usize = 65536;
thread_local! {
    static BUFFER: RefCell<Vec<f64>> = RefCell::new(vec![0.; CAPACITY / 4]);
}

#[no_mangle]
pub extern "C" fn scratch() -> *mut f64 {
    BUFFER.with_borrow_mut(|b| b.as_mut_ptr())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Sidechain<'a> {
    is_sidechain: bool,
    agent_id: &'a str,
}

// Only return a borrowed, unescaped ID. Duplicate fields, escaped IDs, malformed
// JSON and all other shapes go through the existing JSON.parse path.
fn sidechain_range(bytes: &[u8]) -> Option<i32> {
    if bytes.len() >= CAPACITY || bytes.iter().find(|b| !b.is_ascii_whitespace()) != Some(&b'{') {
        return None;
    }
    let meta: Sidechain = serde_json::from_slice(bytes).ok()?;
    if !meta.is_sidechain {
        return None;
    }
    let start = meta.agent_id.as_ptr() as usize - bytes.as_ptr() as usize;
    Some(((start << 16) | meta.agent_id.len()) as i32)
}

#[no_mangle]
pub extern "C" fn sidechain(len: usize) -> i32 {
    BUFFER.with_borrow(|b| {
        bytemuck::cast_slice(b)
            .get(..len)
            .and_then(sidechain_range)
            .unwrap_or(-1)
    })
}

#[test]
fn metadata() {
    let good = br#"{"nested":{"agentId":"x"},"isSidechain":true,"agentId":"abc"}"#;
    let r = sidechain_range(good).unwrap() as u32;
    let start = (r >> 16) as usize;
    assert_eq!(&good[start..start + (r & 65535) as usize], b"abc");
    for line in [
        r#"{"isSidechain":true,"agentId":"a","agentId":"b"}"#,
        r#"{"isSidechain":true,"agentId":"\u0041"}"#,
        r#"{"isSidechain":true,"agentId":"a","x":}"#,
        r#"{"isSidechain":false,"agentId":"a"}"#,
        r#"[true,"x"]"#,
    ] {
        assert_eq!(sidechain_range(line.as_bytes()), None);
    }
}
mod layout;
mod search;
