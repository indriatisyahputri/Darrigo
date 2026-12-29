import { CatalogRepository } from '../catalog/catalog.repository.js';
import { mapDestination, mapDining, mapHotel, mapTrain, mapTransport } from '../catalog/catalog.service.js';
import { TripsRepository, type ItineraryItemRow, type TripRow } from './trips.repository.js';
import { NotFoundError } from '../../shared/errors.js';

export type BudgetCategory = 'kereta' | 'transport' | 'hotel' | 'htm' | 'kuliner' | 'lainnya';

export interface ComputedBudgetLine {
  lineKey: string;
  category: BudgetCategory;
  title: string;
  subtitle: string;
  qty: number;
  defaultQty: number;
  unitLabel: string;
  unitPrice: number;
  referenceUnitPrice: number;
  subtotal: number;
  isEdited: boolean;
  isCustom: boolean;
  customItemId?: string;
  sourceName?: string;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  notes: string;
}

export class TripsService {
  constructor(
    private readonly tripsRepo: TripsRepository,
    private readonly catalogRepo: CatalogRepository,
  ) {}

  private mapTripBase(t: TripRow) {
    return {
      id: t.id,
      title: t.title,
      cityId: t.city_id,
      originCity: t.origin_city,
      startDate: t.start_date,
      daysCount: t.days_count,
      nightsCount: t.nights_count,
      adults: t.adults,
      children: t.children,
      isWeekendPricing: Boolean(t.is_weekend_pricing),
      budgetCap: t.budget_cap,
      outboundTrainId: t.outbound_train_id,
      returnTrainId: t.return_train_id,
      hotelId: t.hotel_id,
      hotelRooms: t.hotel_rooms,
      transportOptionId: t.transport_option_id,
      transportDays: t.transport_days ?? null,
      useGocarStation: Boolean(t.use_gocar_station),
      gocarOriginLabel: t.gocar_origin_label || 'Rumah (Jakarta)',
      gocarStationPrice: t.gocar_station_price ?? 110000,
      gocarStationRoundtrip: Boolean(t.gocar_station_roundtrip),
      useTrain: Boolean(t.use_train),
      useCarRental: Boolean(t.use_car_rental),
      notes: t.notes,
      createdAt: t.created_at,
      updatedAt: t.updated_at,
    };
  }

  private mapItineraryItem(i: ItineraryItemRow) {
    return {
      id: i.id,
      tripId: i.trip_id,
      dayNumber: i.day_number,
      slot: i.slot,
      sortOrder: i.sort_order,
      itemType: i.item_type,
      refId: i.ref_id,
      title: i.title,
      zone: i.zone,
      startTime: i.start_time,
      durationMin: i.duration_min,
      estimatedTransportCost: i.estimated_transport_cost,
      notes: i.notes,
    };
  }

  listTripsSummary() {
    return this.tripsRepo.listTrips().map((t) => {
      const detail = this.computeTripDetail(t);
      const city = this.catalogRepo.getCityById(t.city_id);
      return {
        ...this.mapTripBase(t),
        cityName: city?.name ?? t.city_id,
        cityCover: city?.cover_image ?? '/assets/images/candi-prambanan.jpg',
        totalBudget: detail.budgetSummary.total,
        itineraryCount: detail.itinerary.length,
      };
    });
  }

  getTripDetail(id: string) {
    const trip = this.tripsRepo.getTripById(id);
    if (!trip) throw new NotFoundError('Rencana liburan', id);
    return this.computeTripDetail(trip);
  }

  private computeTripDetail(trip: TripRow) {
    const base = this.mapTripBase(trip);
    const totalPeople = Math.max(1, trip.adults + trip.children);
    const isWeekend = Boolean(trip.is_weekend_pricing);
    const itinerary = this.tripsRepo.getItinerary(trip.id).map((r) => this.mapItineraryItem(r));
    const overrides = this.tripsRepo.getOverrides(trip.id);
    const overrideMap = new Map(overrides.map((o) => [o.line_key, o]));
    const customItems = this.tripsRepo.listCustomBudgetItems(trip.id);

    const outboundTrain = trip.outbound_train_id ? this.catalogRepo.getTrainById(trip.outbound_train_id) : undefined;
    const returnTrain = trip.return_train_id ? this.catalogRepo.getTrainById(trip.return_train_id) : undefined;
    const rawHotelNights = this.tripsRepo.getHotelNights(trip.id);
    const effectiveHotelNights =
      rawHotelNights.length > 0
        ? rawHotelNights.filter((n) => n.night_number >= 1 && n.night_number <= trip.nights_count)
        : trip.hotel_id
          ? Array.from({ length: trip.nights_count }, (_, idx) => ({
              trip_id: trip.id,
              night_number: idx + 1,
              hotel_id: trip.hotel_id!,
              rooms: Math.max(1, trip.hotel_rooms),
            }))
          : [];
    const hotel = effectiveHotelNights[0]
      ? this.catalogRepo.getHotelById(effectiveHotelNights[0].hotel_id)
      : trip.hotel_id
        ? this.catalogRepo.getHotelById(trip.hotel_id)
        : undefined;
    const transportOpt = trip.transport_option_id ? this.catalogRepo.getTransportById(trip.transport_option_id) : undefined;

    const lines: ComputedBudgetLine[] = [];

    const pushLine = (input: {
      lineKey: string;
      category: BudgetCategory;
      title: string;
      subtitle: string;
      defaultQty: number;
      unitLabel: string;
      referenceUnitPrice: number;
      sourceName?: string;
      sourceUrl?: string;
      lastVerifiedAt?: string;
      notes?: string;
    }) => {
      const ov = overrideMap.get(input.lineKey);
      const qty = ov?.override_qty ?? input.defaultQty;
      const unitPrice = ov?.override_unit_price ?? input.referenceUnitPrice;
      const isEdited =
        ov !== undefined &&
        ((ov.override_unit_price !== null && ov.override_unit_price !== input.referenceUnitPrice) ||
          (ov.override_qty !== null && ov.override_qty !== input.defaultQty));

      lines.push({
        lineKey: input.lineKey,
        category: input.category,
        title: input.title,
        subtitle: input.subtitle,
        qty,
        defaultQty: input.defaultQty,
        unitLabel: input.unitLabel,
        unitPrice,
        referenceUnitPrice: input.referenceUnitPrice,
        subtotal: Math.round(qty * unitPrice),
        isEdited,
        isCustom: false,
        sourceName: input.sourceName,
        sourceUrl: input.sourceUrl,
        lastVerifiedAt: input.lastVerifiedAt,
        notes: ov?.notes || input.notes || '',
      });
    };

    // 0. GoCar Titik A -> Stasiun
    if (trip.use_gocar_station) {
      const tripsQty = trip.gocar_station_roundtrip ? 2 : 1;
      const originLabel = trip.gocar_origin_label || 'Titik Awal';
      pushLine({
        lineKey: 'transport-gocar-station',
        category: 'transport',
        title: `GoCar ${originLabel} ${trip.gocar_station_roundtrip ? '↔' : '→'} Stasiun ${trip.origin_city}`,
        subtitle: trip.gocar_station_roundtrip ? 'Perjalanan Pergi & Pulang (PP)' : 'Sekali jalan menuju stasiun',
        defaultQty: tripsQty,
        unitLabel: 'trip',
        referenceUnitPrice: trip.gocar_station_price ?? 110000,
        sourceName: 'Estimasi GoCar / input Anda',
        lastVerifiedAt: new Date().toISOString().slice(0, 10),
        notes: 'Bisa diedit sesuai jarak rumah ke stasiun.',
      });
    }

    // 1. Outbound & return trains
    if (trip.use_train && outboundTrain) {
      pushLine({
        lineKey: `train-out:${outboundTrain.id}`,
        category: 'kereta',
        title: `Berangkat: ${outboundTrain.train_name} (${outboundTrain.train_class})`,
        subtitle: `${outboundTrain.origin_code} ${outboundTrain.depart_time} → ${outboundTrain.dest_code} ${outboundTrain.arrive_time}`,
        defaultQty: totalPeople,
        unitLabel: 'kursi',
        referenceUnitPrice: outboundTrain.default_price,
        sourceName: outboundTrain.source_name,
        sourceUrl: outboundTrain.source_url,
        lastVerifiedAt: outboundTrain.last_verified_at,
        notes: outboundTrain.notes,
      });
    }
    if (trip.use_train && returnTrain) {
      pushLine({
        lineKey: `train-ret:${returnTrain.id}`,
        category: 'kereta',
        title: `Pulang: ${returnTrain.train_name} (${returnTrain.train_class})`,
        subtitle: `${returnTrain.dest_code} → ${returnTrain.origin_code} (estimasi tarif PP setara)`,
        defaultQty: totalPeople,
        unitLabel: 'kursi',
        referenceUnitPrice: returnTrain.default_price,
        sourceName: returnTrain.source_name,
        sourceUrl: returnTrain.source_url,
        lastVerifiedAt: returnTrain.last_verified_at,
        notes: 'Anda bisa ubah harga tiket pulang jika sub-kelas berbeda.',
      });
    }

    // 2. Hotels (supports different hotel per night or same hotel across multiple nights!)
    const hotelNightsResponse = effectiveHotelNights.map((hn) => {
      const hObj = this.catalogRepo.getHotelById(hn.hotel_id);
      return {
        nightNumber: hn.night_number,
        hotelId: hn.hotel_id,
        rooms: Math.max(1, hn.rooms),
        hotel: hObj ? mapHotel(hObj) : null,
      };
    });

    // Group budget lines per unique hotel so budget reads cleanly ("Malam 1–2" vs "Malam 3")
    const hotelNightGroups = new Map<string, { nights: number[]; totalRoomNights: number; roomsList: number[] }>();
    for (const hn of effectiveHotelNights) {
      const existing = hotelNightGroups.get(hn.hotel_id) ?? { nights: [], totalRoomNights: 0, roomsList: [] };
      existing.nights.push(hn.night_number);
      existing.totalRoomNights += Math.max(1, hn.rooms);
      existing.roomsList.push(Math.max(1, hn.rooms));
      hotelNightGroups.set(hn.hotel_id, existing);
    }

    const formatNightsLabel = (nights: number[]) => {
      const sorted = [...nights].sort((a, b) => a - b);
      const isContiguous = sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1);
      if (sorted.length === 1) return `Malam ${sorted[0]}`;
      if (isContiguous) return `Malam ${sorted[0]}–${sorted[sorted.length - 1]}`;
      return `Malam ${sorted.join(', ')}`;
    };

    for (const [hId, grp] of hotelNightGroups.entries()) {
      const hObj = this.catalogRepo.getHotelById(hId);
      if (!hObj) continue;
      const roomsLabel = grp.roomsList.every((r) => r === grp.roomsList[0])
        ? `${grp.roomsList[0]} kamar`
        : `${Math.min(...grp.roomsList)}–${Math.max(...grp.roomsList)} kamar`;
      pushLine({
        lineKey: `hotel:${hObj.id}`,
        category: 'hotel',
        title: hObj.name,
        subtitle: `${formatNightsLabel(grp.nights)} (${grp.nights.length} mlm · ${roomsLabel} · ${hObj.area})`,
        defaultQty: grp.totalRoomNights,
        unitLabel: 'kamar/mlm',
        referenceUnitPrice: hObj.price_per_night,
        sourceName: hObj.source_name,
        sourceUrl: hObj.source_url,
        lastVerifiedAt: hObj.last_verified_at,
        notes: hObj.breakfast_included ? 'Termasuk sarapan (estimasi online).' : 'Belum termasuk sarapan.',
      });
    }

    // 3. Transport package for out-of-town days (days that contain Timur, Utara, Barat, or Selatan destinations)
    const zoneDays = new Set<string>();
    for (const item of itinerary) {
      if (item.zone && item.zone !== 'pusat') {
        zoneDays.add(String(item.dayNumber));
      }
    }
    if (trip.use_car_rental && transportOpt) {
      const unitWord =
        transportOpt.unit_type === 'per_trip'
          ? 'trip'
          : transportOpt.unit_type === 'per_4h' || transportOpt.unit_type === 'per_8h'
            ? 'sesi'
            : 'hari';
      const autoQty = Math.max(zoneDays.size, transportOpt.unit_type === 'per_trip' ? 2 : 1);
      const effectiveQty = trip.transport_days && trip.transport_days > 0 ? trip.transport_days : autoQty;
      const qtyModeText =
        trip.transport_days && trip.transport_days > 0
          ? `${effectiveQty} ${unitWord}`
          : `otomatis ${effectiveQty} ${unitWord} (sesuai rute luar pusat)`;
      pushLine({
        lineKey: `transport-pkg:${transportOpt.id}`,
        category: 'transport',
        title: transportOpt.name,
        subtitle: `${transportOpt.provider} · ${qtyModeText}`,
        defaultQty: effectiveQty,
        unitLabel: unitWord,
        referenceUnitPrice: transportOpt.default_price,
        sourceName: transportOpt.source_name,
        sourceUrl: transportOpt.source_url,
        lastVerifiedAt: transportOpt.last_verified_at,
        notes: `Termasuk: ${transportOpt.recommended_for}.`,
      });
    }

    // 4. Local GoCar / leg transport from itinerary items
    const totalLegGoCar = itinerary.reduce((sum, i) => sum + (i.estimatedTransportCost || 0), 0);
    if (totalLegGoCar > 0) {
      const legsCount = itinerary.filter((i) => i.estimatedTransportCost > 0).length;
      pushLine({
        lineKey: 'transport-gocar-legs',
        category: 'transport',
        title: 'Estimasi GoCar / GrabCar Antar Titik (Dalam Kota)',
        subtitle: `Akumulasi otomatis dari ${legsCount} perpindahan di Jadwal & Rute`,
        defaultQty: 1,
        unitLabel: 'akumulasi',
        referenceUnitPrice: totalLegGoCar,
        sourceName: 'Perhitungan Jadwal & Rute',
        lastVerifiedAt: new Date().toISOString().slice(0, 10),
        notes: 'Anda bisa edit per titik di menu Jadwal & Rute atau override totalnya di sini.',
      });
    }

    // 5. Destination HTM & parking (deduplicated by refId so adding same stop doesn't double-charge unexpectedly)
    const seenDest = new Set<string>();
    let totalParking = 0;
    for (const item of itinerary) {
      if (item.itemType !== 'destination' || !item.refId || seenDest.has(item.refId)) continue;
      seenDest.add(item.refId);
      const dest = this.catalogRepo.getDestinationById(item.refId);
      if (!dest) continue;

      if (dest.pricing_unit === 'per_jeep_4') {
        const jeeps = Math.max(1, Math.ceil(totalPeople / 4));
        const unit = isWeekend ? dest.htm_weekend : dest.htm_weekday;
        pushLine({
          lineKey: `htm:${dest.id}`,
          category: 'htm',
          title: `HTM ${dest.name}`,
          subtitle: `Hari ${item.dayNumber} · paket per unit jeep (maks 4 org/jeep)`,
          defaultQty: jeeps,
          unitLabel: 'jeep',
          referenceUnitPrice: unit,
          sourceName: dest.source_name,
          sourceUrl: dest.source_url,
          lastVerifiedAt: dest.last_verified_at,
          notes: dest.price_notes,
        });
      } else if (dest.pricing_unit === 'free') {
        pushLine({
          lineKey: `htm:${dest.id}`,
          category: 'htm',
          title: `HTM ${dest.name}`,
          subtitle: `Hari ${item.dayNumber} · kawasan terbuka gratis masuk`,
          defaultQty: totalPeople,
          unitLabel: 'orang',
          referenceUnitPrice: 0,
          sourceName: dest.source_name,
          sourceUrl: dest.source_url,
          lastVerifiedAt: dest.last_verified_at,
          notes: dest.price_notes,
        });
      } else {
        const adultUnit = isWeekend ? dest.htm_weekend : dest.htm_weekday;
        const childUnit = isWeekend ? dest.htm_child_weekend : dest.htm_child_weekday;
        if (trip.adults > 0) {
          pushLine({
            lineKey: `htm-adult:${dest.id}`,
            category: 'htm',
            title: `HTM ${dest.name} (Dewasa)`,
            subtitle: `Hari ${item.dayNumber} · tarif ${isWeekend ? 'weekend/libur' : 'weekday'}`,
            defaultQty: trip.adults,
            unitLabel: 'dewasa',
            referenceUnitPrice: adultUnit,
            sourceName: dest.source_name,
            sourceUrl: dest.source_url,
            lastVerifiedAt: dest.last_verified_at,
            notes: dest.price_notes,
          });
        }
        if (trip.children > 0) {
          pushLine({
            lineKey: `htm-child:${dest.id}`,
            category: 'htm',
            title: `HTM ${dest.name} (Anak)`,
            subtitle: `Hari ${item.dayNumber} · tarif anak ${isWeekend ? 'weekend' : 'weekday'}`,
            defaultQty: trip.children,
            unitLabel: 'anak',
            referenceUnitPrice: childUnit,
            sourceName: dest.source_name,
            sourceUrl: dest.source_url,
            lastVerifiedAt: dest.last_verified_at,
            notes: dest.price_notes,
          });
        }
      }

      if (dest.parking_car > 0) {
        totalParking += dest.parking_car;
      }
    }

    if (totalParking > 0) {
      pushLine({
        lineKey: 'parking-total',
        category: 'lainnya',
        title: 'Estimasi Parkir Mobil di Destinasi',
        subtitle: `Estimasi Rp10.000/destinasi untuk ${seenDest.size} lokasi terpilih`,
        defaultQty: 1,
        unitLabel: 'akumulasi',
        referenceUnitPrice: totalParking,
        sourceName: 'Estimasi Parkir Resmi Wisata',
        lastVerifiedAt: new Date().toISOString().slice(0, 10),
        notes: 'Parkir mobil wisata rata-rata Rp5.000–Rp15.000.',
      });
    }

    // 6. Dining from itinerary
    const seenDining = new Set<string>();
    for (const item of itinerary) {
      if (item.itemType !== 'dining' || !item.refId || seenDining.has(item.refId)) continue;
      seenDining.add(item.refId);
      const d = this.catalogRepo.getDiningById(item.refId);
      if (!d) continue;
      pushLine({
        lineKey: `dining:${d.id}`,
        category: 'kuliner',
        title: `Makan: ${d.name}`,
        subtitle: `Hari ${item.dayNumber} · ${d.cuisine}`,
        defaultQty: totalPeople,
        unitLabel: 'porsi',
        referenceUnitPrice: d.avg_price_per_person,
        sourceName: d.source_name,
        sourceUrl: d.source_url,
        lastVerifiedAt: d.last_verified_at,
        notes: d.family_tips,
      });
    }

    // 7. Custom user-added budget items
    for (const c of customItems) {
      const cat = (['kereta', 'transport', 'hotel', 'htm', 'kuliner', 'lainnya'].includes(c.category)
        ? c.category
        : 'lainnya') as BudgetCategory;
      lines.push({
        lineKey: `custom:${c.id}`,
        category: cat,
        title: c.title,
        subtitle: c.notes || 'Item tambahan keluarga',
        qty: c.qty,
        defaultQty: c.qty,
        unitLabel: c.unit_label,
        unitPrice: c.unit_price,
        referenceUnitPrice: c.unit_price,
        subtotal: Math.round(c.qty * c.unit_price),
        isEdited: true,
        isCustom: true,
        customItemId: c.id,
        notes: c.notes,
      });
    }

    // Category aggregation
    const byCategory: Record<BudgetCategory, number> = {
      kereta: 0,
      transport: 0,
      hotel: 0,
      htm: 0,
      kuliner: 0,
      lainnya: 0,
    };
    let total = 0;
    for (const l of lines) {
      byCategory[l.category] += l.subtotal;
      total += l.subtotal;
    }

    // Day-level analytics (zone backtracking warnings & duration totals)
    const daySummaries = Array.from({ length: trip.days_count }, (_, idx) => {
      const dayNumber = idx + 1;
      const stops = itinerary.filter((i) => i.dayNumber === dayNumber);
      const nonCenterZones = Array.from(new Set(stops.map((s) => s.zone).filter((z) => z && z !== 'pusat')));
      const totalDurationMin = stops.reduce((s, x) => s + x.durationMin, 0);
      const transportCost = stops.reduce((s, x) => s + x.estimatedTransportCost, 0);
      const warnings: string[] = [];
      if (nonCenterZones.length >= 2) {
        warnings.push(`Mencakup ${nonCenterZones.length} zona luar pusat (${nonCenterZones.join(', ')}). Pertimbangkan dipisah hari agar tidak macet bolak-balik.`);
      }
      if (totalDurationMin > 570) {
        warnings.push(`Durasi aktivitas tinggi (${Math.round(totalDurationMin / 60)} jam ${totalDurationMin % 60} mnt). Pertimbangkan kurangi 1 titik agar anak tidak kelelahan.`);
      }
      return {
        dayNumber,
        stopsCount: stops.length,
        zones: Array.from(new Set(stops.map((s) => s.zone).filter(Boolean))),
        primaryZone: nonCenterZones[0] || 'pusat',
        totalDurationMin,
        transportCost,
        warnings,
      };
    });

    return {
      trip: base,
      selectedOutboundTrain: outboundTrain ? mapTrain(outboundTrain) : null,
      selectedReturnTrain: returnTrain ? mapTrain(returnTrain) : null,
      selectedHotel: hotel ? mapHotel(hotel) : null,
      hotelNights: hotelNightsResponse,
      selectedTransport: transportOpt ? mapTransport(transportOpt) : null,
      itinerary,
      checkedStopKeys: this.tripsRepo.getCheckedStopKeys(trip.id),
      daySummaries,
      budgetLines: lines,
      budgetSummary: {
        total,
        perPerson: Math.round(total / totalPeople),
        byCategory,
        overBudgetAmount: total > trip.budget_cap ? total - trip.budget_cap : 0,
        remainingBudget: Math.max(0, trip.budget_cap - total),
        editedCount: lines.filter((l) => l.isEdited).length,
      },
      catalogStats: {
        destinationCount: this.catalogRepo.listDestinations({ cityId: trip.city_id }).length,
        selectedDestinationCount: seenDest.size,
        selectedDiningCount: seenDining.size,
      },
    };
  }

  createTrip(input: Parameters<TripsRepository['createTrip']>[0] & { seedStarterItinerary?: boolean }) {
    const city = this.catalogRepo.getCityById(input.cityId);
    if (!city) throw new NotFoundError('Kota destinasi', input.cityId);

    // Pick sensible default hotel/train if creating a new city plan
    const defaultHotel = input.hotelId ?? this.catalogRepo.listHotels(input.cityId)[0]?.id ?? null;
    const defaultTrain =
      input.outboundTrainId ??
      this.catalogRepo.listTrains({ destCityId: input.cityId, originCity: input.originCity })[0]?.id ??
      this.catalogRepo.listTrains({ destCityId: input.cityId })[0]?.id ??
      null;
    const defaultTransport = input.transportOptionId ?? this.catalogRepo.listTransport(input.cityId)[0]?.id ?? null;

    const trip = this.tripsRepo.createTrip({
      ...input,
      hotelId: defaultHotel,
      outboundTrainId: defaultTrain,
      returnTrainId: defaultTrain,
      transportOptionId: defaultTransport,
    });

    if (input.seedStarterItinerary !== false) {
      const dests = this.catalogRepo.listDestinations({ cityId: input.cityId }).slice(0, Math.min(4, input.daysCount * 2));
      dests.forEach((d, idx) => {
        const day = Math.min(input.daysCount, Math.floor(idx / 2) + 1);
        this.tripsRepo.addItineraryItem(trip.id, {
          dayNumber: day,
          slot: idx % 2 === 0 ? 'pagi' : 'sore',
          itemType: 'destination',
          refId: d.id,
          title: d.name,
          zone: d.zone,
          startTime: idx % 2 === 0 ? '09:00' : '14:30',
          durationMin: d.recommended_duration_min,
          estimatedTransportCost: 35000,
          notes: d.short_desc,
        });
      });
    }

    return this.getTripDetail(trip.id);
  }

  updateTrip(id: string, patch: Parameters<TripsRepository['updateTrip']>[1]) {
    const updated = this.tripsRepo.updateTrip(id, patch);
    if (patch.hotelRooms !== undefined) {
      this.tripsRepo.syncHotelRoomsAcrossNights(id, patch.hotelRooms);
    }
    if (patch.hotelId === null) {
      this.tripsRepo.setHotelForAllNights(id, null, updated.hotel_rooms);
    }
    return this.getTripDetail(id);
  }

  setHotelForNight(tripId: string, nightNumber: number, hotelId: string | null, rooms?: number) {
    const trip = this.tripsRepo.getTripById(tripId);
    if (!trip) throw new NotFoundError('Rencana liburan', tripId);
    const boundedNight = Math.max(1, Math.min(Math.max(1, trip.nights_count), nightNumber));
    this.tripsRepo.setHotelForNight(tripId, boundedNight, hotelId, rooms ?? trip.hotel_rooms);
    return this.getTripDetail(tripId);
  }

  setHotelForAllNights(tripId: string, hotelId: string | null, rooms?: number) {
    const trip = this.tripsRepo.getTripById(tripId);
    if (!trip) throw new NotFoundError('Rencana liburan', tripId);
    this.tripsRepo.setHotelForAllNights(tripId, hotelId, rooms ?? trip.hotel_rooms);
    return this.getTripDetail(tripId);
  }

  clearHotelFromTrip(tripId: string, hotelId: string) {
    this.tripsRepo.clearHotelFromTrip(tripId, hotelId);
    return this.getTripDetail(tripId);
  }

  deleteTrip(id: string) {
    this.tripsRepo.deleteTrip(id);
  }

  resetTripSelections(id: string) {
    this.tripsRepo.resetTripSelections(id);
    return this.getTripDetail(id);
  }

  addItineraryItem(
    tripId: string,
    input: {
      dayNumber: number;
      slot: 'pagi' | 'siang' | 'sore' | 'malam';
      itemType: 'destination' | 'dining' | 'transport' | 'custom';
      refId?: string | null;
      title?: string;
      zone?: string;
      startTime?: string;
      durationMin?: number;
      estimatedTransportCost?: number;
      notes?: string;
    },
  ) {
    const trip = this.tripsRepo.getTripById(tripId);
    if (!trip) throw new NotFoundError('Rencana liburan', tripId);

    let title = input.title || 'Agenda Baru';
    let zone = input.zone || 'pusat';
    let durationMin = input.durationMin ?? 90;
    let notes = input.notes ?? '';

    if (input.itemType === 'destination' && input.refId) {
      const d = this.catalogRepo.getDestinationById(input.refId);
      if (!d) throw new NotFoundError('Destinasi', input.refId);
      title = input.title || d.name;
      zone = input.zone || d.zone;
      durationMin = input.durationMin ?? d.recommended_duration_min;
      notes = input.notes || d.short_desc;
    } else if (input.itemType === 'dining' && input.refId) {
      const d = this.catalogRepo.getDiningById(input.refId);
      if (!d) throw new NotFoundError('Tempat makan', input.refId);
      title = input.title || d.name;
      zone = input.zone || d.zone;
      durationMin = input.durationMin ?? 60;
      notes = input.notes || d.family_tips;
    }

    const slotDefaults: Record<string, string> = {
      pagi: '08:30',
      siang: '12:30',
      sore: '15:30',
      malam: '19:00',
    };

    this.tripsRepo.addItineraryItem(tripId, {
      dayNumber: Math.max(1, Math.min(trip.days_count, input.dayNumber)),
      slot: input.slot,
      itemType: input.itemType,
      refId: input.refId ?? null,
      title,
      zone,
      startTime: input.startTime || slotDefaults[input.slot] || '09:00',
      durationMin,
      estimatedTransportCost: input.estimatedTransportCost ?? 0,
      notes,
    });

    return this.getTripDetail(tripId);
  }

  updateItineraryItem(tripId: string, itemId: string, patch: Parameters<TripsRepository['updateItineraryItem']>[2]) {
    this.tripsRepo.updateItineraryItem(tripId, itemId, patch);
    return this.getTripDetail(tripId);
  }

  reorderDay(tripId: string, dayNumber: number, orderedIds: string[]) {
    this.tripsRepo.reorderDay(tripId, dayNumber, orderedIds);
    return this.getTripDetail(tripId);
  }

  deleteItineraryItem(tripId: string, itemId: string) {
    this.tripsRepo.deleteItineraryItem(tripId, itemId);
    return this.getTripDetail(tripId);
  }

  setStopChecked(tripId: string, stopKey: string, checked: boolean) {
    this.tripsRepo.setStopChecked(tripId, stopKey, checked);
    return this.getTripDetail(tripId);
  }

  upsertBudgetOverride(
    tripId: string,
    lineKey: string,
    payload: { overrideUnitPrice?: number | null; overrideQty?: number | null; notes?: string },
  ) {
    this.tripsRepo.upsertOverride(tripId, lineKey, payload);
    return this.getTripDetail(tripId);
  }

  deleteBudgetOverride(tripId: string, lineKey: string) {
    this.tripsRepo.deleteOverride(tripId, lineKey);
    return this.getTripDetail(tripId);
  }

  addCustomBudgetItem(tripId: string, input: Parameters<TripsRepository['addCustomBudgetItem']>[1]) {
    this.tripsRepo.addCustomBudgetItem(tripId, input);
    return this.getTripDetail(tripId);
  }

  updateCustomBudgetItem(tripId: string, id: string, patch: Parameters<TripsRepository['updateCustomBudgetItem']>[2]) {
    this.tripsRepo.updateCustomBudgetItem(tripId, id, patch);
    return this.getTripDetail(tripId);
  }

  deleteCustomBudgetItem(tripId: string, id: string) {
    this.tripsRepo.deleteCustomBudgetItem(tripId, id);
    return this.getTripDetail(tripId);
  }
}

export { mapDestination, mapDining, mapHotel, mapTrain, mapTransport };
