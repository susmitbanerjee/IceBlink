//! Random identifiers from the operating system's generator.

use std::fmt::Write as _;

/// `bytes` random bytes as lowercase hex, or None if the operating system's generator failed.
pub(crate) fn random_hex(bytes: usize) -> Option<String> {
    let mut buffer = vec![0_u8; bytes];
    getrandom::fill(&mut buffer).ok()?;
    let mut hex = String::with_capacity(bytes * 2);
    for byte in buffer {
        let _ = write!(hex, "{byte:02x}");
    }
    Some(hex)
}

#[cfg(test)]
mod tests {
    use super::random_hex;

    #[test]
    fn gives_lowercase_hex_of_the_asked_length_and_never_repeats() {
        let first = random_hex(32);
        let second = random_hex(32);
        assert_eq!(first.as_ref().map(String::len), Some(64));
        assert!(first.as_deref().is_some_and(|hex| {
            hex.bytes()
                .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
        }));
        assert_ne!(first, second);
    }
}
