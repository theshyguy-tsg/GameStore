---
trigger: always_on
---

# Tụ Bàn — Mandatory Studio Workflow Rules

1. **Brand Identity:** The multi-game store platform is named **`Tụ Bàn`**. **Loạn Biển** is one game inside `Tụ Bàn` (100% original *BANG!* rules: 80-card base deck, 16 base captains, Đô Đốc `+1` maxHp so 3-HP captains have 4 HP).
2. **Asset Pipeline (`agent-sprite-forge`):**
   - For **any** character, portrait, icon, prop, tile, wood/material plate, or FX request, **READ `.agents/skills/generate2dsprite/SKILL.md`** (or `generate2dmap` / `video2dsprite`) **FIRST**.
   - **NEVER** silently fall back to hand-coded Python/PIL drawings (`codeart2d`) for organic textures, portraits, or painterly game UI art. Only use `codeart2d` when the user explicitly asks for code-drawn art, or after reporting an unavailable image route/quota (`429` / `no-route`). Always disclose `"code-drawn, no image model"` when doing so.
3. **UI/UX, Visuals & Card-Game Core Skills:**
   - **Global Antigravity core skills** (`~/.gemini/config/skills/`): `game-ui-ux`, `game-visuals`, `create-game-assets`, `shader-programming`, `card-game`, `audio-design`.
   - For **any** layout, button, palette, or screen redesign, **READ `.agents/skills/game-ui-layout/SKILL.md` AND `~/.gemini/config/skills/game-ui-ux/SKILL.md`** first.
   - Enforce **60–30–10** + **Value Separation (Greyscale Test)**: never put the same busy wood/brown texture across background, frames, and buttons.
4. **Intent & Verification (`pstack`):**
   - Use **`in-your-own-words`** before large edits to confirm goals, non-goals, and acceptance criteria.
   - Use **`statechart`** for turn phases / UI flows and **`formal-verification`** for critical invariants/edge-cases.
5. **Asset Architecture & Single Source of Truth (Permanent Standard):**
   - **One Source Only:** ALL production image assets live under `web-preview/assets/`. NEVER create duplicate `studio/public/assets/` copies — `studio/server.js` serves `/assets` directly from `web-preview/assets/` (with `studio/assets/` as staging inbox before export).
   - **Folder Taxonomy:**
     - `web-preview/assets/platform/{brand,icons,hub,hub/games,guides}/` — shared `Tụ Bàn` store chrome, icons, lobby frames, guide backgrounds, game thumbnails.
     - `web-preview/assets/games/<game-slug>/{table,cards/frames,cards/art,characters,hud,fx}/` — isolated per-game assets (`loan-bien`, `bai-thu`, etc.).
     - `web-preview/assets/uploads/` — user-uploaded avatars (gitignored).
   - **Format & Size Budget:** Painterly plates, backgrounds, and large UI frames (> 128px) MUST be saved as **`.webp`** (≤ 250 KB); small crisp pixel art / icons (≤ 64px) stay lossless **`.png`**; short animations use **`.gif`** or spritesheet + JSON. Filenames MUST be `snake_case` (ASCII, no spaces).
   - **Registry & Tokens:** In `styles.css`, declare image URLs via `:root` `--img-*` custom properties. In `web-preview/app.js`, prefer `Assets.*` from `web-preview/assets-registry.js` so cache-busting and theme swaps happen in one place.
   - **Audit:** After adding, moving, or renaming any image asset, run `node scripts/audit-assets.js` to regenerate `web-preview/assets/manifest.json` and confirm `0` legacy refs and `0` broken 404s.
6. **Per-Game Design & Theme Isolation (Permanent Standard):**
   - **Platform Core vs. Game Design:** `web-preview/styles.css` + `web-preview/themes/platform.tokens.css` hold ONLY shared `Tụ Bàn` shell chrome (Sảnh, Drawer, Profile, Waiting Room, Chat, Modals). NEVER dump game-specific tabletop/card CSS into `styles.css`.
   - **Isolated Per-Game Theme Packs:** Every game owns its own folder under `web-preview/themes/games/<game-slug>/`:
     - `theme.css` — palette tokens, semantic `--game-*` overrides (`[data-game-theme="<game-slug>"]`), phase overrides (e.g. `[data-game-phase="day"]`), and `--img-<prefix>-*` asset tokens.
     - `tabletop.css` — scoped board, seats, cards, and HUD layout for that game.
   - **Adding a New Game (e.g., Ma Sói, Bài Thú, Mèo Nổ):** Copy `web-preview/themes/games/_template/theme.css` into `web-preview/themes/games/<slug>/`, register it in `web-preview/themes/theme-manager.js`, and switch automatically via `setGameTheme('<slug>')`.
7. **Per-Game Cosmetic Shop & Zero-Hardcode Skin System (Permanent Standard):**
   - **Data-Driven Catalogs:** Every game's skins live in `shared/data/shop/catalog.<game-slug>.json` (using shared currencies/slots from `shared/data/shop/currencies.json`). Adding a skin MUST NEVER require editing `styles.css`, `app.js`, or backend shop code — define `slot`, `price`, `cssVars`, and `assetOverrides` in JSON and place art under `web-preview/assets/games/<game-slug>/skins/`. Status is `draft` (Studio only), `soon` or `live`; `server/src/shop/catalogSchema.js` validates it for both the game and Studio. Edit through Studio 8081 → Cửa hàng; the game watches the folder and pushes `shop_updated` over WebSocket. Never add a catalog write API to the public port 8080.
   - **Isolated Shop Storage & Economy Invariants:** Wallet, inventory, equipped loadouts (`gameSlug → slot → skinId`), and transaction ledger live in `server/src/shop/shopService.js` (tables `shop_users`, `shop_ledger` in `server/data/tuban.sqlite`, gitignored). Character skins use one slot per captain: `character:<captainId>` — NEVER mix shop state into `gameEngine.js`. Enforce server-authoritative pricing, non-negative wallet balances, idempotent ownership, and strict equip validation.
   - **Runtime Application:** Frontend applies equipped skins via `web-preview/themes/skin-engine.js` (`applyGameSkins`, `previewSkinOnElement`, `resolveSkinnedAsset`) plugged into `theme-manager.js` and `assets-registry.js`.
   - **Hub screens (Nhiệm vụ, Xếp hạng, Bạn bè, Hướng dẫn, Cài đặt, Cửa hàng):** build only from `web-preview/features/page-kit.js` + `web-preview/themes/pages.css`, colours only through `--pg-*` (edited in Studio → Bộ khung giao diện, stored in `shared/data/hub/ui.json`). Quests, achievements, tiers and guide text live in `shared/data/hub/*.json`; to add a field, add it to `server/src/content/hubSchema.js` and Studio shows its input automatically. In guide text write `{card:id}`, `{captain:id}`, `{role:id}`, never the name.
   - **The board game cabinet is the reference** ("Tủ hộp board game" in the lobby). Every hub screen follows it:
     - *Frame:* one wooden frame per group, `cabinet([tier, tier])`. Never frame each section; tiers are separated by the shelf beam (`BEAM`).
     - *Lettering:* screen and tier names use `.pg-carve` (engraved gold, uppercase, `--font-carved`). Names of people, games and cards use `--font-heading`. Sentences and buttons use `--font-body`.
     - *Tier head:* engraved name + wooden count pill, `panel({ title, count, unit })`.
     - *Interior:* dark navy, warm light from the top, no wood texture behind text.
     - *Objects:* boxes, coins and podiums stand on the beam with a ground shadow (`boxItem()`); do not put each one in its own tile.
     - *Buttons:* one gold button per tier for the thing to do now (`kind: 'main'`), wood for the rest, dark capsule for small actions inside a row (`kind: 'chip'`), wooden pills for choosing (`tabs()`).
   - **UX order:** what the player can do now comes first, then what is in progress, then what is finished. Lists longer than about 7 rows collapse.
   - **Settings and other dialogs** open in one tap as one panel in the middle of the screen with the page dimmed behind it (`sheet()`). Split into tabs with `bar` so nothing scrolls: name on the left, control on the right, at most 4 rows per tab.
   - **Materials** come from `--pg-carve`, `--pg-frame`, `--pg-frame-main`, `--pg-beam`, `--pg-head`, `--pg-btn-main`, `--pg-btn` (values are the `--mat-*` tokens, chosen in Studio).
   - **Bạn bè, Chat, Hòm thư, Cài đặt** are sections of one panel, `web-preview/features/desk.js`, opened from the lobby rail and the waiting room with `data-dock="friends|chat|inbox|settings"`. Its size is fixed so switching sections never moves it. Never bring back small popovers anchored to the bottom or a corner. Add a section by adding one line to `sections` in `app.js`. Settings is grouped by heading, not by a second row of tabs.
   - **The hub belongs to every game.** Shared screens (lobby, ranking, shop, missions, friends) use neutral words and art. Pirate words, ships and compasses appear only in Loạn Biển's own stage, page, shop and table.
     - *Lobby:* `web-preview/features/lobby.js` + `themes/lobby.css`. One stage for the chosen game, the game shelf under it, then "Bàn đang mở" and "Hôm nay". Active event slides in `banners.json` show as a row in "Hôm nay".
     - *Shelf:* `web-preview/features/games.js`, shared by the lobby and ranking. Only the stage, the podium and the chosen box take the game's colour (`--game`).
     - *Adding a game:* `games/<slug>/game.config.json` needs `name`, `tagline` (one short line), `categoryVi`, `accentColor`, player counts, and one box image. Optional stage art is a `game_spotlight` slide in `banners.json`. No lobby or ranking code changes.
     - *Scores are per game:* `user.ranks[gameId]`, read with `rankOf()` in `server/src/progression.js`. Tiers in `ranks.json` are shared by all games and keep neutral names.
   - **Voice:** headset and mic buttons come from `voiceButtons()`; any element with `data-voice-id="<playerId>"` shows the speaking mark by itself.
8. **Data Hygiene:** ZERO zombie/test data in `server/data/tuban.sqlite` (only the real owner account `congkhiem3009`). Never commit secrets (`.env`, `*.sqlite*`, `hub_db.json`, `shop_db.json`, `backups/`, `uploads/`, `.cloudflared`).
