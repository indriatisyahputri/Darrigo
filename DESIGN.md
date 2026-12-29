# Design System — RencanaLibur (Warm Brown & Illustrated Map Edition)

Updated to honor the user's explicit request for a simpler step-by-step flow, a warm brown palette paired with matching earth tones, and an illustrated parchment map inspired by the user's reference image.

## Direction & Visual World

**Illustrated Family Travel Atlas** — a calm, simple 6-step guided planner in **Operate** mode.

1. **Rencana** — choose or create a tour plan, origin, dates, days, headcount, Weekday/Weekend mode, and budget cap.
2. **Transport** — simple checkboxes for GoCar Titik A → Stasiun, Train tickets (KAI options & fares), and local car rental/GoCar packages.
3. **Peta Wisata** — interactive illustrated parchment map with bespoke miniature SVG landmarks, street/zone artwork, compass rose, hover cards (photo + HTM + facilities), and click-to-select/cancel.
4. **Peta Hotel** — same illustrated map grammar for family hotels around Stasiun Tugu & Malioboro.
5. **Peta Makan** — same illustrated map grammar for recommended family dining spots.
6. **Total Budget** — automatic categorized expense summary with inline `Edit`, `Ganti`, and `Batal` controls plus automatic daily route schedule.

## Color Tokens (`src/index.css`)

| Role | Token | Value |
|---|---|---|
| Parchment Canvas | `--color-canvas` | `#f4ece0` |
| Map Ground | `--color-map-ground` | `#faf3e3` |
| Surface Card | `--color-surface` | `#fffcf7` |
| Secondary Sand | `--color-sand` | `#efe4d2` |
| Border Tan | `--color-line` | `#d8c7ae` |
| Strong Tan | `--color-line-strong` | `#bca483` |
| Primary Espresso Brown | `--color-brown` | `#563522` |
| Hover Espresso | `--color-brown-hover` | `#3f2617` |
| Deep Ink | `--color-ink` | `#2b1b12` |
| Warm Teak / Soga | `--color-soga` / `--color-soga-ink` | `#9a5a2a` / `#7d451b` |
| Sage Leaf (Selected / Parks) | `--color-sage` / `--color-sage-soft` | `#3e6247` / `#e6efe2` |
| Gold Accent | `--color-gold` | `#a97b1e` |
| Danger (Cancel / Delete) | `--color-danger` | `#9e2a2b` |

## Typography & Assets

- Single family: `Onest` with `.num-tabular` (`font-variant-numeric: tabular-nums`) for all Rupiah figures and schedules.
- Icons: `lucide-react` for UI controls; bespoke flat warm-toned SVG landmark art (`src/components/IllustratedMapIcons.tsx`) for map pins.
- Authentic destination, hotel, and culinary photography stored locally under `public/assets/images/` (provenance recorded in `public/assets/images/PROVENANCE.md`).
