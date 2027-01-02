use super::BUFFER;

fn word(c: u16) -> bool {
    matches!(c,48..=57|97..=122)
}

// Banded optimal string alignment. Inspect both the query-length prefix and
// the longer allowed prefix, as in boundedEditDistance. Only three rows live.
fn distance(q: &[u16], word: &[u16], band: usize) -> Option<usize> {
    let n = q.len();
    let m = word.len().min(n + band);
    let outside = (band + 1) as u8;
    let mut rows = [[0u8; 132]; 3];
    let [mut older, mut prev, mut cur] = rows.each_mut();
    for (j, v) in prev.iter_mut().enumerate().take(band + 2) {
        *v = j as u8;
    }
    for i in 1..=n {
        let first = i.saturating_sub(band).max(1);
        let last = m.min(i + band);
        cur[first - 1] = if first == 1 { i as u8 } else { outside };
        cur[last + 1] = outside;
        let mut best = i as u8;
        for j in first..=last {
            let mut d =
                (1 + cur[j - 1].min(prev[j])).min(prev[j - 1] + u8::from(q[i - 1] != word[j - 1]));
            if i >= 2 && j >= 2 && q[i - 1] == word[j - 2] && q[i - 2] == word[j - 1] {
                d = d.min(older[j - 2] + 1);
            }
            cur[j] = d;
            best = best.min(d);
        }
        if best > band as u8 {
            return None;
        }
        (older, prev, cur) = (prev, cur, older);
    }
    let d = prev[m].min(prev[m.min(n)]);
    (d <= band as u8).then_some(d as usize)
}

fn first_fuzzy(q: &[u16], text: &[u16], band: usize) -> i32 {
    let mut pos = 0;
    while pos < text.len() {
        if !word(text[pos]) {
            pos += 1;
            continue;
        }
        let start = pos;
        while pos < text.len() && word(text[pos]) {
            pos += 1
        }
        if pos - start + band >= q.len() {
            if let Some(d) = distance(q, &text[start..pos], band) {
                return ((start << 2) | d) as i32;
            }
        }
    }
    -1
}

#[no_mangle]
pub extern "C" fn fuzzy(n: usize, total: usize, band: usize) -> i32 {
    BUFFER.with_borrow(|b| {
        let data: &[u16] = bytemuck::cast_slice(b);
        if !(1..=2).contains(&band) || n <= band || n > 128 || total < n || total > data.len() {
            return -1;
        }
        first_fuzzy(&data[..n], &data[n..total], band)
    })
}

// The compact form contains only lowercase ASCII letters and digits. Its
// only possible tiers are exact, prefix, substring and ordered subsequence.
fn compact_score(q: &[u16], path: &mut [u16]) -> i32 {
    let mut len = 0;
    for i in 0..path.len() {
        let c = path[i];
        if word(c) {
            path[len] = c
        } else if (65..=90).contains(&c) {
            path[len] = c + 32
        } else {
            continue;
        }
        len += 1;
    }
    let path = &path[..len];
    if let Some(at) = path.windows(q.len()).position(|w| w == q) {
        let tier = if len == q.len() {
            0
        } else if at == 0 {
            2
        } else {
            4
        };
        return ((at << 3) | tier) as i32;
    }
    let mut start = 0;
    let mut j = 0;
    for (i, &c) in path.iter().enumerate() {
        if c == q[j] {
            if j == 0 {
                start = i
            }
            j += 1;
            if j == q.len() {
                return (((i + 1 - start) << 17) | (start << 3) | 5) as i32;
            }
        }
    }
    -1
}

#[no_mangle]
pub extern "C" fn compact(n: usize, total: usize) -> i32 {
    if n == 0 || n > 128 || total < n || total >= 16384 {
        return -1;
    }
    BUFFER.with_borrow_mut(|b| {
        let data: &mut [u16] = bytemuck::cast_slice_mut(b);
        let (q, path) = data[..total].split_at_mut(n);
        compact_score(q, path)
    })
}

#[test]
fn word_distance() {
    let q: Vec<_> = "terminal".encode_utf16().collect();
    for (s, d) in [
        ("termnial", 1),
        ("termnal", 1),
        ("terminals", 0),
        ("terxinal", 1),
        ("zzt", -1),
    ] {
        assert_eq!(first_fuzzy(&q, &s.encode_utf16().collect::<Vec<_>>(), 2), d);
    }
}
