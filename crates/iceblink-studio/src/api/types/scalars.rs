//! How numbers and times travel in Studio's JSON. JavaScript numbers are exact only up to 2^53,
//! so 64-bit integers and decimals are strings; floats and small counts are numbers; timestamps
//! are RFC 3339 strings with an offset. Each type checks its input when it is parsed.

use std::fmt;

use serde::de::Error as _;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// The largest integer a JavaScript number holds exactly: 2^53 - 1.
const MAX_SAFE: u64 = (1 << 53) - 1;

/// A 64-bit integer, such as a row count or a snapshot ID, as a decimal string.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(test, derive(ts_rs::TS), ts(type = "string"))]
pub(crate) struct Int64(pub(crate) i64);

/// An unsigned 64-bit integer, such as a byte count that can pass 2^53, as a decimal string.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(test, derive(ts_rs::TS), ts(type = "string"))]
pub(crate) struct Uint64(pub(crate) u64);

/// A count that never passes 2^53, such as one file's size or rows, as a JSON number.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(test, derive(ts_rs::TS), ts(type = "number"))]
pub(crate) struct SafeInt(u64);

/// An exact decimal, such as `1249.00` or `-0.5`, as a string. Never a float.
#[derive(Clone, Debug, PartialEq, Eq)]
#[cfg_attr(test, derive(ts_rs::TS), ts(type = "string"))]
pub(crate) struct Decimal(String);

/// An instant as an RFC 3339 string with an offset, such as `2026-11-18T13:57:52.123+05:30`.
#[derive(Clone, Debug, PartialEq, Eq)]
#[cfg_attr(test, derive(ts_rs::TS), ts(type = "string"))]
pub(crate) struct Timestamp(String);

/// Why a value isn't one of these types.
#[derive(Debug, PartialEq, Eq)]
pub(crate) struct BadValue(&'static str);

impl fmt::Display for BadValue {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.0)
    }
}

impl SafeInt {
    /// `value`, if a JavaScript number holds it exactly.
    pub(crate) fn new(value: u64) -> Result<Self, BadValue> {
        if value > MAX_SAFE {
            return Err(BadValue(
                "a count past 2^53, which JSON numbers can't hold exactly",
            ));
        }
        Ok(Self(value))
    }
}

impl Decimal {
    /// `text`, if it is a plain decimal: an optional minus, digits, and optional fraction.
    pub(crate) fn parse(text: &str) -> Result<Self, BadValue> {
        let digits = text.strip_prefix('-').unwrap_or(text);
        let (whole, fraction) = digits.split_once('.').unwrap_or((digits, "0"));
        let all_digits = |part: &str| !part.is_empty() && part.bytes().all(|b| b.is_ascii_digit());
        if all_digits(whole) && all_digits(fraction) {
            Ok(Self(text.to_owned()))
        } else {
            Err(BadValue("not a decimal such as 1249.00"))
        }
    }
}

impl Timestamp {
    /// `text`, if it is `YYYY-MM-DDTHH:MM:SS`, optional fraction, then `Z` or `±HH:MM`.
    pub(crate) fn parse(text: &str) -> Result<Self, BadValue> {
        let bytes = text.as_bytes();
        let shape = |at: usize, pattern: &[u8]| {
            pattern.iter().enumerate().all(|(i, &want)| {
                let got = bytes.get(at + i).copied().unwrap_or(b' ');
                if want == b'9' {
                    got.is_ascii_digit()
                } else {
                    got == want
                }
            })
        };
        let mut at = 19;
        if !shape(0, b"9999-99-99T99:99:99") {
            return Err(BadValue("not an RFC 3339 date and time"));
        }
        if bytes.get(at) == Some(&b'.') {
            at += 1;
            while bytes.get(at).is_some_and(u8::is_ascii_digit) {
                at += 1;
            }
        }
        let offset = &bytes[at.min(bytes.len())..];
        let zoned = offset == b"Z"
            || (offset.len() == 6 && matches!(offset[0], b'+' | b'-') && shape(at + 1, b"99:99"));
        if zoned {
            Ok(Self(text.to_owned()))
        } else {
            Err(BadValue("a time without its offset"))
        }
    }

    /// Milliseconds since the Unix epoch, in UTC, as Iceberg records commit times.
    pub(crate) fn from_unix_millis(millis: i64) -> Self {
        let (days, rest) = (millis.div_euclid(86_400_000), millis.rem_euclid(86_400_000));
        let (year, month, day) = civil_from_days(days);
        let (seconds, millis) = (rest / 1000, rest % 1000);
        let (hour, minute, second) = (seconds / 3600, seconds / 60 % 60, seconds % 60);
        Self(format!(
            "{year:04}-{month:02}-{day:02}T{hour:02}:{minute:02}:{second:02}.{millis:03}+00:00"
        ))
    }
}

/// Year, month and day for days since 1970-01-01 (Howard Hinnant's civil_from_days).
fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let day_of_era = z.rem_euclid(146_097);
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let shifted_month = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * shifted_month + 2) / 5 + 1;
    let month = if shifted_month < 10 {
        shifted_month + 3
    } else {
        shifted_month - 9
    };
    let year = year_of_era + era * 400 + i64::from(month <= 2);
    (year, month, day)
}

impl Serialize for Int64 {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.collect_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for Int64 {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let text = String::deserialize(deserializer)?;
        text.parse()
            .map(Self)
            .map_err(|_| D::Error::custom("not a 64-bit integer string"))
    }
}

impl Serialize for Uint64 {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.collect_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for Uint64 {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let text = String::deserialize(deserializer)?;
        text.parse()
            .map(Self)
            .map_err(|_| D::Error::custom("not an unsigned 64-bit integer string"))
    }
}

impl Serialize for SafeInt {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_u64(self.0)
    }
}

impl<'de> Deserialize<'de> for SafeInt {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        Self::new(u64::deserialize(deserializer)?).map_err(D::Error::custom)
    }
}

impl Serialize for Decimal {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for Decimal {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        Self::parse(&String::deserialize(deserializer)?).map_err(D::Error::custom)
    }
}

impl Serialize for Timestamp {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for Timestamp {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        Self::parse(&String::deserialize(deserializer)?).map_err(D::Error::custom)
    }
}

#[cfg(test)]
mod tests {
    use serde_json::{Value, json};

    use super::*;

    fn round_trip<T: Serialize + for<'de> Deserialize<'de> + PartialEq + fmt::Debug>(
        value: &T,
        wire: Value,
    ) {
        assert_eq!(serde_json::to_value(value).ok(), Some(wire.clone()));
        assert_eq!(serde_json::from_value::<T>(wire).ok().as_ref(), Some(value));
    }

    #[test]
    fn sixty_four_bit_integers_travel_as_strings() {
        round_trip(&Int64(9_007_199_254_740_993), json!("9007199254740993"));
        round_trip(&Int64(-8841), json!("-8841"));
        round_trip(&Uint64(u64::MAX), json!("18446744073709551615"));
        assert!(serde_json::from_value::<Int64>(json!(8841)).is_err());
        assert!(serde_json::from_value::<Uint64>(json!("-1")).is_err());
    }

    #[test]
    fn safe_counts_travel_as_numbers_and_stop_at_two_to_the_53() {
        round_trip(&SafeInt(1204), json!(1204));
        assert!(SafeInt::new(MAX_SAFE).is_ok());
        assert!(SafeInt::new(MAX_SAFE + 1).is_err());
        assert!(serde_json::from_value::<SafeInt>(json!(9_007_199_254_740_992_u64)).is_err());
    }

    #[test]
    fn decimals_are_checked_strings() {
        for good in ["1249.00", "-0.5", "0", "98765432109876543210.99"] {
            round_trip(&Decimal(good.to_owned()), json!(good));
        }
        for bad in ["", "1.", ".5", "1e3", "1,249.00", "--1", "NaN"] {
            assert!(Decimal::parse(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn timestamps_always_carry_an_offset() {
        for good in [
            "2026-11-18T13:57:52Z",
            "2026-11-18T13:57:52.123+05:30",
            "2026-11-18T08:27:52.5-00:00",
        ] {
            round_trip(&Timestamp(good.to_owned()), json!(good));
        }
        for bad in [
            "2026-11-18T13:57:52",
            "2026-11-18 13:57:52Z",
            "2026-11-18T13:57:52+0530",
            "yesterday",
        ] {
            assert!(Timestamp::parse(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn unix_millis_become_utc_timestamps() {
        let cases = [
            (0, "1970-01-01T00:00:00.000+00:00"),
            (1_763_474_272_123, "2025-11-18T13:57:52.123+00:00"),
            (951_782_400_000, "2000-02-29T00:00:00.000+00:00"),
            (-1, "1969-12-31T23:59:59.999+00:00"),
        ];
        for (millis, want) in cases {
            assert_eq!(
                Timestamp::from_unix_millis(millis),
                Timestamp(want.to_owned()),
                "{millis}"
            );
            assert!(Timestamp::parse(want).is_ok(), "{want}");
        }
    }
}
