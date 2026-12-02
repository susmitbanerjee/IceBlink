use iceblink_studio::{AuthedPrincipal, Principal};

fn main() {
    let _forged = AuthedPrincipal { principal: Principal::new("admin") };
}
