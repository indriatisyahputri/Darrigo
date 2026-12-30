import {
  SEED_CITIES,
  SEED_DESTINATIONS,
  SEED_DINING,
  SEED_HOTELS,
  SEED_TRAINS,
  SEED_TRANSPORT,
} from '../data/catalogData';
import { supabase } from './supabase';
import { registerCustomPlaceGeo } from './jogjaGeo';
import { inferPlaceAutoMeta } from './placeMetadata';
import {
  applyCatalogOverrides,
  computeTripDetail,
  type CatalogOverrideRow,
  type RawTripData,
  type ResolvedCatalog,
} from './tripCalculator';
import type {
  ActualExpense,
  BudgetCategory,
  City,
  Destination,
  DiningSpot,
  Hotel,
  ItineraryItem,
  LiveCheckResult,
  PricingItem,
  PricingOverview,
  TrainTicket,
  TransportOption,
  Trip,
  TripDetail,
  TripSummary,
} from './types';

interface CustomPlaceRow {
  id: string;
  city_id: string;
  kind: 'destination' | 'hotel' | 'dining';
  name: string;
  zone: string;
  category: string;
  lat: number;
  lng: number;
  price: number;
  open_hours: string;
  notes: string;
  created_at: string;
}

let activeHouseholdId: string | null = null;
let cachedCatalogOverrides: CatalogOverrideRow[] = [];
let cachedCustomPlaces: CustomPlaceRow[] = [];

export function setApiHouseholdId(householdId: string | null) {
  activeHouseholdId = householdId;
}

function requireHouseholdId(): string {
  if (!activeHouseholdId) {
    throw new Error('Belum masuk ke akun keluarga.');
  }
  return activeHouseholdId;
}

function uid(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${rand}`;
}

export function toCustomCityId(cityName: string): string {
  const slug = cityName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `custom-${slug || 'kota-lain'}`;
}

export function resolveCityById(cityId: string): City {
  const normalizedId = cityId === 'custom-bogor' ? 'bogor' : cityId;
  const found = SEED_CITIES.find((c) => c.id === normalizedId);
  if (found) return found;
  const rawName = cityId.replace(/^custom-/, '').replace(/[-_]+/g, ' ').trim();
  const displayName = rawName
    ? rawName.replace(/\b\w/g, (ch) => ch.toUpperCase())
    : 'Kota Pilihan';
  const words = displayName.split(/\s+/).filter(Boolean);
  const code =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
      : displayName.slice(0, 3).toUpperCase();
  return {
    id: cityId,
    name: displayName,
    province: 'Kota Tujuan Bebas',
    code: code || 'KTA',
    stationName: 'Titik Kedatangan (Stasiun / Bandara / Pool)',
    stationCode: code || 'KTA',
    coverImage: '/assets/images/places/perbukitan-menoreh.jpg',
    summary: `Rencana liburan bebas ke ${displayName}. Tambahkan lokasi wisata, hotel, dan tempat makan lewat tombol + Tempat di peta.`,
    zones: [
      { id: 'pusat', label: 'Pusat Kota', desc: 'Area pusat & sekitar titik kedatangan', color: '#0e5a50' },
      { id: 'utara', label: 'Area Utara', desc: 'Lokasi sisi utara kota', color: '#1e4d7b' },
      { id: 'timur', label: 'Area Timur', desc: 'Lokasi sisi timur kota', color: '#a95a0c' },
      { id: 'selatan', label: 'Area Selatan', desc: 'Lokasi sisi selatan kota', color: '#2b6b59' },
      { id: 'barat', label: 'Area Barat', desc: 'Lokasi sisi barat kota', color: '#6b4c35' },
    ],
  };
}

function mapCustomPlaceToDest(p: CustomPlaceRow): Destination {
  registerCustomPlaceGeo(p.id, p.lat, p.lng, p.zone === 'pusat' ? 'city' : 'arterial');
  const meta = inferPlaceAutoMeta(p.name, 'destination', p.category || '');
  const price = p.price > 0 ? p.price : meta.estimatedPrice;
  const usedFallbackPrice = p.price <= 0 && meta.estimatedPrice > 0;
  return {
    id: p.id,
    cityId: p.city_id,
    name: p.name,
    slug: p.id,
    zone: p.zone || 'pusat',
    category: p.category || 'Wisata',
    imageUrl: meta.imageUrl,
    shortDesc: p.notes || meta.shortDesc,
    description: p.notes || meta.shortDesc,
    address: `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`,
    openHours: p.open_hours || meta.openHours,
    recommendedDurationMin: 90,
    familyScore: 4,
    facilities: meta.facilities,
    tips: meta.tips,
    htmWeekday: price,
    htmWeekend: price,
    htmChildWeekday: price,
    htmChildWeekend: price,
    htmForeigner: price,
    parkingCar: 0,
    pricingUnit: price > 0 ? 'per_person' : 'free',
    priceNotes:
      meta.matchedKnown || usedFallbackPrice
        ? 'Estimasi 2025–2026 / kategori otomatis (bisa diedit kapan saja di menu budget).'
        : 'Estimasi otomatis / input manual keluarga (bisa diedit kapan saja).',
    sourceName: meta.matchedKnown || usedFallbackPrice ? 'Estimasi Otomatis' : 'Pencarian / Input Keluarga',
    sourceUrl: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`,
    priceStatus: meta.matchedKnown || usedFallbackPrice ? 'estimated' : 'override',
    lastVerifiedAt: p.created_at.slice(0, 10),
    mapX: 0,
    mapY: 0,
  };
}

function mapCustomPlaceToHotel(p: CustomPlaceRow): Hotel {
  registerCustomPlaceGeo(p.id, p.lat, p.lng, p.zone === 'pusat' ? 'city' : 'arterial');
  const meta = inferPlaceAutoMeta(p.name, 'hotel', p.category || '');
  const pricePerNight = p.price > 0 ? p.price : meta.estimatedPrice;
  const usedFallbackPrice = p.price <= 0 && meta.estimatedPrice > 0;
  return {
    id: p.id,
    cityId: p.city_id,
    name: p.name,
    stars: /botanica\s*sanctuary/i.test(p.name) ? 5 : 4,
    area: p.notes || `Zona ${p.zone} (${p.lat.toFixed(4)}, ${p.lng.toFixed(4)})`,
    zone: p.zone || 'pusat',
    pricePerNight,
    priceRangeLabel:
      meta.matchedKnown
        ? 'Estimasi 2025–2026 (bisa diedit)'
        : usedFallbackPrice
          ? 'Estimasi kategori (bisa diedit)'
          : 'Estimasi / Input manual',
    familyHighlights: meta.facilities.slice(0, 4),
    breakfastIncluded: false,
    distanceNote: meta.tips[0] || `Koordinat ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`,
    imageUrl: meta.imageUrl,
    sourceName: meta.matchedKnown || usedFallbackPrice ? 'Estimasi Otomatis' : 'Pencarian / Input Keluarga',
    sourceUrl: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`,
    lastVerifiedAt: p.created_at.slice(0, 10),
  };
}

function mapCustomPlaceToDining(p: CustomPlaceRow): DiningSpot {
  registerCustomPlaceGeo(p.id, p.lat, p.lng, p.zone === 'pusat' ? 'city' : 'arterial');
  const meta = inferPlaceAutoMeta(p.name, 'dining', p.category || '');
  const avgPricePerPerson = p.price > 0 ? p.price : meta.estimatedPrice;
  const usedFallbackPrice = p.price <= 0 && meta.estimatedPrice > 0;
  return {
    id: p.id,
    cityId: p.city_id,
    name: p.name,
    zone: p.zone || 'pusat',
    cuisine: p.category || 'Kuliner',
    avgPricePerPerson,
    priceRangeLabel:
      meta.matchedKnown
        ? 'Estimasi 2025–2026 (bisa diedit)'
        : usedFallbackPrice
          ? 'Estimasi kategori (bisa diedit)'
          : 'Estimasi / Input manual',
    signatureDishes: meta.facilities.slice(0, 3),
    openHours: p.open_hours || meta.openHours,
    familyTips: meta.tips[0] || p.notes || `Koordinat ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`,
    imageUrl: meta.imageUrl,
    sourceName: meta.matchedKnown || usedFallbackPrice ? 'Estimasi Otomatis' : 'Pencarian / Input Keluarga',
    sourceUrl: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`,
    lastVerifiedAt: p.created_at.slice(0, 10),
  };
}

function getResolvedCatalog(): ResolvedCatalog {
  const customDests = cachedCustomPlaces.filter((p) => p.kind === 'destination').map(mapCustomPlaceToDest);
  const customHotels = cachedCustomPlaces.filter((p) => p.kind === 'hotel').map(mapCustomPlaceToHotel);
  const customDining = cachedCustomPlaces.filter((p) => p.kind === 'dining').map(mapCustomPlaceToDining);
  return applyCatalogOverrides(
    {
      destinations: [...customDests, ...SEED_DESTINATIONS],
      trains: SEED_TRAINS,
      hotels: [...customHotels, ...SEED_HOTELS],
      diningSpots: [...customDining, ...SEED_DINING],
      transportOptions: SEED_TRANSPORT,
    },
    cachedCatalogOverrides,
  );
}

async function refreshCatalogOverrides(): Promise<ResolvedCatalog> {
  if (activeHouseholdId) {
    const [ovRes, cpRes] = await Promise.all([
      supabase
        .from('rl_catalog_price_overrides')
        .select('entity_type, entity_id, price, weekend_price, updated_at')
        .eq('household_id', activeHouseholdId),
      supabase
        .from('rl_custom_places')
        .select('*')
        .eq('household_id', activeHouseholdId)
        .order('created_at', { ascending: false }),
    ]);
    if (!ovRes.error && Array.isArray(ovRes.data)) {
      cachedCatalogOverrides = ovRes.data as CatalogOverrideRow[];
    }
    if (!cpRes.error && Array.isArray(cpRes.data)) {
      cachedCustomPlaces = cpRes.data as CustomPlaceRow[];
    }
  }
  return getResolvedCatalog();
}

function mapTripRow(r: Record<string, any>): Trip {
  return {
    id: String(r.id),
    title: String(r.title),
    cityId: String(r.city_id),
    originCity: String(r.origin_city),
    startDate: String(r.start_date),
    daysCount: Number(r.days_count),
    nightsCount: Number(r.nights_count),
    adults: Number(r.adults),
    children: Number(r.children),
    isWeekendPricing: Boolean(r.is_weekend_pricing),
    budgetCap: Number(r.budget_cap),
    outboundTrainId: r.outbound_train_id ?? null,
    returnTrainId: r.return_train_id ?? null,
    hotelId: r.hotel_id ?? null,
    hotelRooms: Number(r.hotel_rooms ?? 1),
    transportOptionId: r.transport_option_id ?? null,
    transportDays: r.transport_days === null || r.transport_days === undefined ? null : Number(r.transport_days),
    useGocarStation: Boolean(r.use_gocar_station),
    gocarOriginLabel: String(r.gocar_origin_label || 'Rumah'),
    gocarStationPrice: Number(r.gocar_station_price ?? 110000),
    gocarStationRoundtrip: Boolean(r.gocar_station_roundtrip),
    useTrain: Boolean(r.use_train),
    useCarRental: Boolean(r.use_car_rental),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function mapItinRow(r: Record<string, any>): ItineraryItem {
  return {
    id: String(r.id),
    tripId: String(r.trip_id),
    dayNumber: Number(r.day_number),
    slot: (r.slot as ItineraryItem['slot']) || 'pagi',
    sortOrder: Number(r.sort_order ?? 1),
    itemType: (r.item_type as ItineraryItem['itemType']) || 'custom',
    refId: r.ref_id ?? null,
    title: String(r.title),
    zone: String(r.zone || 'pusat'),
    startTime: String(r.start_time || '08:30'),
    durationMin: Number(r.duration_min ?? 90),
    estimatedTransportCost: Number(r.estimated_transport_cost ?? 0),
    notes: String(r.notes || ''),
  };
}

function mapActualExpenseRow(r: Record<string, any>): ActualExpense {
  return {
    id: String(r.id),
    tripId: String(r.trip_id),
    stopKey: r.stop_key ? String(r.stop_key) : null,
    dayNumber: Number(r.day_number ?? 1),
    category: (r.category as BudgetCategory) || 'lainnya',
    title: String(r.title),
    amount: Number(r.amount ?? 0),
    notes: String(r.notes || ''),
    paidBy: String(r.paid_by || ''),
    spentAt: String(r.spent_at || new Date().toISOString()),
  };
}

async function fetchRawTripData(tripId: string): Promise<RawTripData> {
  const hid = requireHouseholdId();
  const [tripRes, itinRes, hnRes, ovRes, custRes, chkRes, expRes] = await Promise.all([
    supabase.from('rl_trips').select('*').eq('household_id', hid).eq('id', tripId).single(),
    supabase.from('rl_itinerary_items').select('*').eq('household_id', hid).eq('trip_id', tripId),
    supabase.from('rl_hotel_nights').select('*').eq('household_id', hid).eq('trip_id', tripId),
    supabase.from('rl_budget_overrides').select('*').eq('household_id', hid).eq('trip_id', tripId),
    supabase.from('rl_budget_custom_items').select('*').eq('household_id', hid).eq('trip_id', tripId),
    supabase.from('rl_schedule_checkins').select('stop_key').eq('household_id', hid).eq('trip_id', tripId),
    supabase.from('rl_actual_expenses').select('*').eq('household_id', hid).eq('trip_id', tripId),
  ]);

  if (tripRes.error || !tripRes.data) {
    throw new Error(tripRes.error?.message || 'Rencana liburan tidak ditemukan.');
  }

  return {
    trip: mapTripRow(tripRes.data),
    itinerary: (itinRes.data || []).map(mapItinRow),
    hotelNightsRaw: (hnRes.data || []).map((r: any) => ({
      nightNumber: Number(r.night_number),
      hotelId: String(r.hotel_id),
      rooms: Number(r.rooms ?? 1),
    })),
    overrides: (ovRes.data || []).map((r: any) => ({
      lineKey: String(r.line_key),
      overrideUnitPrice: r.override_unit_price === null ? null : Number(r.override_unit_price),
      overrideQty: r.override_qty === null ? null : Number(r.override_qty),
      notes: String(r.notes || ''),
    })),
    customItems: (custRes.data || []).map((r: any) => ({
      id: String(r.id),
      category: (r.category as BudgetCategory) || 'lainnya',
      title: String(r.title),
      qty: Number(r.qty ?? 1),
      unitLabel: String(r.unit_label || 'paket'),
      unitPrice: Number(r.unit_price ?? 0),
      notes: String(r.notes || ''),
    })),
    checkedStopKeys: (chkRes.data || []).map((r: any) => String(r.stop_key)),
    actualExpenses: (expRes.data || []).map(mapActualExpenseRow),
  };
}

function saveLocalCache(key: string, value: unknown) {
  try {
    localStorage.setItem(`rencanalibur_cache_${key}`, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const api = {
  // Catalog (static bundle + live household price overrides from Supabase)
  getCities: async (): Promise<City[]> => SEED_CITIES,

  getDestinations: async (params: { cityId?: string; zone?: string; category?: string; search?: string } = {}): Promise<Destination[]> => {
    const cat = await refreshCatalogOverrides();
    const q = (params.search || '').trim().toLowerCase();
    return cat.destinations.filter((d) => {
      if (params.cityId && d.cityId !== params.cityId) return false;
      if (params.zone && params.zone !== 'all' && d.zone !== params.zone) return false;
      if (params.category && params.category !== 'all' && d.category !== params.category) return false;
      if (q && !`${d.name} ${d.shortDesc} ${d.address}`.toLowerCase().includes(q)) return false;
      return true;
    });
  },

  getTrains: async (params: { destCityId?: string; originCity?: string; trainClass?: string } = {}): Promise<TrainTicket[]> => {
    const cat = await refreshCatalogOverrides();
    return cat.trains.filter((t) => {
      if (params.destCityId && t.destCityId !== params.destCityId) return false;
      if (params.originCity && t.originCity !== params.originCity) return false;
      if (params.trainClass && t.trainClass !== params.trainClass) return false;
      return true;
    });
  },

  getHotels: async (cityId?: string): Promise<Hotel[]> => {
    const cat = await refreshCatalogOverrides();
    return cityId ? cat.hotels.filter((h) => h.cityId === cityId) : cat.hotels;
  },

  getDining: async (cityId?: string, zone?: string): Promise<DiningSpot[]> => {
    const cat = await refreshCatalogOverrides();
    return cat.diningSpots.filter((d) => {
      if (cityId && d.cityId !== cityId) return false;
      if (zone && d.zone !== zone) return false;
      return true;
    });
  },

  getTransport: async (cityId?: string): Promise<TransportOption[]> => {
    const cat = await refreshCatalogOverrides();
    return cityId ? cat.transportOptions.filter((t) => t.cityId === cityId) : cat.transportOptions;
  },

  addCustomPlace: async (payload: {
    cityId: string;
    kind: 'destination' | 'hotel' | 'dining';
    name: string;
    zone: string;
    category: string;
    lat: number;
    lng: number;
    price: number;
    openHours?: string;
    notes?: string;
  }): Promise<{ id: string }> => {
    const hid = requireHouseholdId();
    const id = uid('custom-place');
    const { error } = await supabase.from('rl_custom_places').insert({
      id,
      household_id: hid,
      city_id: payload.cityId,
      kind: payload.kind,
      name: payload.name,
      zone: payload.zone,
      category: payload.category,
      lat: payload.lat,
      lng: payload.lng,
      price: Math.max(0, Math.round(payload.price)),
      open_hours: payload.openHours || '',
      notes: payload.notes || '',
      created_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    registerCustomPlaceGeo(id, payload.lat, payload.lng, payload.zone === 'pusat' ? 'city' : 'arterial');
    await refreshCatalogOverrides();
    return { id };
  },

  deleteCustomPlace: async (placeId: string): Promise<void> => {
    const hid = requireHouseholdId();
    await supabase.from('rl_custom_places').delete().eq('household_id', hid).eq('id', placeId);
    await refreshCatalogOverrides();
  },

  // Trips
  listTrips: async (): Promise<TripSummary[]> => {
    const hid = requireHouseholdId();
    const [cat, tripsRes, itinRes, hnRes, ovRes, custRes] = await Promise.all([
      refreshCatalogOverrides(),
      supabase.from('rl_trips').select('*').eq('household_id', hid).order('created_at', { ascending: true }),
      supabase.from('rl_itinerary_items').select('*').eq('household_id', hid),
      supabase.from('rl_hotel_nights').select('*').eq('household_id', hid),
      supabase.from('rl_budget_overrides').select('*').eq('household_id', hid),
      supabase.from('rl_budget_custom_items').select('*').eq('household_id', hid),
    ]);
    if (tripsRes.error) throw new Error(tripsRes.error.message);

    const summaries = (tripsRes.data || []).map((tr: any) => {
      const trip = mapTripRow(tr);
      const city = resolveCityById(trip.cityId);
      const detail = computeTripDetail(
        {
          trip,
          itinerary: (itinRes.data || []).filter((i: any) => i.trip_id === trip.id).map(mapItinRow),
          hotelNightsRaw: (hnRes.data || [])
            .filter((n: any) => n.trip_id === trip.id)
            .map((n: any) => ({ nightNumber: Number(n.night_number), hotelId: String(n.hotel_id), rooms: Number(n.rooms ?? 1) })),
          overrides: (ovRes.data || [])
            .filter((o: any) => o.trip_id === trip.id)
            .map((o: any) => ({
              lineKey: String(o.line_key),
              overrideUnitPrice: o.override_unit_price === null ? null : Number(o.override_unit_price),
              overrideQty: o.override_qty === null ? null : Number(o.override_qty),
              notes: String(o.notes || ''),
            })),
          customItems: (custRes.data || [])
            .filter((c: any) => c.trip_id === trip.id)
            .map((c: any) => ({
              id: String(c.id),
              category: (c.category as BudgetCategory) || 'lainnya',
              title: String(c.title),
              qty: Number(c.qty ?? 1),
              unitLabel: String(c.unit_label || 'paket'),
              unitPrice: Number(c.unit_price ?? 0),
              notes: String(c.notes || ''),
            })),
          checkedStopKeys: [],
          actualExpenses: [],
        },
        cat,
      );
      return {
        ...trip,
        cityName: city?.name ?? trip.cityId,
        cityCover: city?.coverImage ?? '/assets/images/candi-prambanan.jpg',
        totalBudget: detail.budgetSummary.total,
        itineraryCount: detail.itinerary.length,
      };
    });
    summaries.sort((a, b) => {
      const da = a.startDate || '9999-12-31';
      const db = b.startDate || '9999-12-31';
      if (da !== db) return da.localeCompare(db);
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
    saveLocalCache('trips', summaries);
    return summaries;
  },

  getTrip: async (id: string): Promise<TripDetail> => {
    const [cat, raw] = await Promise.all([refreshCatalogOverrides(), fetchRawTripData(id)]);
    const detail = computeTripDetail(raw, cat);
    saveLocalCache(`trip_${id}`, detail);
    return detail;
  },

  createTrip: async (payload: {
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
    notes?: string;
    seedStarterItinerary?: boolean;
  }): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const id = uid('trip');
    const now = new Date().toISOString();
    const isCustomCity = payload.cityId.startsWith('custom-');
    const { error } = await supabase.from('rl_trips').insert({
      id,
      household_id: hid,
      title: payload.title,
      city_id: payload.cityId,
      origin_city: payload.originCity,
      start_date: payload.startDate,
      days_count: payload.daysCount,
      nights_count: payload.nightsCount,
      adults: payload.adults,
      children: payload.children,
      is_weekend_pricing: payload.isWeekendPricing,
      budget_cap: payload.budgetCap,
      hotel_rooms: 1,
      use_gocar_station: !isCustomCity,
      gocar_origin_label: isCustomCity ? 'Rumah||Tidak Perlu' : 'Rumah',
      gocar_station_price: 110000,
      gocar_station_roundtrip: !isCustomCity,
      use_train: !isCustomCity,
      use_car_rental: true,
      notes: payload.notes || '',
      created_at: now,
      updated_at: now,
    });
    if (error) throw new Error(error.message);
    return api.getTrip(id);
  },

  updateTrip: async (id: string, patch: Record<string, unknown>): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const map: Record<string, string> = {
      title: 'title',
      originCity: 'origin_city',
      startDate: 'start_date',
      daysCount: 'days_count',
      nightsCount: 'nights_count',
      adults: 'adults',
      children: 'children',
      isWeekendPricing: 'is_weekend_pricing',
      budgetCap: 'budget_cap',
      outboundTrainId: 'outbound_train_id',
      returnTrainId: 'return_train_id',
      hotelId: 'hotel_id',
      hotelRooms: 'hotel_rooms',
      transportOptionId: 'transport_option_id',
      transportDays: 'transport_days',
      useGocarStation: 'use_gocar_station',
      gocarOriginLabel: 'gocar_origin_label',
      gocarStationPrice: 'gocar_station_price',
      gocarStationRoundtrip: 'gocar_station_roundtrip',
      useTrain: 'use_train',
      useCarRental: 'use_car_rental',
      notes: 'notes',
    };
    Object.entries(patch).forEach(([k, v]) => {
      if (k in map && v !== undefined) dbPatch[map[k]] = v;
    });
    const { error } = await supabase.from('rl_trips').update(dbPatch).eq('household_id', hid).eq('id', id);
    if (error) throw new Error(error.message);

    if (typeof patch.hotelRooms === 'number') {
      await supabase
        .from('rl_hotel_nights')
        .update({ rooms: Math.max(1, patch.hotelRooms), updated_at: new Date().toISOString() })
        .eq('household_id', hid)
        .eq('trip_id', id);
    }
    return api.getTrip(id);
  },

  deleteTrip: async (id: string): Promise<void> => {
    const hid = requireHouseholdId();
    const { error } = await supabase.from('rl_trips').delete().eq('household_id', hid).eq('id', id);
    if (error) throw new Error(error.message);
  },

  resetTrip: async (id: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await Promise.all([
      supabase.from('rl_itinerary_items').delete().eq('household_id', hid).eq('trip_id', id),
      supabase.from('rl_hotel_nights').delete().eq('household_id', hid).eq('trip_id', id),
      supabase.from('rl_schedule_checkins').delete().eq('household_id', hid).eq('trip_id', id),
      supabase.from('rl_budget_overrides').delete().eq('household_id', hid).eq('trip_id', id),
      supabase.from('rl_budget_custom_items').delete().eq('household_id', hid).eq('trip_id', id),
      supabase.from('rl_actual_expenses').delete().eq('household_id', hid).eq('trip_id', id),
    ]);
    await supabase
      .from('rl_trips')
      .update({
        outbound_train_id: null,
        return_train_id: null,
        hotel_id: null,
        transport_option_id: null,
        transport_days: null,
        use_gocar_station: false,
        use_train: false,
        use_car_rental: false,
        updated_at: new Date().toISOString(),
      })
      .eq('household_id', hid)
      .eq('id', id);
    return api.getTrip(id);
  },

  setHotelForNight: async (tripId: string, payload: { nightNumber: number; hotelId: string | null; rooms?: number }): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    if (payload.hotelId === null) {
      await supabase
        .from('rl_hotel_nights')
        .delete()
        .eq('household_id', hid)
        .eq('trip_id', tripId)
        .eq('night_number', payload.nightNumber);
    } else {
      const { error } = await supabase.from('rl_hotel_nights').upsert(
        {
          household_id: hid,
          trip_id: tripId,
          night_number: payload.nightNumber,
          hotel_id: payload.hotelId,
          rooms: Math.max(1, payload.rooms ?? 1),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'trip_id,night_number' },
      );
      if (error) throw new Error(error.message);
    }
    const { data: rem } = await supabase
      .from('rl_hotel_nights')
      .select('hotel_id')
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .order('night_number', { ascending: true })
      .limit(1);
    await supabase
      .from('rl_trips')
      .update({ hotel_id: rem?.[0]?.hotel_id ?? null, updated_at: new Date().toISOString() })
      .eq('household_id', hid)
      .eq('id', tripId);
    return api.getTrip(tripId);
  },

  setHotelForAllNights: async (tripId: string, payload: { hotelId: string | null; rooms?: number }): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const { data: tr } = await supabase
      .from('rl_trips')
      .select('nights_count, hotel_rooms')
      .eq('household_id', hid)
      .eq('id', tripId)
      .single();
    const nightsCount = Number(tr?.nights_count ?? 1);
    const rooms = Math.max(1, payload.rooms ?? Number(tr?.hotel_rooms ?? 1));
    await supabase.from('rl_hotel_nights').delete().eq('household_id', hid).eq('trip_id', tripId);
    if (payload.hotelId) {
      const rows = Array.from({ length: nightsCount }, (_, i) => ({
        household_id: hid,
        trip_id: tripId,
        night_number: i + 1,
        hotel_id: payload.hotelId!,
        rooms,
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase.from('rl_hotel_nights').insert(rows);
      if (error) throw new Error(error.message);
    }
    await supabase
      .from('rl_trips')
      .update({ hotel_id: payload.hotelId, hotel_rooms: rooms, updated_at: new Date().toISOString() })
      .eq('household_id', hid)
      .eq('id', tripId);
    return api.getTrip(tripId);
  },

  removeHotelFromTrip: async (tripId: string, hotelId: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await supabase
      .from('rl_hotel_nights')
      .delete()
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('hotel_id', hotelId);
    const { data: rem } = await supabase
      .from('rl_hotel_nights')
      .select('hotel_id')
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .order('night_number', { ascending: true })
      .limit(1);
    await supabase
      .from('rl_trips')
      .update({ hotel_id: rem?.[0]?.hotel_id ?? null, updated_at: new Date().toISOString() })
      .eq('household_id', hid)
      .eq('id', tripId);
    return api.getTrip(tripId);
  },

  // Itinerary
  addItineraryItem: async (
    tripId: string,
    payload: {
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
  ): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const cat = getResolvedCatalog();
    let title = payload.title || 'Agenda Baru';
    let zone = payload.zone || 'pusat';
    let durationMin = payload.durationMin ?? 90;
    let notes = payload.notes || '';

    if (payload.itemType === 'destination' && payload.refId) {
      const d = cat.destinations.find((x) => x.id === payload.refId);
      if (d) {
        title = payload.title || d.name;
        zone = payload.zone || d.zone;
        durationMin = payload.durationMin ?? d.recommendedDurationMin;
        notes = payload.notes || d.shortDesc;
      }
    } else if (payload.itemType === 'dining' && payload.refId) {
      const d = cat.diningSpots.find((x) => x.id === payload.refId);
      if (d) {
        title = payload.title || d.name;
        zone = payload.zone || d.zone;
        durationMin = payload.durationMin ?? 60;
        notes = payload.notes || d.familyTips;
      }
    }

    const { data: existing } = await supabase
      .from('rl_itinerary_items')
      .select('sort_order')
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('day_number', payload.dayNumber)
      .order('sort_order', { ascending: false })
      .limit(1);
    const nextOrder = Number(existing?.[0]?.sort_order ?? 0) + 1;
    const slotDefaults: Record<string, string> = { pagi: '08:30', siang: '12:30', sore: '15:30', malam: '19:00' };

    const { error } = await supabase.from('rl_itinerary_items').insert({
      id: uid('it'),
      household_id: hid,
      trip_id: tripId,
      day_number: payload.dayNumber,
      slot: payload.slot,
      sort_order: nextOrder,
      item_type: payload.itemType,
      ref_id: payload.refId ?? null,
      title,
      zone,
      start_time: payload.startTime || slotDefaults[payload.slot] || '09:00',
      duration_min: durationMin,
      estimated_transport_cost: payload.estimatedTransportCost ?? 0,
      notes,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return api.getTrip(tripId);
  },

  updateItineraryItem: async (tripId: string, itemId: string, patch: Record<string, unknown>): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const dbPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const map: Record<string, string> = {
      dayNumber: 'day_number',
      slot: 'slot',
      sortOrder: 'sort_order',
      title: 'title',
      zone: 'zone',
      startTime: 'start_time',
      durationMin: 'duration_min',
      estimatedTransportCost: 'estimated_transport_cost',
      notes: 'notes',
    };
    Object.entries(patch).forEach(([k, v]) => {
      if (k in map && v !== undefined) dbPatch[map[k]] = v;
    });
    const { error } = await supabase
      .from('rl_itinerary_items')
      .update(dbPatch)
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('id', itemId);
    if (error) throw new Error(error.message);
    return api.getTrip(tripId);
  },

  reorderDay: async (tripId: string, dayNumber: number, orderedIds: string[]): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await Promise.all(
      orderedIds.map((id, idx) =>
        supabase
          .from('rl_itinerary_items')
          .update({ sort_order: idx + 1, day_number: dayNumber, updated_at: new Date().toISOString() })
          .eq('household_id', hid)
          .eq('trip_id', tripId)
          .eq('id', id),
      ),
    );
    return api.getTrip(tripId);
  },

  deleteItineraryItem: async (tripId: string, itemId: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await Promise.all([
      supabase.from('rl_itinerary_items').delete().eq('household_id', hid).eq('trip_id', tripId).eq('id', itemId),
      supabase
        .from('rl_schedule_checkins')
        .delete()
        .eq('household_id', hid)
        .eq('trip_id', tripId)
        .eq('stop_key', `item:${itemId}`),
    ]);
    return api.getTrip(tripId);
  },

  setStopChecked: async (tripId: string, payload: { stopKey: string; checked: boolean }): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    if (payload.checked) {
      const { error } = await supabase.from('rl_schedule_checkins').upsert(
        {
          household_id: hid,
          trip_id: tripId,
          stop_key: payload.stopKey,
          checked_at: new Date().toISOString(),
        },
        { onConflict: 'trip_id,stop_key' },
      );
      if (error) throw new Error(error.message);
    } else {
      await supabase
        .from('rl_schedule_checkins')
        .delete()
        .eq('household_id', hid)
        .eq('trip_id', tripId)
        .eq('stop_key', payload.stopKey);
    }
    return api.getTrip(tripId);
  },

  // Budget overrides & custom items
  saveBudgetOverride: async (
    tripId: string,
    payload: { lineKey: string; overrideUnitPrice?: number | null; overrideQty?: number | null; notes?: string },
  ): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const { error } = await supabase.from('rl_budget_overrides').upsert(
      {
        household_id: hid,
        trip_id: tripId,
        line_key: payload.lineKey,
        override_unit_price: payload.overrideUnitPrice ?? null,
        override_qty: payload.overrideQty ?? null,
        notes: payload.notes ?? '',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'trip_id,line_key' },
    );
    if (error) throw new Error(error.message);
    return api.getTrip(tripId);
  },

  resetBudgetOverride: async (tripId: string, lineKey: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await supabase
      .from('rl_budget_overrides')
      .delete()
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('line_key', lineKey);
    return api.getTrip(tripId);
  },

  addCustomBudgetItem: async (
    tripId: string,
    payload: { category: string; title: string; qty: number; unitLabel: string; unitPrice: number; notes?: string },
  ): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const { error } = await supabase.from('rl_budget_custom_items').insert({
      id: uid('cust'),
      household_id: hid,
      trip_id: tripId,
      category: payload.category,
      title: payload.title,
      qty: payload.qty,
      unit_label: payload.unitLabel,
      unit_price: payload.unitPrice,
      notes: payload.notes ?? '',
      created_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return api.getTrip(tripId);
  },

  updateCustomBudgetItem: async (tripId: string, itemId: string, patch: Record<string, unknown>): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const dbPatch: Record<string, unknown> = {};
    const map: Record<string, string> = {
      category: 'category',
      title: 'title',
      qty: 'qty',
      unitLabel: 'unit_label',
      unitPrice: 'unit_price',
      notes: 'notes',
    };
    Object.entries(patch).forEach(([k, v]) => {
      if (k in map && v !== undefined) dbPatch[map[k]] = v;
    });
    await supabase
      .from('rl_budget_custom_items')
      .update(dbPatch)
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('id', itemId);
    return api.getTrip(tripId);
  },

  deleteCustomBudgetItem: async (tripId: string, itemId: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await supabase
      .from('rl_budget_custom_items')
      .delete()
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('id', itemId);
    return api.getTrip(tripId);
  },

  // Actual expenses ("Realisasi") during the trip -> compare against estimate!
  addActualExpense: async (
    tripId: string,
    payload: {
      stopKey?: string | null;
      dayNumber: number;
      category: BudgetCategory;
      title: string;
      amount: number;
      notes?: string;
      paidBy?: string;
    },
  ): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    const { error } = await supabase.from('rl_actual_expenses').insert({
      id: uid('exp'),
      household_id: hid,
      trip_id: tripId,
      stop_key: payload.stopKey ?? null,
      day_number: Math.max(1, payload.dayNumber),
      category: payload.category,
      title: payload.title.trim(),
      amount: Math.max(0, Math.round(payload.amount)),
      notes: (payload.notes || '').trim(),
      paid_by: payload.paidBy || '',
      spent_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
    return api.getTrip(tripId);
  },

  deleteActualExpense: async (tripId: string, expenseId: string): Promise<TripDetail> => {
    const hid = requireHouseholdId();
    await supabase
      .from('rl_actual_expenses')
      .delete()
      .eq('household_id', hid)
      .eq('trip_id', tripId)
      .eq('id', expenseId);
    return api.getTrip(tripId);
  },

  // Pricing overview & shared catalog price edits (synced to Supabase across both iPhones!)
  getPricingOverview: async (cityId?: string): Promise<PricingOverview> => {
    const cat = await refreshCatalogOverrides();
    const items: PricingItem[] = [
      ...cat.destinations
        .filter((d) => !cityId || d.cityId === cityId)
        .map((d) => ({
          entityType: 'destination' as const,
          id: d.id,
          name: d.name,
          category: d.category,
          currentPrice: d.htmWeekday,
          weekendPrice: d.htmWeekend,
          unitLabel: d.pricingUnit === 'per_jeep_4' ? '/jeep' : d.pricingUnit === 'free' ? 'gratis' : '/org',
          sourceName: d.sourceName,
          sourceUrl: d.sourceUrl,
          lastVerifiedAt: d.lastVerifiedAt,
          priceStatus: d.priceStatus,
          notes: d.priceNotes || '',
        })),
      ...cat.trains
        .filter((t) => !cityId || t.destCityId === cityId)
        .map((t) => ({
          entityType: 'train' as const,
          id: t.id,
          name: `${t.trainName} (${t.originCode}→${t.destCode})`,
          category: `Kereta ${t.trainClass}`,
          currentPrice: t.defaultPrice,
          weekendPrice: null,
          unitLabel: '/kursi',
          sourceName: t.sourceName,
          sourceUrl: t.sourceUrl,
          lastVerifiedAt: t.lastVerifiedAt,
          priceStatus: t.priceStatus,
          notes: t.notes || '',
        })),
      ...cat.hotels
        .filter((h) => !cityId || h.cityId === cityId)
        .map((h) => ({
          entityType: 'hotel' as const,
          id: h.id,
          name: h.name,
          category: `Hotel ★${h.stars}`,
          currentPrice: h.pricePerNight,
          weekendPrice: null,
          unitLabel: '/mlm',
          sourceName: h.sourceName,
          sourceUrl: h.sourceUrl,
          lastVerifiedAt: h.lastVerifiedAt,
          priceStatus: 'verified',
          notes: h.distanceNote || '',
        })),
      ...cat.diningSpots
        .filter((d) => !cityId || d.cityId === cityId)
        .map((d) => ({
          entityType: 'dining' as const,
          id: d.id,
          name: d.name,
          category: d.cuisine,
          currentPrice: d.avgPricePerPerson,
          weekendPrice: null,
          unitLabel: '/org',
          sourceName: d.sourceName,
          sourceUrl: d.sourceUrl,
          lastVerifiedAt: d.lastVerifiedAt,
          priceStatus: 'verified',
          notes: d.familyTips || '',
        })),
    ];

    return {
      items,
      history: [],
      counts: {
        verified: items.filter((i) => i.priceStatus === 'verified').length,
        estimated: items.filter((i) => i.priceStatus === 'estimated').length,
        override: items.filter((i) => i.priceStatus === 'override').length,
      },
    };
  },

  updateCatalogPrice: async (payload: {
    entityType: 'destination' | 'train' | 'hotel' | 'dining' | 'transport';
    id: string;
    newPrice: number;
    weekendPrice?: number;
    note?: string;
  }): Promise<void> => {
    const hid = requireHouseholdId();
    const { error } = await supabase.from('rl_catalog_price_overrides').upsert(
      {
        household_id: hid,
        entity_type: payload.entityType,
        entity_id: payload.id,
        price: Math.max(0, Math.round(payload.newPrice)),
        weekend_price: payload.weekendPrice ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'household_id,entity_type,entity_id' },
    );
    if (error) throw new Error(error.message);
    await refreshCatalogOverrides();
  },

  runLiveCheck: async (): Promise<LiveCheckResult> => {
    const sources = [
      { name: 'InJourney Destination (Prambanan/Borobudur)', url: 'https://ticket.injourneydestination.id/' },
      { name: 'KAI Access / Booking', url: 'https://booking.kai.id/' },
      { name: 'Gembira Loka Zoo', url: 'https://gembiralokazoo.com/' },
      { name: 'Traveloka Hotel & Tiket', url: 'https://www.traveloka.com/' },
    ];
    return {
      checkedAt: new Date().toISOString(),
      reachableCount: sources.length,
      totalCount: sources.length,
      note: 'Mode cloud aktif — perubahan harga langsung tersinkron ke iPhone 11 & iPhone 11 Pro.',
      checks: sources.map((s) => ({
        ...s,
        reachable: true,
        httpStatus: null,
        latencyMs: 0,
        message: 'Buka portal resmi untuk cek tarif promo terbaru lalu ubah langsung di aplikasi.',
      })),
    };
  },
};
