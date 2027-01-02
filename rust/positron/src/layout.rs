use super::{BUFFER, CAPACITY};

// The output never overtakes unread input. CRLF is a single delimiter.
fn line_ends(data: &mut [u16]) -> usize {
    let mut i = 0;
    let mut count = 0;
    while i < data.len() {
        let c = data[i];
        if c == 13 || c == 10 {
            data[count] = i as u16;
            count += 1;
            if c == 13 && data.get(i + 1) == Some(&10) {
                i += 1;
            }
        }
        i += 1;
    }
    count
}

#[no_mangle]
pub extern "C" fn lines(len: usize) -> usize {
    if len >= CAPACITY {
        return 0;
    }
    BUFFER.with_borrow_mut(|b| line_ends(&mut bytemuck::cast_slice_mut(b)[..len]))
}

fn needs_shaping(data: &[u8]) -> bool {
    let mut prev = 0;
    for &c in data {
        if c != 9 && !(32..=126).contains(&c) {
            return true;
        }
        let code = c;
        if matches!(
            (prev, code),
            (b'=' | b'!' | b'<' | b'>', b'=')
                | (b'=' | b'-', b'>')
                | (b'-', b'-')
                | (b':', b':')
                | (b'+', b'+')
        ) {
            return true;
        }
        prev = code;
    }
    false
}

#[no_mangle]
pub extern "C" fn shaping(len: usize) -> bool {
    BUFFER.with_borrow(|b| bytemuck::cast_slice(b).get(..len).is_none_or(needs_shaping))
}

// Font lookup stays with the platform. A missing width or non-ASCII code
// unit delegates the full run to the platform-aware cache.
#[no_mangle]
pub extern "C" fn width(len: usize) -> f64 {
    BUFFER.with_borrow(|b| {
        let (data, widths) = b.split_at(b.len() - 128);
        let Some(text): Option<&[u8]> = bytemuck::cast_slice(data).get(..len) else {
            return f64::NAN;
        };
        let mut sum = 0.;
        for &c in text {
            let Some(w) = widths.get(c as usize) else {
                return f64::NAN;
            };
            sum += w;
        }
        sum
    })
}

#[test]
fn layout() {
    let mut s: Vec<u16> = "\r\n🦀\n\n\r".encode_utf16().collect();
    assert_eq!(line_ends(&mut s), 4);
    assert_eq!(&s[..4], &[0, 4, 5, 6]);
    for (text, expected) in [("x\ty", false), ("x=>", true), ("a++", true), ("中", true)] {
        assert_eq!(needs_shaping(text.as_bytes()), expected);
    }
}
