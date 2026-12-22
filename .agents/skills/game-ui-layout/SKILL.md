---
name: game-ui-layout
description: Apply studio-grade game UI/UX color harmony (60-30-10 rule), value separation (greyscale squint test), figure-ground contrast, responsive anchors, safe-area insets, and portrait 9:16 thumb-zone ergonomics for Tụ Bàn and Loạn Biển.
---

# Game UI Layout & Color Hierarchy (`Tụ Bàn` Studio Standard)

## 1. Color Harmony: 60–30–10 Rule
Never smear the same busy texture or mid-tone brown across background, frames, and buttons.
- **60% Dominant Ground (Nền):** Cool, deep, low-contrast value (`L*` low, low chroma). Calms the eye so content stands out.
- **30% Structural Surface (Khung & Thẻ):** Calm matte material (oiled walnut, dark slate, parchment card well) with clean spacing to group UI.
- **10% Interactive Figure / Accent (Nút & CTA):** High value/contrast pop reserved **strictly** for primary actions, active states, and urgent badges.

## 2. Value Separation & Greyscale Test (Mandatory)
Before showing any palette or UI mockup:
- Convert mental/rendered preview to **greyscale**.
- If buttons, frames, and background melt into the same grey band, **REJECT and adjust lightness** until interactive elements jump off the screen in `< 0.2s`.
- Never rely on hue alone (colorblind safe: pair with shape, icon, or outline contrast).

## 3. Portrait 9:16 Ergonomics (Fitts's Law)
- **Top Zone (Header):** Compact status (back, room code, audio/settings) — low visual weight.
- **Center Zone (Hero Stage):** Board/table/deck showcase — highest atmospheric focus.
- **Bottom Zone (Thumb Zone):** Primary CTA (`min-height: 48–64px`) & horizontal strips within natural thumb reach.
- Always use fluid units (`clamp()`, `dvh`, `env(safe-area-inset-*)`), `touch-action: manipulation`, and GPU-only transitions (`transform`, `opacity`).

## 4. Material Authenticity
- For organic materials (real wood grain, aged brass, cloth, painted portraits), **do NOT fake them with sloppy raw code fills** — route through **`generate2dsprite` / `generate2dmap` (`image-generator` or configured API key)**. If no image route/quota exists, report the exact limitation transparently first.
