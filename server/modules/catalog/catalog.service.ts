import { CatalogRepository } from './catalog.repository.js';
import { NotFoundError } from '../../shared/errors.js';

function safeJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function mapDestination(d: ReturnType<CatalogRepository['listDestinations']>[number]) {
  return {
    id: d.id,
    cityId: d.city_id,
    name: d.name,
    slug: d.slug,
    zone: d.zone,
    category: d.category,
    imageUrl: d.image_url,
    shortDesc: d.short_desc,
    description: d.description,
    address: d.address,
    openHours: d.open_hours,
    recommendedDurationMin: d.recommended_duration_min,
    familyScore: d.family_score,
    facilities: safeJson<string[]>(d.facilities_json, []),
    tips: safeJson<string[]>(d.tips_json, []),
    htmWeekday: d.htm_weekday,
    htmWeekend: d.htm_weekend,
    htmChildWeekday: d.htm_child_weekday,
    htmChildWeekend: d.htm_child_weekend,
    htmForeigner: d.htm_foreigner,
    parkingCar: d.parking_car,
    pricingUnit: d.pricing_unit,
    priceNotes: d.price_notes,
    sourceName: d.source_name,
    sourceUrl: d.source_url,
    priceStatus: d.price_status,
    lastVerifiedAt: d.last_verified_at,
    mapX: d.map_x,
    mapY: d.map_y,
  };
}

export function mapTrain(t: ReturnType<CatalogRepository['listTrains']>[number]) {
  return {
    id: t.id,
    originCity: t.origin_city,
    originStation: t.origin_station,
    originCode: t.origin_code,
    destCityId: t.dest_city_id,
    destStation: t.dest_station,
    destCode: t.dest_code,
    trainName: t.train_name,
    trainClass: t.train_class,
    departTime: t.depart_time,
    arriveTime: t.arrive_time,
    durationMin: t.duration_min,
    priceMin: t.price_min,
    priceMax: t.price_max,
    defaultPrice: t.default_price,
    facilities: safeJson<string[]>(t.facilities_json, []),
    notes: t.notes,
    sourceName: t.source_name,
    sourceUrl: t.source_url,
    priceStatus: t.price_status,
    lastVerifiedAt: t.last_verified_at,
  };
}

export function mapHotel(h: ReturnType<CatalogRepository['listHotels']>[number]) {
  return {
    id: h.id,
    cityId: h.city_id,
    name: h.name,
    stars: h.stars,
    area: h.area,
    zone: h.zone,
    pricePerNight: h.price_per_night,
    priceRangeLabel: h.price_range_label,
    familyHighlights: safeJson<string[]>(h.family_highlights_json, []),
    breakfastIncluded: Boolean(h.breakfast_included),
    distanceNote: h.distance_note,
    imageUrl: h.image_url,
    sourceName: h.source_name,
    sourceUrl: h.source_url,
    lastVerifiedAt: h.last_verified_at,
  };
}

export function mapDining(d: ReturnType<CatalogRepository['listDining']>[number]) {
  return {
    id: d.id,
    cityId: d.city_id,
    name: d.name,
    zone: d.zone,
    cuisine: d.cuisine,
    avgPricePerPerson: d.avg_price_per_person,
    priceRangeLabel: d.price_range_label,
    signatureDishes: safeJson<string[]>(d.signature_dishes_json, []),
    openHours: d.open_hours,
    familyTips: d.family_tips,
    imageUrl: d.image_url,
    sourceName: d.source_name,
    sourceUrl: d.source_url,
    lastVerifiedAt: d.last_verified_at,
  };
}

export function mapTransport(tr: ReturnType<CatalogRepository['listTransport']>[number]) {
  return {
    id: tr.id,
    cityId: tr.city_id,
    name: tr.name,
    provider: tr.provider,
    unitType: tr.unit_type,
    unitLabel: tr.unit_label,
    defaultPrice: tr.default_price,
    priceRangeLabel: tr.price_range_label,
    includes: safeJson<string[]>(tr.includes_json, []),
    excludes: safeJson<string[]>(tr.excludes_json, []),
    recommendedFor: tr.recommended_for,
    sourceName: tr.source_name,
    sourceUrl: tr.source_url,
    lastVerifiedAt: tr.last_verified_at,
  };
}

export class CatalogService {
  constructor(private readonly repo: CatalogRepository) {}

  getCities() {
    return this.repo.listCities().map((c) => ({
      id: c.id,
      name: c.name,
      province: c.province,
      code: c.code,
      stationName: c.station_name,
      stationCode: c.station_code,
      coverImage: c.cover_image,
      summary: c.summary,
      zones: safeJson<{ id: string; label: string; desc: string; color: string }[]>(c.zones_json, []),
    }));
  }

  getDestinations(filters: { cityId?: string; zone?: string; category?: string; search?: string }) {
    return this.repo.listDestinations(filters).map(mapDestination);
  }

  getDestination(id: string) {
    const row = this.repo.getDestinationById(id);
    if (!row) throw new NotFoundError('Destinasi', id);
    return mapDestination(row);
  }

  getTrains(filters: { destCityId?: string; originCity?: string; trainClass?: string }) {
    return this.repo.listTrains(filters).map(mapTrain);
  }

  getHotels(cityId?: string) {
    return this.repo.listHotels(cityId).map(mapHotel);
  }

  getDining(cityId?: string, zone?: string) {
    return this.repo.listDining(cityId, zone).map(mapDining);
  }

  getTransport(cityId?: string) {
    return this.repo.listTransport(cityId).map(mapTransport);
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
    return mapDestination(this.repo.updateDestinationPrice(id, payload));
  }
}
