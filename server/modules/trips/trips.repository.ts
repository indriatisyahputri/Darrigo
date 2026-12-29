import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { NotFoundError } from '../../shared/errors.js';

export interface TripRow {
  id: string;
  title: string;
  city_id: string;
  origin_city: string;
  start_date: string;
  days_count: number;
  nights_count: number;
  adults: number;
  children: number;
  is_weekend_pricing: number;
  budget_cap: number;
  outbound_train_id: string | null;
  return_train_id: string | null;
  hotel_id: string | null;
  hotel_rooms: number;
  transport_option_id: string | null;
  transport_days: number | null;
  use_gocar_station: number;
  gocar_origin_label: string;
  gocar_station_price: number;
  gocar_station_roundtrip: number;
  use_train: number;
  use_car_rental: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ItineraryItemRow {
  id: string;
  trip_id: string;
  day_number: number;
  slot: 'pagi' | 'siang' | 'sore' | 'malam';
  sort_order: number;
  item_type: 'destination' | 'dining' | 'transport' | 'custom';
  ref_id: string | null;
  title: string;
  zone: string;
  start_time: string;
  duration_min: number;
  estimated_transport_cost: number;
  notes: string;
}

export interface BudgetOverrideRow {
  trip_id: string;
  line_key: string;
  override_unit_price: number | null;
  override_qty: number | null;
  notes: string;
  updated_at: string;
}

export interface BudgetCustomItemRow {
  id: string;
  trip_id: string;
  category: string;
  title: string;
  qty: number;
  unit_label: string;
  unit_price: number;
  notes: string;
  created_at: string;
}

export interface TripHotelNightRow {
  trip_id: string;
  night_number: number;
  hotel_id: string;
  rooms: number;
}

export class TripsRepository {
  constructor(private readonly db: DatabaseSync) {}

  listTrips() {
    return this.db.prepare('SELECT * FROM trips ORDER BY created_at ASC').all() as unknown as TripRow[];
  }

  getTripById(id: string) {
    return this.db.prepare('SELECT * FROM trips WHERE id = ?').get(id) as unknown as TripRow | undefined;
  }

  createTrip(input: {
    title: string;
    cityId: string;
    originCity: string;
    startDate: string;
    daysCount: number;
    nightsCount: number;
    adults: number;
    children: number;
    isWeekendPricing: boolean;
    budgetCap: number;
    outboundTrainId?: string | null;
    returnTrainId?: string | null;
    hotelId?: string | null;
    hotelRooms?: number;
    transportOptionId?: string | null;
    notes?: string;
  }) {
    const id = `trip-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO trips (
        id, title, city_id, origin_city, start_date, days_count, nights_count,
        adults, children, is_weekend_pricing, budget_cap, outbound_train_id, return_train_id,
        hotel_id, hotel_rooms, transport_option_id, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      input.title,
      input.cityId,
      input.originCity,
      input.startDate,
      input.daysCount,
      input.nightsCount,
      input.adults,
      input.children,
      input.isWeekendPricing ? 1 : 0,
      input.budgetCap,
      input.outboundTrainId ?? null,
      input.returnTrainId ?? null,
      input.hotelId ?? null,
      input.hotelRooms ?? 1,
      input.transportOptionId ?? null,
      input.notes ?? '',
      now,
      now,
    );
    return this.getTripById(id)!;
  }

  updateTrip(
    id: string,
    patch: Partial<{
      title: string;
      originCity: string;
      startDate: string;
      daysCount: number;
      nightsCount: number;
      adults: number;
      children: number;
      isWeekendPricing: boolean;
      budgetCap: number;
      outboundTrainId: string | null;
      returnTrainId: string | null;
      hotelId: string | null;
      hotelRooms: number;
      transportOptionId: string | null;
      transportDays: number | null;
      useGocarStation: boolean;
      gocarOriginLabel: string;
      gocarStationPrice: number;
      gocarStationRoundtrip: boolean;
      useTrain: boolean;
      useCarRental: boolean;
      notes: string;
    }>,
  ) {
    const cur = this.getTripById(id);
    if (!cur) throw new NotFoundError('Rencana liburan', id);

    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE trips SET
        title = ?, origin_city = ?, start_date = ?, days_count = ?, nights_count = ?,
        adults = ?, children = ?, is_weekend_pricing = ?, budget_cap = ?,
        outbound_train_id = ?, return_train_id = ?, hotel_id = ?, hotel_rooms = ?,
        transport_option_id = ?, transport_days = ?, use_gocar_station = ?, gocar_origin_label = ?,
        gocar_station_price = ?, gocar_station_roundtrip = ?, use_train = ?,
        use_car_rental = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(
      patch.title ?? cur.title,
      patch.originCity ?? cur.origin_city,
      patch.startDate ?? cur.start_date,
      patch.daysCount ?? cur.days_count,
      patch.nightsCount ?? cur.nights_count,
      patch.adults ?? cur.adults,
      patch.children ?? cur.children,
      patch.isWeekendPricing === undefined ? cur.is_weekend_pricing : patch.isWeekendPricing ? 1 : 0,
      patch.budgetCap ?? cur.budget_cap,
      patch.outboundTrainId === undefined ? cur.outbound_train_id : patch.outboundTrainId,
      patch.returnTrainId === undefined ? cur.return_train_id : patch.returnTrainId,
      patch.hotelId === undefined ? cur.hotel_id : patch.hotelId,
      patch.hotelRooms ?? cur.hotel_rooms,
      patch.transportOptionId === undefined ? cur.transport_option_id : patch.transportOptionId,
      patch.transportDays === undefined ? cur.transport_days : patch.transportDays,
      patch.useGocarStation === undefined ? cur.use_gocar_station : patch.useGocarStation ? 1 : 0,
      patch.gocarOriginLabel ?? cur.gocar_origin_label,
      patch.gocarStationPrice ?? cur.gocar_station_price,
      patch.gocarStationRoundtrip === undefined ? cur.gocar_station_roundtrip : patch.gocarStationRoundtrip ? 1 : 0,
      patch.useTrain === undefined ? cur.use_train : patch.useTrain ? 1 : 0,
      patch.useCarRental === undefined ? cur.use_car_rental : patch.useCarRental ? 1 : 0,
      patch.notes ?? cur.notes,
      now,
      id,
    );
    return this.getTripById(id)!;
  }

  deleteTrip(id: string) {
    const cur = this.getTripById(id);
    if (!cur) throw new NotFoundError('Rencana liburan', id);
    this.db.prepare('DELETE FROM trips WHERE id = ?').run(id);
  }

  resetTripSelections(id: string) {
    const cur = this.getTripById(id);
    if (!cur) throw new NotFoundError('Rencana liburan', id);
    const now = new Date().toISOString();
    this.db.prepare('DELETE FROM trip_itinerary_items WHERE trip_id = ?').run(id);
    this.db.prepare('DELETE FROM trip_hotel_nights WHERE trip_id = ?').run(id);
    this.db.prepare('DELETE FROM trip_schedule_checkins WHERE trip_id = ?').run(id);
    this.db.prepare('DELETE FROM budget_overrides WHERE trip_id = ?').run(id);
    this.db.prepare('DELETE FROM budget_custom_items WHERE trip_id = ?').run(id);
    this.db.prepare(`
      UPDATE trips SET
        outbound_train_id = NULL,
        return_train_id = NULL,
        hotel_id = NULL,
        transport_option_id = NULL,
        transport_days = NULL,
        use_gocar_station = 0,
        use_train = 0,
        use_car_rental = 0,
        updated_at = ?
      WHERE id = ?
    `).run(now, id);
    return this.getTripById(id)!;
  }

  getHotelNights(tripId: string) {
    return this.db
      .prepare('SELECT * FROM trip_hotel_nights WHERE trip_id = ? ORDER BY night_number ASC')
      .all(tripId) as unknown as TripHotelNightRow[];
  }

  setHotelForNight(tripId: string, nightNumber: number, hotelId: string | null, rooms = 1) {
    const cur = this.getTripById(tripId);
    if (!cur) throw new NotFoundError('Rencana liburan', tripId);

    // Seed legacy hotel_id into individual rows before modifying if empty
    const existingRows = this.getHotelNights(tripId);
    if (existingRows.length === 0 && cur.hotel_id) {
      const ins = this.db.prepare(
        'INSERT OR REPLACE INTO trip_hotel_nights (trip_id, night_number, hotel_id, rooms) VALUES (?, ?, ?, ?)',
      );
      for (let n = 1; n <= cur.nights_count; n++) {
        ins.run(tripId, n, cur.hotel_id, Math.max(1, cur.hotel_rooms));
      }
    }

    if (hotelId === null) {
      this.db
        .prepare('DELETE FROM trip_hotel_nights WHERE trip_id = ? AND night_number = ?')
        .run(tripId, nightNumber);
    } else {
      this.db
        .prepare(`
          INSERT INTO trip_hotel_nights (trip_id, night_number, hotel_id, rooms)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(trip_id, night_number) DO UPDATE SET
            hotel_id = excluded.hotel_id,
            rooms = excluded.rooms
        `)
        .run(tripId, nightNumber, hotelId, Math.max(1, rooms));
    }

    const updatedRows = this.getHotelNights(tripId);
    const primaryHotel = updatedRows[0]?.hotel_id ?? null;
    this.db.prepare('UPDATE trips SET hotel_id = ?, updated_at = ? WHERE id = ?').run(
      primaryHotel,
      new Date().toISOString(),
      tripId,
    );
    return updatedRows;
  }

  setHotelForAllNights(tripId: string, hotelId: string | null, rooms = 1) {
    const cur = this.getTripById(tripId);
    if (!cur) throw new NotFoundError('Rencana liburan', tripId);
    this.db.prepare('DELETE FROM trip_hotel_nights WHERE trip_id = ?').run(tripId);
    if (hotelId) {
      const ins = this.db.prepare(
        'INSERT INTO trip_hotel_nights (trip_id, night_number, hotel_id, rooms) VALUES (?, ?, ?, ?)',
      );
      for (let n = 1; n <= cur.nights_count; n++) {
        ins.run(tripId, n, hotelId, Math.max(1, rooms));
      }
    }
    this.db.prepare('UPDATE trips SET hotel_id = ?, hotel_rooms = ?, updated_at = ? WHERE id = ?').run(
      hotelId,
      Math.max(1, rooms),
      new Date().toISOString(),
      tripId,
    );
    return this.getHotelNights(tripId);
  }

  clearHotelFromTrip(tripId: string, hotelId: string) {
    const cur = this.getTripById(tripId);
    if (!cur) throw new NotFoundError('Rencana liburan', tripId);
    this.db.prepare('DELETE FROM trip_hotel_nights WHERE trip_id = ? AND hotel_id = ?').run(tripId, hotelId);
    const remaining = this.getHotelNights(tripId);
    const nextPrimary = remaining[0]?.hotel_id ?? null;
    this.db.prepare('UPDATE trips SET hotel_id = ?, updated_at = ? WHERE id = ?').run(
      nextPrimary,
      new Date().toISOString(),
      tripId,
    );
  }

  syncHotelRoomsAcrossNights(tripId: string, rooms: number) {
    this.db.prepare('UPDATE trip_hotel_nights SET rooms = ? WHERE trip_id = ?').run(Math.max(1, rooms), tripId);
  }

  getItinerary(tripId: string) {
    return this.db
      .prepare('SELECT * FROM trip_itinerary_items WHERE trip_id = ? ORDER BY day_number ASC, sort_order ASC, start_time ASC')
      .all(tripId) as unknown as ItineraryItemRow[];
  }

  addItineraryItem(
    tripId: string,
    input: {
      dayNumber: number;
      slot: 'pagi' | 'siang' | 'sore' | 'malam';
      itemType: 'destination' | 'dining' | 'transport' | 'custom';
      refId?: string | null;
      title: string;
      zone: string;
      startTime: string;
      durationMin: number;
      estimatedTransportCost: number;
      notes?: string;
    },
  ) {
    const maxOrder = this.db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS mx FROM trip_itinerary_items WHERE trip_id = ? AND day_number = ?')
      .get(tripId, input.dayNumber) as { mx: number };
    const id = `it-${crypto.randomUUID().slice(0, 8)}`;
    this.db.prepare(`
      INSERT INTO trip_itinerary_items (
        id, trip_id, day_number, slot, sort_order, item_type, ref_id, title,
        zone, start_time, duration_min, estimated_transport_cost, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, tripId, input.dayNumber, input.slot, maxOrder.mx + 1, input.itemType,
      input.refId ?? null, input.title, input.zone, input.startTime,
      input.durationMin, input.estimatedTransportCost, input.notes ?? '',
    );
    return this.db.prepare('SELECT * FROM trip_itinerary_items WHERE id = ?').get(id) as unknown as ItineraryItemRow;
  }

  updateItineraryItem(
    tripId: string,
    itemId: string,
    patch: Partial<{
      dayNumber: number;
      slot: 'pagi' | 'siang' | 'sore' | 'malam';
      sortOrder: number;
      title: string;
      zone: string;
      startTime: string;
      durationMin: number;
      estimatedTransportCost: number;
      notes: string;
    }>,
  ) {
    const cur = this.db
      .prepare('SELECT * FROM trip_itinerary_items WHERE id = ? AND trip_id = ?')
      .get(itemId, tripId) as unknown as ItineraryItemRow | undefined;
    if (!cur) throw new NotFoundError('Agenda jadwal', itemId);

    this.db.prepare(`
      UPDATE trip_itinerary_items SET
        day_number = ?, slot = ?, sort_order = ?, title = ?, zone = ?,
        start_time = ?, duration_min = ?, estimated_transport_cost = ?, notes = ?
      WHERE id = ? AND trip_id = ?
    `).run(
      patch.dayNumber ?? cur.day_number,
      patch.slot ?? cur.slot,
      patch.sortOrder ?? cur.sort_order,
      patch.title ?? cur.title,
      patch.zone ?? cur.zone,
      patch.startTime ?? cur.start_time,
      patch.durationMin ?? cur.duration_min,
      patch.estimatedTransportCost ?? cur.estimated_transport_cost,
      patch.notes ?? cur.notes,
      itemId,
      tripId,
    );
    return this.db.prepare('SELECT * FROM trip_itinerary_items WHERE id = ?').get(itemId) as unknown as ItineraryItemRow;
  }

  reorderDay(tripId: string, dayNumber: number, orderedIds: string[]) {
    const stmt = this.db.prepare(
      'UPDATE trip_itinerary_items SET sort_order = ?, day_number = ? WHERE id = ? AND trip_id = ?',
    );
    orderedIds.forEach((id, idx) => {
      stmt.run(idx + 1, dayNumber, id, tripId);
    });
    return this.getItinerary(tripId);
  }

  deleteItineraryItem(tripId: string, itemId: string) {
    const res = this.db
      .prepare('DELETE FROM trip_itinerary_items WHERE id = ? AND trip_id = ?')
      .run(itemId, tripId);
    if (res.changes === 0) throw new NotFoundError('Agenda jadwal', itemId);
    this.db
      .prepare('DELETE FROM trip_schedule_checkins WHERE trip_id = ? AND stop_key = ?')
      .run(tripId, `item:${itemId}`);
  }

  getCheckedStopKeys(tripId: string): string[] {
    const rows = this.db
      .prepare('SELECT stop_key FROM trip_schedule_checkins WHERE trip_id = ? ORDER BY checked_at ASC')
      .all(tripId) as unknown as { stop_key: string }[];
    return rows.map((r) => r.stop_key);
  }

  setStopChecked(tripId: string, stopKey: string, checked: boolean) {
    const cur = this.getTripById(tripId);
    if (!cur) throw new NotFoundError('Rencana liburan', tripId);
    if (checked) {
      this.db
        .prepare(`
          INSERT INTO trip_schedule_checkins (trip_id, stop_key, checked_at)
          VALUES (?, ?, ?)
          ON CONFLICT(trip_id, stop_key) DO UPDATE SET checked_at = excluded.checked_at
        `)
        .run(tripId, stopKey, new Date().toISOString());
    } else {
      this.db
        .prepare('DELETE FROM trip_schedule_checkins WHERE trip_id = ? AND stop_key = ?')
        .run(tripId, stopKey);
    }
    return this.getCheckedStopKeys(tripId);
  }

  getOverrides(tripId: string) {
    return this.db
      .prepare('SELECT * FROM budget_overrides WHERE trip_id = ?')
      .all(tripId) as unknown as BudgetOverrideRow[];
  }

  upsertOverride(
    tripId: string,
    lineKey: string,
    payload: { overrideUnitPrice?: number | null; overrideQty?: number | null; notes?: string },
  ) {
    const now = new Date().toISOString();
    const cur = this.db
      .prepare('SELECT * FROM budget_overrides WHERE trip_id = ? AND line_key = ?')
      .get(tripId, lineKey) as unknown as BudgetOverrideRow | undefined;

    const unitPrice = payload.overrideUnitPrice !== undefined ? payload.overrideUnitPrice : (cur?.override_unit_price ?? null);
    const qty = payload.overrideQty !== undefined ? payload.overrideQty : (cur?.override_qty ?? null);
    const notes = payload.notes !== undefined ? payload.notes : (cur?.notes ?? '');

    if (unitPrice === null && qty === null && !notes) {
      this.db.prepare('DELETE FROM budget_overrides WHERE trip_id = ? AND line_key = ?').run(tripId, lineKey);
      return null;
    }

    this.db.prepare(`
      INSERT INTO budget_overrides (trip_id, line_key, override_unit_price, override_qty, notes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(trip_id, line_key) DO UPDATE SET
        override_unit_price = excluded.override_unit_price,
        override_qty = excluded.override_qty,
        notes = excluded.notes,
        updated_at = excluded.updated_at
    `).run(tripId, lineKey, unitPrice, qty, notes, now);

    return this.db
      .prepare('SELECT * FROM budget_overrides WHERE trip_id = ? AND line_key = ?')
      .get(tripId, lineKey) as unknown as BudgetOverrideRow;
  }

  deleteOverride(tripId: string, lineKey: string) {
    this.db.prepare('DELETE FROM budget_overrides WHERE trip_id = ? AND line_key = ?').run(tripId, lineKey);
  }

  listCustomBudgetItems(tripId: string) {
    return this.db
      .prepare('SELECT * FROM budget_custom_items WHERE trip_id = ? ORDER BY created_at ASC')
      .all(tripId) as unknown as BudgetCustomItemRow[];
  }

  addCustomBudgetItem(
    tripId: string,
    input: { category: string; title: string; qty: number; unitLabel: string; unitPrice: number; notes?: string },
  ) {
    const id = `cust-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO budget_custom_items (id, trip_id, category, title, qty, unit_label, unit_price, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, tripId, input.category, input.title, input.qty, input.unitLabel, input.unitPrice, input.notes ?? '', now);
    return this.db.prepare('SELECT * FROM budget_custom_items WHERE id = ?').get(id) as unknown as BudgetCustomItemRow;
  }

  updateCustomBudgetItem(
    tripId: string,
    id: string,
    patch: Partial<{ category: string; title: string; qty: number; unitLabel: string; unitPrice: number; notes: string }>,
  ) {
    const cur = this.db
      .prepare('SELECT * FROM budget_custom_items WHERE id = ? AND trip_id = ?')
      .get(id, tripId) as unknown as BudgetCustomItemRow | undefined;
    if (!cur) throw new NotFoundError('Item budget', id);

    this.db.prepare(`
      UPDATE budget_custom_items SET category = ?, title = ?, qty = ?, unit_label = ?, unit_price = ?, notes = ?
      WHERE id = ? AND trip_id = ?
    `).run(
      patch.category ?? cur.category,
      patch.title ?? cur.title,
      patch.qty ?? cur.qty,
      patch.unitLabel ?? cur.unit_label,
      patch.unitPrice ?? cur.unit_price,
      patch.notes ?? cur.notes,
      id,
      tripId,
    );
    return this.db.prepare('SELECT * FROM budget_custom_items WHERE id = ?').get(id) as unknown as BudgetCustomItemRow;
  }

  deleteCustomBudgetItem(tripId: string, id: string) {
    const res = this.db.prepare('DELETE FROM budget_custom_items WHERE id = ? AND trip_id = ?').run(id, tripId);
    if (res.changes === 0) throw new NotFoundError('Item budget', id);
  }
}
