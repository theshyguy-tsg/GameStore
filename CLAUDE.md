# CLAUDE.md — Tụ Bàn & Loạn Biển Studio Context

This repository (`c:\Users\congk\Downloads\gamestore`) is the unified monorepo for **`Tụ Bàn`** (a multi-game Vietnamese board-game store platform, targeting Web, iOS App Store, and Android CH Play) and its flagship game **`Loạn Biển`** (100% original *BANG!* ruleset adapted to a pirate naval theme).

---

> **Quy trình làm việc chung:** đọc [AGENTS.md](AGENTS.md) trước khi sửa. Thư mục này là bản đang chạy thật, nên làm trong chỗ riêng do `node scripts/workflow.mjs new` tạo.

## 1. Repository Architecture (Single Unified Monorepo)

- **`web-preview/`** — Live Web Hub & Tabletop Client (ES Modules, zero-build, served at `http://localhost:8080` → `https://loanbien.k3mdenz.site/`):
  - `app.js` — Main Hub shell (Sảnh, Profile, Waiting Room, Friends, Settings 60/90/120 FPS, Tabletop)
  - `assets-registry.js` — Central `Assets.*` Single Source of Truth (all JS image paths go here)
  - `assets/` — **THE ONLY** production image directory (`233` audited files):
    - `assets/platform/{brand,icons,hub,hub/buttons,hub/boxes,hub/currencies,hub/frames,hub/materials,guides}/`
    - `assets/games/<game-slug>/{table,cards/frames,cards/art,characters,expansions,hud,fx,roles,skins}/`
    - `assets/uploads/` *(gitignored — user-uploaded avatars)*
  - `games/loan-bien/` — Modular plugin folder (`config.js`, `combatFx.js` WAAPI GPU animations, `table-engine.js`)
  - `themes/` — `platform.tokens.css`, `typography.tokens.css`, `platform.unified.css`, `theme-manager.js`, `skin-engine.js`, and isolated per-game theme packs under `themes/games/<slug>/` (`theme.css`, `tabletop.css`, `guide.css`).
- **`studio/`** — Standalone local **Design & Asset Studio** (`studio/server.js`, port `8081`, serves `/assets` directly from `web-preview/assets/`). Ideal home or sibling for new custom Design Tools!
- **`server/`** — Live Node.js Hub & WebSocket Game Server:
  - `src/gameEngine.js` — Authoritative *BANG!* / Loạn Biển rules (80 base cards, 16 base captains, 11 expansions, Đô Đốc `+1` maxHp, interactive self-save, `lastSkillTrigger` events).
  - `src/roomManager.js` — Paced Bot AI (`1.55s` play / `1.35s` react), server-authoritative `turnTimer` (`30s` default + auto-discard), reconnect human takeover, action `actionId` deduplication.
  - `src/botAI.js` — Fair public-behavior deduction AI (`hostilityToMarshal`, zero hidden-role peeking).
  - `src/shop/shopService.js` — Isolated wallet (`Xu Vàng`, `Kim Cương Sapphire`), inventory & skin equip ledger.
  - `src/index.js` — HTTP/WS server with streaming static files, CORS allowlist, admin-gated `/api/logs` & `/api/simulate`.
- **`shared/data/`** & **`games/loan-bien/data/`** — Data-driven JSON catalogs:
  - `cards.json`, `characters.json`, `expansions.json`, `events.json`, `roles.json`, `legends.json`, `train.json`
  - `shared/data/hub/banners.json` (Event Banner CMS v3)
  - `shared/data/shop/{currencies.json, catalog.loan-bien.json, catalog.ma-soi.json}`
- **`backend-rust/`** & **`games/loan-bien/engine/`** — **FROZEN, do not run or edit.** Node.js in `server/` is the only game server (decided 2026-12-26). Bots for every game: `docs/MAY_CHOI.md`. Postgres migrations live in `database/`; `Dockerfile` builds the Node server.
- **`app/`** — Flutter / Dart native mobile client scaffold (`app/lib/`).
- **`scripts/audit-assets.js`** — Asset manifest generator & 404/budget validator.
- **`.agents/rules/studio-pipeline.md`** — Permanent studio ruleset (always read & obey!).
- **`docs/DESIGN_AND_ANIMATION_MEMORY.md`** — Detailed technical memory of how textures, 3D path-traced assets (`tools/render3d/`), procedural FX sheets (`tools/fx/sheets.py`), 9-slice CSS craft, liquid/carved text, and 60/90/120 FPS animations (`fx-stage.js`, `combatFx.js`, `patch.js`) are built and reused. Read before any UI/FX design or redesign!

---

## 2. Visual Art Direction & UI/UX Standards (Non-Negotiable)

1. **Aesthetic & Color System (60–30–10 + Value Separation):**
   - **60% Background / Calm Ground:** Deep dark slate-navy (`#0e1117`–`#141c28`) or matte dark moss felt (`#1e4232` for Loạn Biển tabletop).
   - **30% Architectural Framing:** Rich hand-painted dark walnut / oiled oak wood (`ui_mobile_dock_wood.webp`, `ui_sidebar_wood_plank.webp`, `ui_bar_wood_beam.webp`) + antique burnished brass trim & rivets (`ui_panel_brass_9s.webp`).
   - **10% Focal Accents:** Sunlit honey-gold (`#f3c86b`), royal crimson lacquer (`#c81e2b`), emerald online/heal (`#34d399`), sapphire gem (`#38bdf8`).
   - **Never** stretch portrait textures horizontally or put identical busy wood grain across background + frame + button simultaneously.
   - Lock `color-scheme: dark only` (prevent Mobile Force Dark inversion).
2. **Card & Character Style:**
   - High-craft **32-bit pixel / hand-painted Hearthstone-tavern hybrid**, crisp Vietnamese diacritics (full support for `Ă Â Đ Ê Ô Ơ Ư` and all tone marks), clean readability on 9:16 portrait mobile screens.
   - **Layout:** CSS Grid + `subgrid` + Container Queries (`@container`) + fluid sizes (`clamp()`), spacing from `--space-*`, `--radius-*`, `--tap` tokens, `--safe-*` insets. Flexbox only for a single small row. See `docs/DESIGN_AND_ANIMATION_MEMORY.md` §6b.
   - **Screen transitions:** one file per game in `web-preview/transitions/scenes/`, registered in `web-preview/transitions/catalog.js`.
3. **Asset Budget & Naming Rules:**
   - Large painterly UI/frames/plates (`> 128px`): **`.webp` ≤ 250 KB**.
   - Small crisp icons (`≤ 64px`): lossless **`.png`**.
   - Short sprite animations: **`.gif`** or spritesheet + JSON.
   - Filenames MUST be ASCII `snake_case` (no spaces, no Vietnamese accents in filenames).
   - Always run `node scripts/audit-assets.js` after adding/moving/renaming assets (must pass with `0` oversized, `0` invalid names, `0` legacy refs, `0` 404s).
4. **Zero-Hardcode Rule:**
   - Never hardcode card artwork paths, banner lists, or skin overrides in JS/CSS.
   - Always read/write JSON catalogs (`shared/data/...`), CSS custom properties (`--img-*` in `platform.tokens.css` or `themes/games/<slug>/theme.css`), and `Assets.*` in `assets-registry.js`.

---

## 3. Guidelines for Building Custom Design Tools

When asked to build or extend custom Design Tools (e.g., Card Designer, Typography & Vietnamese Font Styler, 9-Slice Frame Slicer/Previewer, Chroma-Key WebP Packer, Sprite/Portrait Composer, Theme/Skin Live Editor):

1. **Where to build:** Place standalone tools under `studio/` (extending `studio/server.js` on port `8081`) or `tools/<tool-name>/` — keep production runtime `web-preview/` clean and fast (60/90/120 FPS target).
2. **Live Integration:** Tools should read directly from `shared/data/` and `web-preview/assets/`, preview changes at real mobile (9:16) & desktop viewports, and export directly into the proper `web-preview/assets/...` subfolder in `.webp` (≤ 250 KB) + auto-trigger `scripts/audit-assets.js`.
3. **Export Cleanliness:** Every exported UI plate/icon/button must have 0% chroma-key halo/fringe, exact 9-slice metadata (if scalable), and ready-to-paste CSS/JSON snippet matching our token naming (`--img-*`).
4. **Data Hygiene & Security:** NEVER modify or commit `.env`, `server/data/hub_db.json`, `server/data/shop_db.json`, `web-preview/assets/uploads/`, or `.cloudflared`. Always verify JS changes with `node --check`.
