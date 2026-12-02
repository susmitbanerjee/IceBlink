use axum::Json;
use iceblink_studio::{ApiRoutes, AuthedPrincipal};

async fn tables(principal: AuthedPrincipal) -> String {
    principal.principal().name().to_owned()
}

async fn save(principal: AuthedPrincipal, Json(title): Json<String>) -> String {
    format!("{} saved {title}", principal.principal().name())
}

fn main() {
    let _routes = ApiRoutes::new().get("/tables", tables).put("/notebooks/{id}", save);
}
