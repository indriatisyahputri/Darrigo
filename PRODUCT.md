# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Full-stack local web app: React + Vite + Tailwind CSS frontend with Node.js + Express backend and built-in `node:sqlite` database, plus a live/refreshable price-check sync endpoint backed by authoritative source metadata and full manual editing.

## Users

Indonesian families planning multi-day vacations together (starting with a Yogyakarta trip, expandable to other cities like Bandung, Bali, and Malang). They want a single structured workspace where they can browse destinations, inspect latest HTM prices, facilities, and photos, compare available train tickets by origin and class, plan hotels, dining, and daily route schedules, and edit every budget line so the vacation runs smoothly without wasted time or surprise costs.

## Product Purpose

Help families turn scattered travel research into a clear, realistic, fully editable trip plan ("Rencana 1 — Tour Jogja" and future plans for other cities) combining:
- A destination catalog with clickable details (latest HTM weekday/weekend/child/foreigner, facilities, opening hours, recommended duration, zone, photo, and price source/last-updated timestamp).
- Train ticket selector across origin cities (primary: Jakarta Gambir / Pasar Senen -> Yogyakarta Tugu / Lempuyangan; expandable to Bandung, Surabaya, etc.) showing available train names, classes, schedules, and dynamic price tiers.
- Structured daily route & itinerary planner grouping destinations by geographic zone alongside recommended family dining spots and hotels.
- Full budget planner covering trains, GoCar/GrabCar/rental transport, hotels, HTM tickets, food, parking, and miscellaneous items, with internet-grounded estimates that are 100% user-editable and recalculated automatically as selections or family headcount change.
- Price freshness mechanism: one-click live price check / refresh queue showing source links, last verified date, update status, and manual price override history (plus an optional live web-check helper on the backend).

## Positioning

A structured Indonesian family trip workbench that connects destination selection, train ticket choice, hotel & culinary picks, geographic daily routing, and live-editable budgeting in one place — instead of juggling spreadsheets, notes apps, and scattered ticket screenshots.

## Operating Context

Used on desktop/laptop (and checked on mobile while traveling) in warm indoor/home daylight or evening family-planning sessions. Amounts are in Indonesian Rupiah (`Rp`), dates and labels in Bahasa Indonesia. Users switch easily between catalog exploration, train/hotel/dining comparison, day-by-day route scheduling, and the live budget breakdown.

## Capabilities and Constraints

- Local-first persistence via SQLite (`node:sqlite`) on the Node/Express backend; all edits survive page reload.
- Full CRUD for trips ("Rencana 1: Tour Jogja" pre-populated completely; ability to create new plans for Bandung, Bali, Malang, etc., from starter city presets or blank).
- Click any destination to open a rich detail drawer/panel with photo, HTM breakdown (weekday/weekend/child), facilities, opening hours, tips, route zone, and quick "Tambah ke Jadwal Hari X" action.
- Multi-origin train ticket catalog (Jakarta Gambir/Pasar Senen, Bandung, Surabaya -> Yogyakarta Tugu/Lempuyangan; plus city-appropriate routes for other plans) with selectable outbound & return train classes and instant budget reflection.
- Structured hotel & family dining pickers integrated directly into the trip and budget.
- Daily route itinerary with morning/afternoon/evening slots, zone grouping to avoid backtracking, travel time/GoCar estimate per leg, and reordering (move up/down or move between days).
- Price update system: each HTM, train ticket, transport rate, hotel, and dining item records `sourceName`, `sourceUrl`, `lastUpdated`, `verifiedDate`, and supports one-click "Cek Pembaruan Harga" (fetching live reachable endpoints when configured / reconciling verified price snapshots + letting users paste or enter updated prices with history log) without fabricating fake live scrapes.
- All prices clearly distinguish internet-estimated reference values vs. user-overridden custom values (with a "Reset ke Estimasi" button).

## Evidence on Hand

- Real 2025–2026 internet-researched pricing collected via web search for: Candi Prambanan, Candi Borobudur, HeHa Ocean View, Obelix Sea View, Gembira Loka Zoo, Keraton Yogyakarta, Taman Sari, Tebing Breksi, Lava Tour Merapi, Candi Ratu Boko, Museum Ullen Sentalu, Hutan Pinus Mangunan, Sindu Kusuma Edupark, Malioboro, Pantai Parangtritis/Indrayanti; KAI trains (Taksaka, Argo Lawu, Fajar Utama Yogyakarta, Bogowonto, Progo, Gaya Baru Malam Selatan, Lodaya, Malabar, Argo Wilis, Sancaka, Pasundan); Jogja rental cars & GoCar/GrabCar rates; Jogja family hotels (Neo Malioboro, Dafam Fortuna, KHAS Malioboro, Novotel Suites, Royal Malioboro, eL Hotel, Hotel Tentrem, The Phoenix); Jogja family restaurants (Gudeg Yu Djum, Mangut Lele Mbah Marto, Bakmi Jawa Mbah Gito, House of Raminten, Jejamuran, Warung Kopi Klothok).
- Local high-resolution generated photography for key Jogja destinations, hotels, dining, and cover scenes saved in `public/assets/images/` (generated during build).
- No real-time commercial KAI/Traveloka/Gojek private booking API key is connected; live refresh endpoint checks configured official/public URLs where reachable and records honest freshness status & update notes so users never mistake cached estimates for live seat checkout.

## Product Principles

1. **Zero wasted trip time:** Group daily routes by geographic zone (Pusat/Keraton, Timur/Prambanan-Breksi, Utara/Merapi-Kaliurang, Barat/Borobudur, Selatan/Gunungkidul-Bantul) with realistic pacing for families.
2. **Transparent, editable money:** Every Rupiah estimate shows where it came from, scales with adults/children/nights, can be edited inline, and clearly marks custom overrides vs reference estimates.
3. **Always fresh, never deceptive:** Track price update timestamps and source links per item; clearly label estimates vs manually verified updates vs live fetch status.
4. **Structured browsing before choosing:** Clickable cards and detail drawers show photo, HTM tiers, facilities, hours, and family-suitability before adding to a day plan.
5. **Expandable beyond Jogja:** Keep the data model city-agnostic so adding "Rencana 2: Bandung" or "Rencana 3: Bali" reuses the exact same planner engine.

## Accessibility & Inclusion

- Clear Bahasa Indonesia labels, readable high-contrast typography (≥4.5:1), tabular numerals for all Rupiah figures and schedules, keyboard-accessible drawers/dialogs, and responsive layout for desktop planning and phone viewing on the road.
