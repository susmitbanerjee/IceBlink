use axum::extract::State;
use iceblink_studio::{ApiRoutes, ApiState, AuthedPrincipal};

async fn tables(State(_state): State<ApiState>, principal: AuthedPrincipal) -> String {
    principal.principal().name().to_owned()
}

fn main() {
    let _routes = ApiRoutes::new().get("/tables", tables);
}
