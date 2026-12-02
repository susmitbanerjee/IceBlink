//! Brute-force limits for sign-in: five failures a minute per client address and per user name.
//! The sixth attempt inside the minute is refused before the password is checked.

use std::collections::{HashMap, VecDeque};
use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use tokio::time::Instant;

const WINDOW: Duration = Duration::from_secs(60);
const MAX_FAILURES: usize = 5;
/// Past this many keys, forgotten ones are swept out, so random user names can't grow the map.
const SWEEP_AT: usize = 10_000;

/// Recent sign-in failures, by key: `ip:…` and `user:…`.
#[derive(Debug, Default)]
pub(crate) struct AttemptLimiter {
    failures: Mutex<HashMap<String, VecDeque<Instant>>>,
}

impl AttemptLimiter {
    /// Whether another attempt may go ahead for every one of `keys`.
    pub(crate) fn allows(&self, keys: &[String]) -> bool {
        let now = Instant::now();
        let mut failures = self.failures.lock().unwrap_or_else(PoisonError::into_inner);
        keys.iter().all(|key| {
            failures.get_mut(key).is_none_or(|times| {
                forget_old(times, now);
                times.len() < MAX_FAILURES
            })
        })
    }

    /// Counts a failed attempt against every one of `keys`.
    pub(crate) fn failed(&self, keys: &[String]) {
        let now = Instant::now();
        let mut failures = self.failures.lock().unwrap_or_else(PoisonError::into_inner);
        if failures.len() > SWEEP_AT {
            failures.retain(|_, times| {
                forget_old(times, now);
                !times.is_empty()
            });
        }
        for key in keys {
            failures.entry(key.clone()).or_default().push_back(now);
        }
    }
}

fn forget_old(times: &mut VecDeque<Instant>, now: Instant) {
    while times
        .front()
        .is_some_and(|&time| now.duration_since(time) >= WINDOW)
    {
        times.pop_front();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn keys(ip: &str, user: &str) -> Vec<String> {
        vec![format!("ip:{ip}"), format!("user:{user}")]
    }

    #[tokio::test(start_paused = true)]
    async fn the_sixth_attempt_in_a_minute_is_refused_and_a_minute_later_allowed() {
        let limiter = AttemptLimiter::default();
        let attacker = keys("10.0.0.9", "analyst");
        for attempt in 1..=5 {
            assert!(limiter.allows(&attacker), "attempt {attempt}");
            limiter.failed(&attacker);
        }
        assert!(!limiter.allows(&attacker), "attempt 6");
        tokio::time::advance(WINDOW).await;
        assert!(limiter.allows(&attacker));
    }

    #[tokio::test(start_paused = true)]
    async fn limits_hold_per_address_and_per_user_name() {
        let limiter = AttemptLimiter::default();
        for user in ["a", "b", "c", "d", "e"] {
            limiter.failed(&keys("10.0.0.9", user));
        }
        assert!(
            !limiter.allows(&keys("10.0.0.9", "f")),
            "same address, new user name"
        );
        assert!(limiter.allows(&keys("10.0.0.10", "f")));
        for ip in ["1.1.1.1", "2.2.2.2", "3.3.3.3", "4.4.4.4", "5.5.5.5"] {
            limiter.failed(&keys(ip, "analyst"));
        }
        assert!(
            !limiter.allows(&keys("6.6.6.6", "analyst")),
            "same user name, new address"
        );
    }
}
