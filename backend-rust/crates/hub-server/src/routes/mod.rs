mod auth;
mod hub;
mod social;

use crate::state::AppState;
use axum::Router;
use std::sync::Arc;

pub fn api_router() -> Router<Arc<AppState>> {
    Router::new()
        .merge(hub::router())
        .merge(auth::router())
        .merge(social::router())
}
