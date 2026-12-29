import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';
import {
  CITIES,
  DESTINATIONS,
  DINING_SPOTS,
  HOTELS,
  TRAIN_TICKETS,
  TRANSPORT_OPTIONS,
} from './seedData.js';
import { EXTRA_JOGJA_DESTINATIONS } from './extraJogjaDestinations.js';
import { EXTRA_JOGJA_HOTELS } from './extraJogjaHotels.js';
import { EXTRA_JOGJA_DINING } from './extraJogjaDining.js';
import { logEvent } from './logger.js';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dir = path.dirname(config.dbPath);
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(config.dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  runMigrations(db);
  seedDatabaseIfNeeded(db);
  dbInstance = db;
  logEvent('info', 'db_initialized', { dbPath: config.dbPath });
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      province TEXT NOT NULL,
      code TEXT NOT NULL,
      station_name TEXT NOT NULL,
      station_code TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      summary TEXT NOT NULL,
      zones_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS destinations (
      id TEXT PRIMARY KEY,
      city_id TEXT NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      zone TEXT NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT NOT NULL,
      short_desc TEXT NOT NULL,
      description TEXT NOT NULL,
      address TEXT NOT NULL,
      open_hours TEXT NOT NULL,
      recommended_duration_min INTEGER NOT NULL,
      family_score INTEGER NOT NULL,
      facilities_json TEXT NOT NULL,
      tips_json TEXT NOT NULL,
      htm_weekday INTEGER NOT NULL,
      htm_weekend INTEGER NOT NULL,
      htm_child_weekday INTEGER NOT NULL,
      htm_child_weekend INTEGER NOT NULL,
      htm_foreigner INTEGER NOT NULL,
      parking_car INTEGER NOT NULL,
      pricing_unit TEXT NOT NULL,
      price_notes TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      price_status TEXT NOT NULL DEFAULT 'verified',
      last_verified_at TEXT NOT NULL,
      map_x REAL NOT NULL DEFAULT 50,
      map_y REAL NOT NULL DEFAULT 50,
      FOREIGN KEY (city_id) REFERENCES cities(id)
    );

    CREATE TABLE IF NOT EXISTS train_tickets (
      id TEXT PRIMARY KEY,
      origin_city TEXT NOT NULL,
      origin_station TEXT NOT NULL,
      origin_code TEXT NOT NULL,
      dest_city_id TEXT NOT NULL,
      dest_station TEXT NOT NULL,
      dest_code TEXT NOT NULL,
      train_name TEXT NOT NULL,
      train_class TEXT NOT NULL,
      depart_time TEXT NOT NULL,
      arrive_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      price_min INTEGER NOT NULL,
      price_max INTEGER NOT NULL,
      default_price INTEGER NOT NULL,
      facilities_json TEXT NOT NULL,
      notes TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      price_status TEXT NOT NULL DEFAULT 'verified',
      last_verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hotels (
      id TEXT PRIMARY KEY,
      city_id TEXT NOT NULL,
      name TEXT NOT NULL,
      stars INTEGER NOT NULL,
      area TEXT NOT NULL,
      zone TEXT NOT NULL,
      price_per_night INTEGER NOT NULL,
      price_range_label TEXT NOT NULL,
      family_highlights_json TEXT NOT NULL,
      breakfast_included INTEGER NOT NULL,
      distance_note TEXT NOT NULL,
      image_url TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      last_verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dining_spots (
      id TEXT PRIMARY KEY,
      city_id TEXT NOT NULL,
      name TEXT NOT NULL,
      zone TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      avg_price_per_person INTEGER NOT NULL,
      price_range_label TEXT NOT NULL,
      signature_dishes_json TEXT NOT NULL,
      open_hours TEXT NOT NULL,
      family_tips TEXT NOT NULL,
      image_url TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      last_verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transport_options (
      id TEXT PRIMARY KEY,
      city_id TEXT NOT NULL,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      unit_type TEXT NOT NULL,
      unit_label TEXT NOT NULL,
      default_price INTEGER NOT NULL,
      price_range_label TEXT NOT NULL,
      includes_json TEXT NOT NULL,
      excludes_json TEXT NOT NULL,
      recommended_for TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      last_verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      city_id TEXT NOT NULL,
      origin_city TEXT NOT NULL,
      start_date TEXT NOT NULL,
      days_count INTEGER NOT NULL,
      nights_count INTEGER NOT NULL,
      adults INTEGER NOT NULL,
      children INTEGER NOT NULL,
      is_weekend_pricing INTEGER NOT NULL DEFAULT 0,
      budget_cap INTEGER NOT NULL DEFAULT 15000000,
      outbound_train_id TEXT,
      return_train_id TEXT,
      hotel_id TEXT,
      hotel_rooms INTEGER NOT NULL DEFAULT 1,
      transport_option_id TEXT,
      transport_days INTEGER,
      use_gocar_station INTEGER NOT NULL DEFAULT 1,
      gocar_origin_label TEXT NOT NULL DEFAULT 'Rumah (Jakarta)',
      gocar_station_price INTEGER NOT NULL DEFAULT 110000,
      gocar_station_roundtrip INTEGER NOT NULL DEFAULT 1,
      use_train INTEGER NOT NULL DEFAULT 1,
      use_car_rental INTEGER NOT NULL DEFAULT 1,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (city_id) REFERENCES cities(id)
    );

    CREATE TABLE IF NOT EXISTS trip_itinerary_items (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL,
      day_number INTEGER NOT NULL,
      slot TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      item_type TEXT NOT NULL,
      ref_id TEXT,
      title TEXT NOT NULL,
      zone TEXT NOT NULL,
      start_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 90,
      estimated_transport_cost INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS budget_overrides (
      trip_id TEXT NOT NULL,
      line_key TEXT NOT NULL,
      override_unit_price INTEGER,
      override_qty REAL,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (trip_id, line_key),
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS budget_custom_items (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      qty REAL NOT NULL DEFAULT 1,
      unit_label TEXT NOT NULL DEFAULT 'paket',
      unit_price INTEGER NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trip_hotel_nights (
      trip_id TEXT NOT NULL,
      night_number INTEGER NOT NULL,
      hotel_id TEXT NOT NULL,
      rooms INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (trip_id, night_number),
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trip_schedule_checkins (
      trip_id TEXT NOT NULL,
      stop_key TEXT NOT NULL,
      checked_at TEXT NOT NULL,
      PRIMARY KEY (trip_id, stop_key),
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS price_history (
      id TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      entity_name TEXT NOT NULL,
      field_name TEXT NOT NULL,
      old_price INTEGER NOT NULL,
      new_price INTEGER NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      check_mode TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Safe additive migrations for existing databases
  const tripCols = db.prepare('PRAGMA table_info(trips)').all() as unknown as { name: string }[];
  const colNames = new Set(tripCols.map((c) => c.name));
  const addIfMissing: [string, string][] = [
    ['transport_days', 'INTEGER'],
    ['use_gocar_station', 'INTEGER NOT NULL DEFAULT 1'],
    ['gocar_origin_label', "TEXT NOT NULL DEFAULT 'Rumah (Jakarta)'"],
    ['gocar_station_price', 'INTEGER NOT NULL DEFAULT 110000'],
    ['gocar_station_roundtrip', 'INTEGER NOT NULL DEFAULT 1'],
    ['use_train', 'INTEGER NOT NULL DEFAULT 1'],
    ['use_car_rental', 'INTEGER NOT NULL DEFAULT 1'],
  ];
  for (const [name, ddl] of addIfMissing) {
    if (!colNames.has(name)) {
      db.exec(`ALTER TABLE trips ADD COLUMN ${name} ${ddl};`);
    }
  }
}

function seedDatabaseIfNeeded(db: DatabaseSync): void {
  const existingCities = db.prepare('SELECT COUNT(*) AS cnt FROM cities').get() as { cnt: number };
  if (existingCities.cnt === 0) {
    const insertCity = db.prepare(`
      INSERT INTO cities (id, name, province, code, station_name, station_code, cover_image, summary, zones_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of CITIES) {
      insertCity.run(c.id, c.name, c.province, c.code, c.stationName, c.stationCode, c.coverImage, c.summary, JSON.stringify(c.zones));
    }

    const insertDest = db.prepare(`
      INSERT INTO destinations (
        id, city_id, name, slug, zone, category, image_url, short_desc, description,
        address, open_hours, recommended_duration_min, family_score, facilities_json, tips_json,
        htm_weekday, htm_weekend, htm_child_weekday, htm_child_weekend, htm_foreigner, parking_car,
        pricing_unit, price_notes, source_name, source_url, price_status, last_verified_at, map_x, map_y
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DESTINATIONS) {
      insertDest.run(
        d.id, d.cityId, d.name, d.slug, d.zone, d.category, d.imageUrl, d.shortDesc, d.description,
        d.address, d.openHours, d.recommendedDurationMin, d.familyScore, JSON.stringify(d.facilities), JSON.stringify(d.tips),
        d.htmWeekday, d.htmWeekend, d.htmChildWeekday, d.htmChildWeekend, d.htmForeigner, d.parkingCar,
        d.pricingUnit, d.priceNotes, d.sourceName, d.sourceUrl, d.priceStatus, d.lastVerifiedAt, d.mapX, d.mapY,
      );
    }

    const insertTrain = db.prepare(`
      INSERT INTO train_tickets (
        id, origin_city, origin_station, origin_code, dest_city_id, dest_station, dest_code,
        train_name, train_class, depart_time, arrive_time, duration_min, price_min, price_max, default_price,
        facilities_json, notes, source_name, source_url, price_status, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of TRAIN_TICKETS) {
      insertTrain.run(
        t.id, t.originCity, t.originStation, t.originCode, t.destCityId, t.destStation, t.destCode,
        t.trainName, t.trainClass, t.departTime, t.arriveTime, t.durationMin, t.priceMin, t.priceMax, t.defaultPrice,
        JSON.stringify(t.facilities), t.notes, t.sourceName, t.sourceUrl, t.priceStatus, t.lastVerifiedAt,
      );
    }

    const insertHotel = db.prepare(`
      INSERT INTO hotels (
        id, city_id, name, stars, area, zone, price_per_night, price_range_label,
        family_highlights_json, breakfast_included, distance_note, image_url, source_name, source_url, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const h of HOTELS) {
      insertHotel.run(
        h.id, h.cityId, h.name, h.stars, h.area, h.zone, h.pricePerNight, h.priceRangeLabel,
        JSON.stringify(h.familyHighlights), h.breakfastIncluded ? 1 : 0, h.distanceNote, h.imageUrl,
        h.sourceName, h.sourceUrl, h.lastVerifiedAt,
      );
    }

    const insertDining = db.prepare(`
      INSERT INTO dining_spots (
        id, city_id, name, zone, cuisine, avg_price_per_person, price_range_label,
        signature_dishes_json, open_hours, family_tips, image_url, source_name, source_url, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of DINING_SPOTS) {
      insertDining.run(
        d.id, d.cityId, d.name, d.zone, d.cuisine, d.avgPricePerPerson, d.priceRangeLabel,
        JSON.stringify(d.signatureDishes), d.openHours, d.familyTips, d.imageUrl,
        d.sourceName, d.sourceUrl, d.lastVerifiedAt,
      );
    }

    const insertTransport = db.prepare(`
      INSERT INTO transport_options (
        id, city_id, name, provider, unit_type, unit_label, default_price, price_range_label,
        includes_json, excludes_json, recommended_for, source_name, source_url, last_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const tr of TRANSPORT_OPTIONS) {
      insertTransport.run(
        tr.id, tr.cityId, tr.name, tr.provider, tr.unitType, tr.unitLabel, tr.defaultPrice, tr.priceRangeLabel,
        JSON.stringify(tr.includes), JSON.stringify(tr.excludes), tr.recommendedFor,
        tr.sourceName, tr.sourceUrl, tr.lastVerifiedAt,
      );
    }
  }

  // Idempotent destination sync: ensures all 60+ Jogja spots exist even on pre-existing databases
  const insertDestIfMissing = db.prepare(`
    INSERT OR IGNORE INTO destinations (
      id, city_id, name, slug, zone, category, image_url, short_desc, description,
      address, open_hours, recommended_duration_min, family_score, facilities_json, tips_json,
      htm_weekday, htm_weekend, htm_child_weekday, htm_child_weekend, htm_foreigner, parking_car,
      pricing_unit, price_notes, source_name, source_url, price_status, last_verified_at, map_x, map_y
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const d of [...DESTINATIONS, ...EXTRA_JOGJA_DESTINATIONS]) {
    insertDestIfMissing.run(
      d.id, d.cityId, d.name, d.slug, d.zone, d.category, d.imageUrl, d.shortDesc, d.description,
      d.address, d.openHours, d.recommendedDurationMin, d.familyScore, JSON.stringify(d.facilities), JSON.stringify(d.tips),
      d.htmWeekday, d.htmWeekend, d.htmChildWeekday, d.htmChildWeekend, d.htmForeigner, d.parkingCar,
      d.pricingUnit, d.priceNotes, d.sourceName, d.sourceUrl, d.priceStatus, d.lastVerifiedAt, d.mapX, d.mapY,
    );
  }

  // Idempotent hotel sync: ensures all 31 Jogja hotels exist even on pre-existing databases
  const insertHotelIfMissing = db.prepare(`
    INSERT OR IGNORE INTO hotels (
      id, city_id, name, stars, area, zone, price_per_night, price_range_label,
      family_highlights_json, breakfast_included, distance_note, image_url, source_name, source_url, last_verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const h of [...HOTELS, ...EXTRA_JOGJA_HOTELS]) {
    insertHotelIfMissing.run(
      h.id, h.cityId, h.name, h.stars, h.area, h.zone, h.pricePerNight, h.priceRangeLabel,
      JSON.stringify(h.familyHighlights), h.breakfastIncluded ? 1 : 0, h.distanceNote, h.imageUrl,
      h.sourceName, h.sourceUrl, h.lastVerifiedAt,
    );
  }

  // Idempotent dining sync: ensures all 31 Jogja dining spots exist even on pre-existing databases
  const insertDiningIfMissing = db.prepare(`
    INSERT OR IGNORE INTO dining_spots (
      id, city_id, name, zone, cuisine, avg_price_per_person, price_range_label,
      signature_dishes_json, open_hours, family_tips, image_url, source_name, source_url, last_verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const d of [...DINING_SPOTS, ...EXTRA_JOGJA_DINING]) {
    insertDiningIfMissing.run(
      d.id, d.cityId, d.name, d.zone, d.cuisine, d.avgPricePerPerson, d.priceRangeLabel,
      JSON.stringify(d.signatureDishes), d.openHours, d.familyTips, d.imageUrl,
      d.sourceName, d.sourceUrl, d.lastVerifiedAt,
    );
  }

  const existingTrips = db.prepare('SELECT COUNT(*) AS cnt FROM trips').get() as { cnt: number };
  if (existingTrips.cnt === 0) {
    const now = new Date().toISOString();
    const tripId = 'trip-jogja-1';
    db.prepare(`
      INSERT INTO trips (
        id, title, city_id, origin_city, start_date, days_count, nights_count,
        adults, children, is_weekend_pricing, budget_cap, outbound_train_id, return_train_id,
        hotel_id, hotel_rooms, transport_option_id, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      tripId,
      'Rencana 1 — Tour Jogja Keluarga',
      'yogyakarta',
      'Jakarta',
      '2027-01-14',
      4,
      3,
      2,
      2,
      0,
      14000000,
      'train-jkt-fajar-eko',
      'train-jkt-taksaka-malam',
      'hotel-el-malioboro',
      1,
      'trans-mpv-allin',
      'Rute disusun per zona geografis (Pusat → Timur → Utara → Selatan/Santai) supaya tidak bolak-balik di jalan dan nyaman untuk anak-anak.',
      now,
      now,
    );

    const insertItin = db.prepare(`
      INSERT INTO trip_itinerary_items (
        id, trip_id, day_number, slot, sort_order, item_type, ref_id, title,
        zone, start_time, duration_min, estimated_transport_cost, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedStops: [string, number, string, number, string, string | null, string, string, string, number, number, string][] = [
      // Hari 1 — Pusat & Keraton
      ['it-1', 1, 'siang', 1, 'custom', null, 'Tiba di Stasiun Tugu & Check-in Hotel', 'pusat', '14:40', 60, 35000, 'Pakai GoCar dari Stasiun Tugu ke eL Hotel Malioboro (±10 menit).'],
      ['it-2', 1, 'sore', 2, 'destination', 'dest-keraton', 'Keraton Yogyakarta', 'pusat', '15:45', 75, 25000, 'Jika tiba lebih awal di hari lain, perhatikan jadwal tutup Senin.'],
      ['it-3', 1, 'sore', 3, 'destination', 'dest-taman-sari', 'Taman Sari', 'pusat', '17:00', 60, 20000, 'Hanya 10 menit dari Keraton naik GoCar atau becak wisata.'],
      ['it-4', 1, 'malam', 4, 'dining', 'dine-yu-djum', 'Gudeg Yu Djum Wijilan', 'pusat', '18:30', 60, 25000, 'Makan malam gudeg kering legendaris bersama keluarga.'],
      ['it-5', 1, 'malam', 5, 'destination', 'dest-malioboro', 'Jalan Malioboro & Titik Nol', 'pusat', '19:45', 90, 0, 'Jalan santai kembali ke hotel, lihat suasana malam & belanja batik.'],

      // Hari 2 — Timur (Prambanan – Breksi – Ratu Boko)
      ['it-6', 2, 'pagi', 1, 'destination', 'dest-prambanan', 'Candi Prambanan', 'timur', '08:00', 150, 0, 'Berangkat pagi dengan mobil sewa all-in agar sejuk & belum ramai.'],
      ['it-7', 2, 'siang', 2, 'dining', 'dine-abhayagiri', 'Abhayagiri Resto (View Prambanan)', 'timur', '12:00', 75, 0, 'Makan siang keluarga sambil menikmati view Prambanan dari bukit.'],
      ['it-8', 2, 'sore', 3, 'destination', 'dest-tebing-breksi', 'Tebing Breksi', 'timur', '14:00', 75, 0, 'Naik ke area tebing kapur berukir, satu jalur menuju Ratu Boko.'],
      ['it-9', 2, 'sore', 4, 'destination', 'dest-ratu-boko', 'Candi Ratu Boko', 'timur', '16:00', 90, 0, 'Nikmati golden hour & sunset terbaik di Jogja timur.'],
      ['it-10', 2, 'malam', 5, 'dining', 'dine-bakmi-mbah-gito', 'Bakmi Jowo Mbah Gito', 'timur', '18:30', 75, 0, 'Makan malam hangat bernuansa joglo kayu tradisional.'],

      // Hari 3 — Utara (Kaliurang & Merapi)
      ['it-11', 3, 'pagi', 1, 'dining', 'dine-kopi-klothok', 'Warung Kopi Klothok Pakem', 'utara', '07:15', 75, 0, 'Sarapan lodeh, telur krispi & pisang goreng sebelum antrean panjang.'],
      ['it-12', 3, 'pagi', 2, 'destination', 'dest-merapi', 'Lava Tour Merapi (Jeep)', 'utara', '09:00', 120, 0, '1 unit jeep muat hingga 4 orang — seru untuk anak & dewasa!'],
      ['it-13', 3, 'siang', 3, 'dining', 'dine-jejamuran', 'Resto Jejamuran Sleman', 'utara', '12:30', 75, 0, 'Makan siang olahan jamur edukatif, tempat duduk luas & ramah anak.'],
      ['it-14', 3, 'sore', 4, 'destination', 'dest-ullen-sentalu', 'Museum Ullen Sentalu', 'utara', '14:15', 90, 0, 'Tur berpemandu di tengah hutan sejuk Kaliurang (tutup hari Senin).'],
      ['it-15', 3, 'malam', 5, 'dining', 'dine-raminten', 'House of Raminten Kotabaru', 'pusat', '19:00', 75, 30000, 'Kembali ke kota untuk makan malam budaya Jawa & wedang uwuh.'],

      // Hari 4 — Santai Keluarga, Oleh-oleh & Pulang
      ['it-16', 4, 'pagi', 1, 'destination', 'dest-gembira-loka', 'Gembira Loka Zoo', 'pusat', '08:30', 150, 40000, 'Satwa aktif di pagi hari; gratis untuk anak <90cm.'],
      ['it-17', 4, 'siang', 2, 'dining', 'dine-tempo-gelato', 'Tempo Gelato Prawirotaman', 'pusat', '12:30', 45, 30000, 'Dessert gelato favorit anak-anak setelah check-out hotel.'],
      ['it-18', 4, 'sore', 3, 'custom', null, 'Belanja Oleh-oleh Bakpia Pathok', 'pusat', '14:30', 60, 25000, 'Mampir sentra bakpia & gudeg kaleng/besek dekat Malioboro.'],
      ['it-19', 4, 'malam', 4, 'custom', null, 'GoCar ke Stasiun Yogyakarta Tugu', 'pusat', '20:30', 45, 35000, 'Berangkat lebih awal sebelum KA Taksaka Malam (22:00 WIB).'],
    ];

    for (const row of seedStops) {
      insertItin.run(row[0], tripId, row[1], row[2], row[3], row[4], row[5], row[6], row[7], row[8], row[9], row[10], row[11]);
    }

    const insertCustom = db.prepare(`
      INSERT INTO budget_custom_items (id, trip_id, category, title, qty, unit_label, unit_price, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertCustom.run('cust-2', tripId, 'lainnya', 'Oleh-oleh Bakpia Pathok & Batik Keluarga', 1, 'paket', 650000, 'Opsional untuk keluarga besar & tetangga.', now);
    insertCustom.run('cust-3', tripId, 'lainnya', 'Jajan, Air Mineral, Kopi & Dana Darurat', 4, 'hari', 150000, 'Cadangan nyaman selama 4 hari di lokasi.', now);

    db.prepare(`
      INSERT INTO price_history (
        id, entity_type, entity_id, entity_name, field_name, old_price, new_price,
        source_name, source_url, check_mode, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'ph-seed-1',
      'destination',
      'dest-prambanan',
      'Candi Prambanan',
      'htm_weekday',
      50000,
      50000,
      'InJourney Destination Management',
      'https://ticket.injourneydestination.id/',
      'seed',
      'Snapshot referensi harga HTM 2025–2026 dari riset internet (weekday Rp50.000 / weekend Rp65.000).',
      now,
    );
    db.prepare(`
      INSERT INTO price_history (
        id, entity_type, entity_id, entity_name, field_name, old_price, new_price,
        source_name, source_url, check_mode, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'ph-seed-2',
      'destination',
      'dest-gembira-loka',
      'Gembira Loka Zoo',
      'htm_weekend',
      75000,
      85000,
      'Gembira Loka Zoo Official',
      'https://gembiralokazoo.com/',
      'seed',
      'Penyesuaian tarif terbaru: weekday Rp70.000, weekend & libur nasional Rp85.000.',
      now,
    );
  }
}
