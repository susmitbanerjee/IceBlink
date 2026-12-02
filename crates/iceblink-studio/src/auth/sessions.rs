//! Server-side sessions, in memory: a random 256-bit ID to a principal and its times. Nothing
//! about the session is in the cookie but the ID.

use std::collections::HashMap;
use std::sync::{Mutex, PoisonError};
use std::time::Duration;

use tokio::time::Instant;

use super::provider::Principal;
use crate::random::random_hex;

/// A session ends after this long without a request.
pub(crate) const IDLE: Duration = Duration::from_secs(30 * 60);
/// A session ends this long after sign-in, however active.
pub(crate) const ABSOLUTE: Duration = Duration::from_secs(12 * 60 * 60);
/// 32 bytes from the OS generator, as hex.
const ID_HEX_LEN: usize = 64;

#[derive(Debug)]
struct Session {
    principal: Principal,
    created: Instant,
    last_seen: Instant,
}

impl Session {
    fn expired(&self, now: Instant) -> bool {
        now.duration_since(self.last_seen) >= IDLE || now.duration_since(self.created) >= ABSOLUTE
    }
}

/// A live session's principal and how long until it ends however active it is.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct Live {
    pub(crate) principal: Principal,
    pub(crate) remaining: Duration,
}

/// Every live session. The lock is held only for map lookups, never across an await.
#[derive(Debug, Default)]
pub(crate) struct SessionStore {
    sessions: Mutex<HashMap<String, Session>>,
}

impl SessionStore {
    /// Starts a session for `principal` and returns its ID, or None if the OS generator failed.
    pub(crate) fn create(&self, principal: Principal) -> Option<String> {
        let id = random_hex(ID_HEX_LEN / 2)?;
        let now = Instant::now();
        let mut sessions = self.sessions.lock().unwrap_or_else(PoisonError::into_inner);
        sessions.retain(|_, session| !session.expired(now));
        sessions.insert(
            id.clone(),
            Session {
                principal,
                created: now,
                last_seen: now,
            },
        );
        Some(id)
    }

    /// The session's principal, marking it seen now; None when it is unknown or expired, in
    /// which case it is gone for good.
    pub(crate) fn touch(&self, id: &str) -> Option<Live> {
        if id.len() != ID_HEX_LEN || !id.bytes().all(|b| b.is_ascii_hexdigit()) {
            return None;
        }
        let now = Instant::now();
        let mut sessions = self.sessions.lock().unwrap_or_else(PoisonError::into_inner);
        let session = sessions.get_mut(id)?;
        if session.expired(now) {
            sessions.remove(id);
            return None;
        }
        session.last_seen = now;
        let remaining = ABSOLUTE.saturating_sub(now.duration_since(session.created));
        Some(Live {
            principal: session.principal.clone(),
            remaining,
        })
    }

    /// Ends the session: sign-out.
    pub(crate) fn remove(&self, id: &str) {
        self.sessions
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .remove(id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store_with_session() -> (SessionStore, String) {
        let store = SessionStore::default();
        let id = store.create(Principal::new("analyst"));
        (store, id.unwrap_or_default())
    }

    #[tokio::test(start_paused = true)]
    async fn an_active_session_lives_until_the_absolute_limit() {
        let (store, id) = store_with_session();
        assert_eq!(id.len(), ID_HEX_LEN);
        for _ in 0..23 {
            tokio::time::advance(IDLE - Duration::from_secs(1)).await;
            assert!(store.touch(&id).is_some());
        }
        tokio::time::advance(ABSOLUTE).await;
        assert_eq!(store.touch(&id), None);
    }

    #[tokio::test(start_paused = true)]
    async fn an_idle_session_ends_after_thirty_minutes_and_stays_ended() {
        let (store, id) = store_with_session();
        tokio::time::advance(IDLE - Duration::from_secs(1)).await;
        let live = store.touch(&id);
        assert_eq!(
            live.map(|live| live.principal),
            Some(Principal::new("analyst"))
        );
        tokio::time::advance(IDLE).await;
        assert_eq!(store.touch(&id), None);
        tokio::time::advance(Duration::from_secs(1)).await;
        assert_eq!(store.touch(&id), None);
    }

    #[tokio::test(start_paused = true)]
    async fn remaining_time_counts_down_from_twelve_hours() {
        let (store, id) = store_with_session();
        tokio::time::advance(Duration::from_secs(600)).await;
        assert_eq!(
            store.touch(&id).map(|live| live.remaining),
            Some(ABSOLUTE - Duration::from_secs(600))
        );
    }

    #[test]
    fn sign_out_and_malformed_ids_find_nothing() {
        let (store, id) = store_with_session();
        assert_eq!(store.touch("not-a-session"), None);
        assert_eq!(store.touch(&id.to_uppercase().replace('A', "G")), None);
        store.remove(&id);
        assert_eq!(store.touch(&id), None);
    }
}
