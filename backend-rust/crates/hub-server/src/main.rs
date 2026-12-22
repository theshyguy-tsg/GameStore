mod routes;
mod state;
mod store;
mod ws;

use axum::{routing::get, Router};
use hub_core::{load_game_modules, GamePlugin};
use loan_bien::LoanBienPlugin;
use serde_json::json;
use state::AppState;
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::{Arc, Mutex},
};
use store::HubStore;
use tower_http::{cors::CorsLayer, services::ServeDir};

fn register_plugins(root: &PathBuf) -> HashMap<String, Arc<dyn GamePlugin>> {
    let mut plugins: HashMap<String, Arc<dyn GamePlugin>> = HashMap::new();

    // Đăng ký game Loạn Biển từ `games/loan-bien/`
    let loan_bien = LoanBienPlugin::load_from_dir(&root.join("games/loan-bien/data"))
        .expect("Failed to load games/loan-bien/data");
    plugins.insert(loan_bien.game_id().into(), Arc::new(loan_bien));

    // Sau này thêm game mới chỉ cần thêm 2 dòng đăng ký tại đây:
    // let ma_soi = MaSoiPlugin::load_from_dir(&root.join("games/ma-soi/data"))?;
    // plugins.insert(ma_soi.game_id().into(), Arc::new(ma_soi));

    plugins
}

#[tokio::main]
async fn main() {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let games = load_game_modules(&root.join("games"));
    let plugins = register_plugins(&root);
    let db_path = root.join("server/data/hub_db.json");
    let web_dir = root.join("web-preview");

    let state = Arc::new(AppState {
        games,
        plugins,
        store: Mutex::new(HubStore::load(db_path)),
        rooms: Mutex::new(HashMap::new()),
        logs: Mutex::new(Vec::new()),
    });
    state.log("hub", "rust_server_started", json!({ "port": 8080 }));

    let app = Router::new()
        .merge(routes::api_router())
        .route("/ws", get(ws::ws_handler))
        .fallback_service(ServeDir::new(web_dir))
        .layer(CorsLayer::permissive())
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080")
        .await
        .expect("bind 8080");
    println!("Multi-Game Hub (Rust) running at http://localhost:8080");
    axum::serve(listener, app).await.expect("serve");
}
