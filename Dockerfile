# =====================================================================
# Multi-stage Dockerfile for Multi-Game Hub (Rust default + Node target)
# Build Rust:  docker build --target rust-runtime -t gamestore-hub .
# Build Node:  docker build --target node-runtime -t gamestore-hub-node .
# =====================================================================

# --- Stage 1: Build Rust Workspace ---
FROM rust:1.85-slim-bookworm AS rust-builder
WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY backend-rust ./backend-rust
COPY games/loan-bien/engine ./games/loan-bien/engine

RUN cargo build --release --bin hub-server

# --- Stage 2A: Minimal Rust Production Runtime ---
FROM debian:bookworm-slim AS rust-runtime
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -u 10001 appuser

WORKDIR /app
COPY --from=rust-builder /app/target/release/hub-server /usr/local/bin/hub-server
COPY games ./games
COPY web-preview ./web-preview

RUN mkdir -p /app/server/data && chown -R appuser:appuser /app
USER appuser

ENV APP_ROOT=/app
ENV APP_ENV=production
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:${PORT}/health || exit 1

CMD ["hub-server"]

# --- Stage 2B: Minimal Node.js Production Runtime ---
FROM node:22-alpine AS node-runtime
WORKDIR /app

COPY server/package.json ./server/
COPY server/src ./server/src
COPY database ./database
COPY games ./games
COPY web-preview ./web-preview

RUN mkdir -p /app/server/data /app/server/logs && chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/health || exit 1

CMD ["node", "server/src/index.js"]
