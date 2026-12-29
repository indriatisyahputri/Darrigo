---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["src/App.tsx"]
---

# Surface Brief — RencanaLibur Family Vacation Planner

## Scope & Mode

- Primary surface: Full-stack web application (`index.html`, `src/`)
- Visitor mode: **Operate**

## Audience, Job & Constraints

- Audience: Indonesian families planning multi-day vacations together (starting with Rencana 1: Tour Jogja, expandable to Bandung, Bali, Malang, or custom plans).
- Job: Browse destinations with clickable HTM/facilities/photos, compare train ticket options by origin city and class, organize hotels, family dining, and non-backtracking daily route schedules, edit every Rupiah budget line, and check/refresh price freshness.
- Constraints: Bahasa Indonesia copy, Rupiah (`Rp`) tabular figures, local SQLite persistence (`node:sqlite`), zero fake private live-API claims, clear distinction between internet-referenced estimates, manual overrides, and live refresh status.

## Direction contract

- **THESIS:** RencanaLibur refuses the dark travel-hype landing page and the cluttered nested-card spreadsheet dashboard; it works as a crisp daylight **Cartographic Trip Workbench** where every choice — destination, train class, hotel, restaurant, day slot, and editable Rupiah line — stays visibly wired to the family's live total and geographic route.
- **OWN-WORLD:** Light stone-porcelain ground (`#F5F6F4`), flat white working sheets (`#FFFFFF`) separated by `1px` hairline seams (`#DCE1DD`), deep slate-pine ink (`#132623`), Keraton pine-teal primary (`#0E5A50`), restrained soga-amber (`#A95A0C` / `#FEF5EA`) for wayfinding highlights and price-update states, semantic freshness indicators (solid verified, dashed estimated, blue-slate manual override), and `Onest` with `tabular-nums` everywhere. Zero shadows on flat sheets, zero gradients, zero emoji icons (Lucide icons only).
- **STORY:** Families open directly onto **Rencana 1 — Tour Jogja**, immediately see the live family budget breakdown and daily route structure across Jogja's zones, click any destination to inspect its photo, HTM tiers, facilities, and hours before adding it to a day, pick outbound/return KAI train tickets from Jakarta (or Bandung/Surabaya), compare hotels and kuliner, edit any price inline, and run price-freshness checks with clear source timestamps.
- **FIRST VIEWPORT:** Persistent compact left navigation rail (`RencanaLibur`, trip switcher for Rencana 1 Tour Jogja + Buat Rencana Baru, primary tabs: Ringkasan, Destinasi, Tiket Kereta, Jadwal & Rute, Hotel & Kuliner, Budget, Update Harga) plus a clean top context bar showing the active trip, editable family headcount/days/date selector, live total budget in tabular Rupiah, and quick "Cek Update Harga" action. Below opens directly onto the working Overview workspace: a geographic zone route schematic paired with the compact day-by-day summary, budget allocation ledger, selected train ticket strip, and quick-access Jogja destination cards with real photography.
- **FORM:** Candidate 3 (Cartographic Trip Workbench), ordered 3 of 7 grounded directions, seed key `7f073942`. Raised by declined/competitive challengers: crisp transit wayfinding edge labels & station codes (Schiphol signage), daily duration overflow tracking (cassette J-card), `1px` hairline workspace divisions with isolated destructive controls (developer console), ranked zone-dot route schematic (star atlas), and line-style price-freshness semantics (emission-line rail).
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Unresolved Decisions

- None blocking; starter city presets for Bandung and Bali allow creating additional trips immediately with zero empty dead-ends.
