use iceblink_studio::ApiRoutes;

async fn tables() -> &'static str {
    "sales.orders"
}

fn main() {
    let _routes = ApiRoutes::new().get("/tables", tables);
}
