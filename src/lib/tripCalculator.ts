import type {
  ActualExpense,
  BudgetCategory,
  BudgetLine,
  DaySummary,
  Destination,
  DiningSpot,
  Hotel,
  HotelNight,
  ItineraryItem,
  TrainTicket,
  TransportOption,
  Trip,
  TripDetail,
} from './types';

export interface CatalogOverrideRow {
  entity_type: string;
  entity_id: string;
  price: number;
  weekend_price: number | null;
  updated_at: string;
}

export interface RawTripData {
  trip: Trip;
  itinerary: ItineraryItem[];
  hotelNightsRaw: { nightNumber: number; hotelId: string; rooms: number }[];
  overrides: { lineKey: string; overrideUnitPrice: number | null; overrideQty: number | null; notes: string }[];
  customItems: {
    id: string;
    category: BudgetCategory;
    title: string;
    qty: number;
    unitLabel: string;
    unitPrice: number;
    notes: string;
  }[];
  checkedStopKeys: string[];
  actualExpenses: ActualExpense[];
}

export interface ResolvedCatalog {
  destinations: Destination[];
  trains: TrainTicket[];
  hotels: Hotel[];
  diningSpots: DiningSpot[];
  transportOptions: TransportOption[];
}

export function applyCatalogOverrides(
  base: ResolvedCatalog,
  rows: CatalogOverrideRow[],
): ResolvedCatalog {
  const byKey = new Map<string, CatalogOverrideRow>();
  rows.forEach((r) => byKey.set(`${r.entity_type}:${r.entity_id}`, r));

  return {
    destinations: base.destinations.map((d) => {
      const ov = byKey.get(`destination:${d.id}`);
      if (!ov) return d;
      return {
        ...d,
        htmWeekday: ov.price,
        htmWeekend: ov.weekend_price ?? d.htmWeekend,
        lastVerifiedAt: ov.updated_at.slice(0, 10),
        priceStatus: 'override',
      };
    }),
    trains: base.trains.map((t) => {
      const ov = byKey.get(`train:${t.id}`);
      if (!ov) return t;
      return { ...t, defaultPrice: ov.price, lastVerifiedAt: ov.updated_at.slice(0, 10) };
    }),
    hotels: base.hotels.map((h) => {
      const ov = byKey.get(`hotel:${h.id}`);
      if (!ov) return h;
      return { ...h, pricePerNight: ov.price, lastVerifiedAt: ov.updated_at.slice(0, 10) };
    }),
    diningSpots: base.diningSpots.map((d) => {
      const ov = byKey.get(`dining:${d.id}`);
      if (!ov) return d;
      return { ...d, avgPricePerPerson: ov.price, lastVerifiedAt: ov.updated_at.slice(0, 10) };
    }),
    transportOptions: base.transportOptions.map((tr) => {
      const ov = byKey.get(`transport:${tr.id}`);
      if (!ov) return tr;
      return { ...tr, defaultPrice: ov.price, lastVerifiedAt: ov.updated_at.slice(0, 10) };
    }),
  };
}

export function computeTripDetail(raw: RawTripData, catalog: ResolvedCatalog): TripDetail {
  const { trip, itinerary, hotelNightsRaw, overrides, customItems, checkedStopKeys, actualExpenses } = raw;
  const totalPeople = Math.max(1, trip.adults + trip.children);
  const isWeekend = Boolean(trip.isWeekendPricing);

  const destMap = new Map(catalog.destinations.map((d) => [d.id, d]));
  const trainMap = new Map(catalog.trains.map((t) => [t.id, t]));
  const hotelMap = new Map(catalog.hotels.map((h) => [h.id, h]));
  const diningMap = new Map(catalog.diningSpots.map((d) => [d.id, d]));
  const transportMap = new Map(catalog.transportOptions.map((t) => [t.id, t]));
  const overrideMap = new Map(overrides.map((o) => [o.lineKey, o]));

  const outboundTrain = trip.outboundTrainId ? trainMap.get(trip.outboundTrainId) ?? null : null;
  const returnTrain = trip.returnTrainId ? trainMap.get(trip.returnTrainId) ?? null : null;
  const transportOpt = trip.transportOptionId ? transportMap.get(trip.transportOptionId) ?? null : null;

  const effectiveHotelNights =
    hotelNightsRaw.length > 0
      ? hotelNightsRaw.filter((n) => n.nightNumber >= 1 && n.nightNumber <= trip.nightsCount)
      : trip.hotelId
        ? Array.from({ length: trip.nightsCount }, (_, idx) => ({
            nightNumber: idx + 1,
            hotelId: trip.hotelId!,
            rooms: Math.max(1, trip.hotelRooms),
          }))
        : [];

  const hotelNights: HotelNight[] = effectiveHotelNights.map((hn) => ({
    nightNumber: hn.nightNumber,
    hotelId: hn.hotelId,
    rooms: Math.max(1, hn.rooms),
    hotel: hotelMap.get(hn.hotelId) ?? null,
  }));

  const selectedHotel: Hotel | null =
    hotelNights[0]?.hotel ?? (trip.hotelId ? hotelMap.get(trip.hotelId) ?? null : null);

  const lines: BudgetLine[] = [];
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
    const qty = ov?.overrideQty ?? input.defaultQty;
    const unitPrice = ov?.overrideUnitPrice ?? input.referenceUnitPrice;
    const isEdited =
      ov !== undefined &&
      ((ov.overrideUnitPrice !== null && ov.overrideUnitPrice !== input.referenceUnitPrice) ||
        (ov.overrideQty !== null && ov.overrideQty !== input.defaultQty));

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

  // 0. GoCar Titik A -> Titik Keberangkatan (Stasiun / Bandara / Pool Travel / Pelabuhan)
  if (trip.useGocarStation) {
    const tripsQty = trip.gocarStationRoundtrip ? 2 : 1;
    const rawOrigin = trip.gocarOriginLabel || 'Rumah';
    const [homePart, hubPart] = rawOrigin.includes('||')
      ? rawOrigin.split('||').map((s) => s.trim())
      : [rawOrigin.trim(), 'Stasiun'];
    const hubLabel = hubPart || 'Stasiun';
    pushLine({
      lineKey: 'transport-gocar-station',
      category: 'transport',
      title: `GoCar ${homePart || 'Rumah'} ${trip.gocarStationRoundtrip ? '↔' : '→'} ${hubLabel} ${trip.originCity}`,
      subtitle: trip.gocarStationRoundtrip ? 'Perjalanan Pergi & Pulang (PP)' : `Sekali jalan menuju ${hubLabel.toLowerCase()}`,
      defaultQty: tripsQty,
      unitLabel: 'trip',
      referenceUnitPrice: trip.gocarStationPrice ?? 110000,
      sourceName: 'Estimasi GoCar / input Anda',
      lastVerifiedAt: new Date().toISOString().slice(0, 10),
      notes: `Bisa diedit sesuai jarak ke ${hubLabel.toLowerCase()}.`,
    });
  }

  // 1. Trains
  if (trip.useTrain && outboundTrain) {
    pushLine({
      lineKey: `train-out:${outboundTrain.id}`,
      category: 'kereta',
      title: `Berangkat: ${outboundTrain.trainName} (${outboundTrain.trainClass})`,
      subtitle: `${outboundTrain.originCode} ${outboundTrain.departTime} → ${outboundTrain.destCode} ${outboundTrain.arriveTime}`,
      defaultQty: totalPeople,
      unitLabel: 'kursi',
      referenceUnitPrice: outboundTrain.defaultPrice,
      sourceName: outboundTrain.sourceName,
      sourceUrl: outboundTrain.sourceUrl,
      lastVerifiedAt: outboundTrain.lastVerifiedAt,
      notes: outboundTrain.notes,
    });
  }
  if (trip.useTrain && returnTrain) {
    pushLine({
      lineKey: `train-ret:${returnTrain.id}`,
      category: 'kereta',
      title: `Pulang: ${returnTrain.trainName} (${returnTrain.trainClass})`,
      subtitle: `${returnTrain.destCode} → ${returnTrain.originCode} (estimasi tarif PP setara)`,
      defaultQty: totalPeople,
      unitLabel: 'kursi',
      referenceUnitPrice: returnTrain.defaultPrice,
      sourceName: returnTrain.sourceName,
      sourceUrl: returnTrain.sourceUrl,
      lastVerifiedAt: returnTrain.lastVerifiedAt,
      notes: 'Anda bisa ubah harga tiket pulang jika sub-kelas berbeda.',
    });
  }

  // 2. Hotels (grouped per unique hotel across assigned nights)
  const hotelNightGroups = new Map<string, { nights: number[]; totalRoomNights: number; roomsList: number[] }>();
  for (const hn of effectiveHotelNights) {
    const grp = hotelNightGroups.get(hn.hotelId) ?? { nights: [], totalRoomNights: 0, roomsList: [] };
    grp.nights.push(hn.nightNumber);
    grp.totalRoomNights += Math.max(1, hn.rooms);
    grp.roomsList.push(Math.max(1, hn.rooms));
    hotelNightGroups.set(hn.hotelId, grp);
  }
  const formatNightsLabel = (nights: number[]) => {
    const sorted = [...nights].sort((a, b) => a - b);
    const isContig = sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1);
    if (sorted.length === 1) return `Malam ${sorted[0]}`;
    if (isContig) return `Malam ${sorted[0]}–${sorted[sorted.length - 1]}`;
    return `Malam ${sorted.join(', ')}`;
  };
  for (const [hId, grp] of hotelNightGroups.entries()) {
    const hObj = hotelMap.get(hId);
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
      referenceUnitPrice: hObj.pricePerNight,
      sourceName: hObj.sourceName,
      sourceUrl: hObj.sourceUrl,
      lastVerifiedAt: hObj.lastVerifiedAt,
      notes: hObj.breakfastIncluded ? 'Termasuk sarapan (estimasi online).' : 'Belum termasuk sarapan.',
    });
  }

  // 3. Car rental
  const zoneDays = new Set<string>();
  for (const item of itinerary) {
    if (item.zone && item.zone !== 'pusat') zoneDays.add(String(item.dayNumber));
  }
  if (trip.useCarRental && transportOpt) {
    const unitWord =
      transportOpt.unitType === 'per_trip'
        ? 'trip'
        : transportOpt.unitType === 'per_4h' || transportOpt.unitType === 'per_8h'
          ? 'sesi'
          : 'hari';
    const autoQty = Math.max(zoneDays.size, transportOpt.unitType === 'per_trip' ? 2 : 1);
    const effectiveQty = trip.transportDays && trip.transportDays > 0 ? trip.transportDays : autoQty;
    pushLine({
      lineKey: `transport-pkg:${transportOpt.id}`,
      category: 'transport',
      title: transportOpt.name,
      subtitle: `${transportOpt.provider} · ${effectiveQty} ${unitWord}`,
      defaultQty: effectiveQty,
      unitLabel: unitWord,
      referenceUnitPrice: transportOpt.defaultPrice,
      sourceName: transportOpt.sourceName,
      sourceUrl: transportOpt.sourceUrl,
      lastVerifiedAt: transportOpt.lastVerifiedAt,
      notes: `Termasuk: ${transportOpt.recommendedFor}.`,
    });
  }

  // 4. Local GoCar legs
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
    });
  }

  // 5. Destination HTM & Parking
  const seenDest = new Set<string>();
  let totalParking = 0;
  for (const item of itinerary) {
    if (item.itemType !== 'destination' || !item.refId || seenDest.has(item.refId)) continue;
    seenDest.add(item.refId);
    const dest = destMap.get(item.refId);
    if (!dest) continue;

    if (dest.pricingUnit === 'per_jeep_4') {
      const jeeps = Math.max(1, Math.ceil(totalPeople / 4));
      const unit = isWeekend ? dest.htmWeekend : dest.htmWeekday;
      pushLine({
        lineKey: `htm:${dest.id}`,
        category: 'htm',
        title: `HTM ${dest.name}`,
        subtitle: `Hari ${item.dayNumber} · paket per unit jeep (maks 4 org/jeep)`,
        defaultQty: jeeps,
        unitLabel: 'jeep',
        referenceUnitPrice: unit,
        sourceName: dest.sourceName,
        sourceUrl: dest.sourceUrl,
        lastVerifiedAt: dest.lastVerifiedAt,
        notes: dest.priceNotes,
      });
    } else if (dest.pricingUnit === 'per_person') {
      if (trip.adults > 0) {
        pushLine({
          lineKey: `htm-adult:${dest.id}`,
          category: 'htm',
          title: `HTM ${dest.name} (Dewasa)`,
          subtitle: `Hari ${item.dayNumber} · tarif ${isWeekend ? 'weekend' : 'weekday'}`,
          defaultQty: trip.adults,
          unitLabel: 'orang',
          referenceUnitPrice: isWeekend ? dest.htmWeekend : dest.htmWeekday,
          sourceName: dest.sourceName,
          sourceUrl: dest.sourceUrl,
          lastVerifiedAt: dest.lastVerifiedAt,
          notes: dest.priceNotes,
        });
      }
      if (trip.children > 0) {
        pushLine({
          lineKey: `htm-child:${dest.id}`,
          category: 'htm',
          title: `HTM ${dest.name} (Anak)`,
          subtitle: `Hari ${item.dayNumber} · tarif anak`,
          defaultQty: trip.children,
          unitLabel: 'anak',
          referenceUnitPrice: isWeekend ? dest.htmChildWeekend : dest.htmChildWeekday,
          sourceName: dest.sourceName,
          sourceUrl: dest.sourceUrl,
          lastVerifiedAt: dest.lastVerifiedAt,
        });
      }
    }
    totalParking += dest.parkingCar || 0;
  }
  if (totalParking > 0) {
    pushLine({
      lineKey: 'transport-parking-total',
      category: 'transport',
      title: 'Estimasi Parkir Mobil di Tempat Wisata',
      subtitle: `${seenDest.size} destinasi terpilih`,
      defaultQty: 1,
      unitLabel: 'akumulasi',
      referenceUnitPrice: totalParking,
      sourceName: 'Estimasi tarif parkir wisata Jogja',
      lastVerifiedAt: new Date().toISOString().slice(0, 10),
    });
  }

  // 6. Dining spots
  const seenDining = new Set<string>();
  for (const item of itinerary) {
    if (item.itemType !== 'dining' || !item.refId || seenDining.has(item.refId)) continue;
    seenDining.add(item.refId);
    const dine = diningMap.get(item.refId);
    if (!dine) continue;
    pushLine({
      lineKey: `dining:${dine.id}`,
      category: 'kuliner',
      title: dine.name,
      subtitle: `Hari ${item.dayNumber} · ${dine.cuisine}`,
      defaultQty: totalPeople,
      unitLabel: 'porsi/org',
      referenceUnitPrice: dine.avgPricePerPerson,
      sourceName: dine.sourceName,
      sourceUrl: dine.sourceUrl,
      lastVerifiedAt: dine.lastVerifiedAt,
      notes: dine.familyTips,
    });
  }

  // 7. Custom budget lines
  for (const c of customItems) {
    lines.push({
      lineKey: `custom:${c.id}`,
      category: c.category,
      title: c.title,
      subtitle: c.notes || 'Item tambahan keluarga',
      qty: c.qty,
      defaultQty: c.qty,
      unitLabel: c.unitLabel,
      unitPrice: c.unitPrice,
      referenceUnitPrice: c.unitPrice,
      subtotal: Math.round(c.qty * c.unitPrice),
      isEdited: true,
      isCustom: true,
      customItemId: c.id,
      notes: c.notes,
    });
  }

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

  const daySummaries: DaySummary[] = Array.from({ length: trip.daysCount }, (_, idx) => {
    const dayNumber = idx + 1;
    const stops = itinerary.filter((i) => i.dayNumber === dayNumber);
    const nonCenterZones = Array.from(new Set(stops.map((s) => s.zone).filter((z) => z && z !== 'pusat')));
    const totalDurationMin = stops.reduce((s, x) => s + x.durationMin, 0);
    const transportCost = stops.reduce((s, x) => s + x.estimatedTransportCost, 0);
    const warnings: string[] = [];
    if (nonCenterZones.length >= 2) {
      warnings.push(`Mencakup ${nonCenterZones.length} zona luar pusat (${nonCenterZones.join(', ')}).`);
    }
    if (totalDurationMin > 570) {
      warnings.push(`Durasi aktivitas tinggi (${Math.round(totalDurationMin / 60)} jam).`);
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
    trip,
    selectedOutboundTrain: outboundTrain,
    selectedReturnTrain: returnTrain,
    selectedHotel,
    hotelNights,
    selectedTransport: transportOpt,
    itinerary: [...itinerary].sort((a, b) => a.dayNumber - b.dayNumber || a.sortOrder - b.sortOrder),
    checkedStopKeys,
    actualExpenses: [...actualExpenses].sort((a, b) => a.dayNumber - b.dayNumber || a.spentAt.localeCompare(b.spentAt)),
    daySummaries,
    budgetLines: lines,
    budgetSummary: {
      total,
      perPerson: Math.round(total / totalPeople),
      byCategory,
      overBudgetAmount: total > trip.budgetCap ? total - trip.budgetCap : 0,
      remainingBudget: Math.max(0, trip.budgetCap - total),
      editedCount: lines.filter((l) => l.isEdited).length,
    },
    catalogStats: {
      destinationCount: catalog.destinations.filter((d) => d.cityId === trip.cityId).length,
      selectedDestinationCount: seenDest.size,
      selectedDiningCount: seenDining.size,
    },
  };
}
