import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { NotFoundError } from '../../shared/errors.js';

export interface CityRow {
  id: string;
  name: string;
  province: string;
  code: string;
  station_name: string;
  station_code: string;
  cover_image: string;
  summary: string;
  zones_json: string;
}

export interface DestinationRow {
  id: string;
  city_id: string;
  name: string;
  slug: string;
  zone: string;
  category: string;
  image_url: string;
  short_desc: string;
  description: string;
  address: string;
  open_hours: string;
  recommended_duration_min: number;
  family_score: number;
  facilities_json: string;
  tips_json: string;
  htm_weekday: number;
  htm_weekend: number;
  htm_child_weekday: number;
  htm_child_weekend: number;
  htm_foreigner: number;
  parking_car: number;
  pricing_unit: 'per_person' | 'per_jeep_4' | 'free';
  price_notes: string;
  source_name: string;
  source_url: string;
  price_status: 'verified' | 'estimated' | 'override';
  last_verified_at: string;
  map_x: number;
  map_y: number;
}

export interface TrainRow {
  id: string;
  origin_city: string;
  origin_station: string;
  origin_code: string;
  dest_city_id: string;
  dest_station: string;
  dest_code: string;
  train_name: string;
  train_class: string;
  depart_time: string;
  arrive_time: string;
  duration_min: number;
  price_min: number;
  price_max: number;
  default_price: number;
  facilities_json: string;
  notes: string;
  source_name: string;
  source_url: string;
  price_status: string;
  last_verified_at: string;
}

export interface HotelRow {
  id: string;
  city_id: string;
  name: string;
  stars: number;
  area: string;
  zone: string;
  price_per_night: number;
  price_range_label: string;
  family_highlights_json: string;
  breakfast_included: number;
  distance_note: string;
  image_url: string;
  source_name: string;
  source_url: string;
  last_verified_at: string;
}

export interface DiningRow {
  id: string;
  city_id: string;
  name: string;
  zone: string;
  cuisine: string;
  avg_price_per_person: number;
  price_range_label: string;
  signature_dishes_json: string;
  open_hours: string;
  family_tips: string;
  image_url: string;
  source_name: string;
  source_url: string;
  last_verified_at: string;
}

export interface TransportRow {
  id: string;
  city_id: string;
  name: string;
  provider: string;
  unit_type: string;
  unit_label: string;
  default_price: number;
  price_range_label: string;
  includes_json: string;
  excludes_json: string;
  recommended_for: string;
  source_name: string;
  source_url: string;
  last_verified_at: string;
}

export class CatalogRepository {
  constructor(private readonly db: DatabaseSync) {}

  listCities() {
    return this.db.prepare('SELECT * FROM cities ORDER BY rowid').all() as unknown as CityRow[];
  }

  getCityById(id: string) {
    return this.db.prepare('SELECT * FROM cities WHERE id = ?').get(id) as unknown as CityRow | undefined;
  }

  listDestinations(filters: { cityId?: string; zone?: string; category?: string; search?: string }) {
    const clauses: string[] = [];
    const params: string[] = [];
    if (filters.cityId) {
      clauses.push('city_id = ?');
      params.push(filters.cityId);
    }
    if (filters.zone && filters.zone !== 'all') {
      clauses.push('zone = ?');
      params.push(filters.zone);
    }
    if (filters.category && filters.category !== 'all') {
      clauses.push('category = ?');
      params.push(filters.category);
    }
    if (filters.search) {
      clauses.push('(LOWER(name) LIKE ? OR LOWER(short_desc) LIKE ? OR LOWER(address) LIKE ?)');
      const term = `%${filters.search.toLowerCase()}%`;
      params.push(term, term, term);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.db
      .prepare(`SELECT * FROM destinations ${where} ORDER BY family_score DESC, name ASC`)
      .all(...params) as unknown as DestinationRow[];
  }

  getDestinationById(id: string) {
    return this.db.prepare('SELECT * FROM destinations WHERE id = ?').get(id) as unknown as DestinationRow | undefined;
  }

  listTrains(filters: { destCityId?: string; originCity?: string; trainClass?: string }) {
    const clauses: string[] = [];
    const params: string[] = [];
    if (filters.destCityId) {
      clauses.push('dest_city_id = ?');
      params.push(filters.destCityId);
    }
    if (filters.originCity && filters.originCity !== 'all') {
      clauses.push('origin_city = ?');
      params.push(filters.originCity);
    }
    if (filters.trainClass && filters.trainClass !== 'all') {
      clauses.push('train_class = ?');
      params.push(filters.trainClass);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.db
      .prepare(`SELECT * FROM train_tickets ${where} ORDER BY default_price ASC, depart_time ASC`)
      .all(...params) as unknown as TrainRow[];
  }

  getTrainById(id: string) {
    return this.db.prepare('SELECT * FROM train_tickets WHERE id = ?').get(id) as unknown as TrainRow | undefined;
  }

  listHotels(cityId?: string) {
    if (cityId) {
      return this.db
        .prepare('SELECT * FROM hotels WHERE city_id = ? ORDER BY stars ASC, price_per_night ASC')
        .all(cityId) as unknown as HotelRow[];
    }
    return this.db.prepare('SELECT * FROM hotels ORDER BY city_id, stars ASC, price_per_night ASC').all() as unknown as HotelRow[];
  }

  getHotelById(id: string) {
    return this.db.prepare('SELECT * FROM hotels WHERE id = ?').get(id) as unknown as HotelRow | undefined;
  }

  listDining(cityId?: string, zone?: string) {
    const clauses: string[] = [];
    const params: string[] = [];
    if (cityId) {
      clauses.push('city_id = ?');
      params.push(cityId);
    }
    if (zone && zone !== 'all') {
      clauses.push('zone = ?');
      params.push(zone);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.db
      .prepare(`SELECT * FROM dining_spots ${where} ORDER BY avg_price_per_person ASC`)
      .all(...params) as unknown as DiningRow[];
  }

  getDiningById(id: string) {
    return this.db.prepare('SELECT * FROM dining_spots WHERE id = ?').get(id) as unknown as DiningRow | undefined;
  }

  listTransport(cityId?: string) {
    if (cityId) {
      return this.db
        .prepare('SELECT * FROM transport_options WHERE city_id = ? OR city_id = ? ORDER BY default_price ASC')
        .all(cityId, 'yogyakarta') as unknown as TransportRow[];
    }
    return this.db.prepare('SELECT * FROM transport_options ORDER BY default_price ASC').all() as unknown as TransportRow[];
  }

  getTransportById(id: string) {
    return this.db.prepare('SELECT * FROM transport_options WHERE id = ?').get(id) as unknown as TransportRow | undefined;
  }

  updateDestinationPrice(
    id: string,
    payload: {
      htmWeekday?: number;
      htmWeekend?: number;
      htmChildWeekday?: number;
      htmChildWeekend?: number;
      parkingCar?: number;
      note?: string;
      sourceName?: string;
    },
  ) {
    const current = this.getDestinationById(id);
    if (!current) throw new NotFoundError('Destinasi', id);

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const nextWeekday = payload.htmWeekday ?? current.htm_weekday;
    const nextWeekend = payload.htmWeekend ?? current.htm_weekend;
    const nextChildW = payload.htmChildWeekday ?? current.htm_child_weekday;
    const nextChildWe = payload.htmChildWeekend ?? current.htm_child_weekend;
    const nextParking = payload.parkingCar ?? current.parking_car;
    const nextSource = payload.sourceName ?? 'Edit Manual Keluarga';

    this.db.prepare(`
      UPDATE destinations
      SET htm_weekday = ?, htm_weekend = ?, htm_child_weekday = ?, htm_child_weekend = ?,
          parking_car = ?, price_status = 'override', last_verified_at = ?, source_name = ?
      WHERE id = ?
    `).run(nextWeekday, nextWeekend, nextChildW, nextChildWe, nextParking, today, nextSource, id);

    const insertHistory = this.db.prepare(`
      INSERT INTO price_history (
        id, entity_type, entity_id, entity_name, field_name, old_price, new_price,
        source_name, source_url, check_mode, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    if (nextWeekday !== current.htm_weekday) {
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'destination', id, current.name,
        'htm_weekday', current.htm_weekday, nextWeekday, nextSource, current.source_url,
        'manual', payload.note || 'Pembaruan harga HTM weekday oleh pengguna.', now,
      );
    }
    if (nextWeekend !== current.htm_weekend) {
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'destination', id, current.name,
        'htm_weekend', current.htm_weekend, nextWeekend, nextSource, current.source_url,
        'manual', payload.note || 'Pembaruan harga HTM weekend oleh pengguna.', now,
      );
    }
    if (nextChildW !== current.htm_child_weekday) {
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'destination', id, current.name,
        'htm_child_weekday', current.htm_child_weekday, nextChildW, nextSource, current.source_url,
        'manual', payload.note || 'Pembaruan harga HTM anak oleh pengguna.', now,
      );
    }

    return this.getDestinationById(id)!;
  }

  updateEntityPrice(
    entityType: 'destination' | 'train' | 'hotel' | 'dining' | 'transport',
    id: string,
    newPrice: number,
    note?: string,
    sourceName?: string,
    weekendPrice?: number,
  ) {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const insertHistory = this.db.prepare(`
      INSERT INTO price_history (
        id, entity_type, entity_id, entity_name, field_name, old_price, new_price,
        source_name, source_url, check_mode, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    if (entityType === 'destination') {
      return this.updateDestinationPrice(id, {
        htmWeekday: newPrice,
        htmWeekend: weekendPrice ?? newPrice,
        note,
        sourceName,
      });
    }

    if (entityType === 'train') {
      const cur = this.getTrainById(id);
      if (!cur) throw new NotFoundError('Tiket kereta', id);
      const nextSource = sourceName || 'Update Manual Harga KAI';
      this.db.prepare(`
        UPDATE train_tickets SET default_price = ?, price_status = 'override', last_verified_at = ?, source_name = ? WHERE id = ?
      `).run(newPrice, today, nextSource, id);
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'train', id, `${cur.train_name} (${cur.train_class})`,
        'default_price', cur.default_price, newPrice, nextSource, cur.source_url,
        'manual', note || 'Harga tiket kereta disesuaikan manual.', now,
      );
      return this.getTrainById(id)!;
    }

    if (entityType === 'hotel') {
      const cur = this.getHotelById(id);
      if (!cur) throw new NotFoundError('Hotel', id);
      const nextSource = sourceName || 'Update Manual Harga Hotel';
      this.db.prepare(`
        UPDATE hotels SET price_per_night = ?, last_verified_at = ?, source_name = ? WHERE id = ?
      `).run(newPrice, today, nextSource, id);
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'hotel', id, cur.name,
        'price_per_night', cur.price_per_night, newPrice, nextSource, cur.source_url,
        'manual', note || 'Tarif per malam hotel diperbarui.', now,
      );
      return this.getHotelById(id)!;
    }

    if (entityType === 'dining') {
      const cur = this.getDiningById(id);
      if (!cur) throw new NotFoundError('Tempat makan', id);
      const nextSource = sourceName || 'Update Manual Estimasi Makan';
      this.db.prepare(`
        UPDATE dining_spots SET avg_price_per_person = ?, last_verified_at = ?, source_name = ? WHERE id = ?
      `).run(newPrice, today, nextSource, id);
      insertHistory.run(
        `ph-${crypto.randomUUID().slice(0, 8)}`, 'dining', id, cur.name,
        'avg_price_per_person', cur.avg_price_per_person, newPrice, nextSource, cur.source_url,
        'manual', note || 'Estimasi harga makan per orang diperbarui.', now,
      );
      return this.getDiningById(id)!;
    }

    const cur = this.getTransportById(id);
    if (!cur) throw new NotFoundError('Transportasi', id);
    const nextSource = sourceName || 'Update Manual Tarif Transport';
    this.db.prepare(`
      UPDATE transport_options SET default_price = ?, last_verified_at = ?, source_name = ? WHERE id = ?
    `).run(newPrice, today, nextSource, id);
    insertHistory.run(
      `ph-${crypto.randomUUID().slice(0, 8)}`, 'transport', id, cur.name,
      'default_price', cur.default_price, newPrice, nextSource, cur.source_url,
      'manual', note || 'Tarif transportasi/GoCar diperbarui.', now,
    );
    return this.getTransportById(id)!;
  }
}
