//! Who may sign in: the AuthProvider seam the design names. v0.1 adds SCRAM verifiers (salt,
//! iterations, stored key) to iceblink.toml and a provider that checks against them, the same
//! credentials Postgres clients use. Until then [`NoUsers`] refuses everyone.

use secrecy::SecretString;

/// A signed-in identity: the user name, as Postgres knows it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Principal {
    name: String,
}

impl Principal {
    /// The principal called `name`. Only an [`AuthProvider`] should make one.
    pub fn new(name: impl Into<String>) -> Self {
        Self { name: name.into() }
    }

    /// The user name.
    pub fn name(&self) -> &str {
        &self.name
    }
}

/// Checks a user name and password against stored credentials.
///
/// Implementations compare in constant time, and take as long for an unknown user as for a
/// known one, so neither timing nor the answer tells an attacker which user names exist. They
/// may be slow (SCRAM hashes thousands of times), so Studio calls them off the async threads.
pub trait AuthProvider: Send + Sync + 'static {
    /// The principal, when `password` is right for `user`; otherwise None, whatever the reason.
    fn verify(&self, user: &str, password: &SecretString) -> Option<Principal>;
}

/// No users are configured, so every sign-in fails. Studio runs with this until v0.1.
#[derive(Clone, Copy, Debug, Default)]
pub struct NoUsers;

impl AuthProvider for NoUsers {
    fn verify(&self, _user: &str, _password: &SecretString) -> Option<Principal> {
        None
    }
}

/// Whether `a` and `b` are equal, taking the same time for every pair of the same lengths.
#[cfg_attr(
    not(test),
    expect(
        dead_code,
        reason = "v0.1's SCRAM provider compares stored keys with it"
    )
)]
pub(crate) fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    a.iter()
        .zip(b)
        .fold(0_u8, |difference, (x, y)| difference | (x ^ y))
        == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn constant_time_eq_compares_whole_slices() {
        assert!(constant_time_eq(b"hunter2", b"hunter2"));
        assert!(!constant_time_eq(b"hunter2", b"hunter3"));
        assert!(!constant_time_eq(b"hunter2", b"hunter"));
        assert!(constant_time_eq(b"", b""));
    }

    #[test]
    fn no_users_refuses_everyone() {
        assert_eq!(
            NoUsers.verify("analyst", &SecretString::from("hunter2")),
            None
        );
    }
}
