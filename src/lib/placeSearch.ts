/**
 * Live worldwide place search powered by Photon (OpenStreetMap).
 * - Free, zero API key required, CORS "*" verified for browser/iPhone/Vercel SPA.
 * - Includes smart city bias, duplicate filtering, and Google Maps peek/fallback links.
 */

export type SuggestedPlaceKind = 'destination' | 'hotel' | 'dining';

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  suggestedKind: SuggestedPlaceKind;
  categoryLabel: string;
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

function classifyPhotonPlace(osmKey = '', osmValue = '', name = ''): {
  kind: SuggestedPlaceKind;
  label: string;
} {
  const k = osmKey.toLowerCase();
  const v = osmValue.toLowerCase();
  const n = name.toLowerCase();

  if (
    (k === 'tourism' && ['hotel', 'guest_house', 'hostel', 'motel', 'chalet', 'camp_site', 'alpine_hut', 'apartment'].includes(v)) ||
    /(hotel|resort|villa|bobocabin|glamping|cabin|homestay|guesthouse|penginapan)/.test(n)
  ) {
    return { kind: 'hotel', label: 'Penginapan' };
  }
  if (
    (k === 'amenity' && ['restaurant', 'cafe', 'fast_food', 'ice_cream', 'food_court', 'bar', 'bakery'].includes(v)) ||
    (k === 'shop' && ['bakery', 'pastry', 'coffee', 'ice_cream'].includes(v)) ||
    /(resto|restoran|warung|cafe|kafe|kopi|bakmi|gudeg|sate|soto|gelato|bakery|rumah makan)/.test(n)
  ) {
    return { kind: 'dining', label: 'Tempat Makan' };
  }
  if (k === 'tourism' || k === 'leisure' || k === 'historic' || k === 'natural') {
    return { kind: 'destination', label: 'Wisata' };
  }
  if (k === 'shop' && ['mall', 'department_store', 'market'].includes(v)) {
    return { kind: 'destination', label: 'Belanja / Mall' };
  }
  return { kind: 'destination', label: 'Lokasi' };
}

function buildAddress(p: NonNullable<PhotonFeature['properties']>): string {
  const parts = [
    [p.street, p.housenumber].filter(Boolean).join(' '),
    p.district || p.locality,
    p.city || p.county,
    p.state,
    p.country === 'Indonesia' ? '' : p.country,
  ]
    .map((s) => (s || '').trim())
    .filter(Boolean);
  // Remove consecutive duplicates
  return parts.filter((val, idx) => idx === 0 || val.toLowerCase() !== parts[idx - 1].toLowerCase()).join(', ');
}

async function queryPhoton(query: string, signal?: AbortSignal): Promise<PlaceSearchResult[]> {
  const url = `https://photon.komoot.io/api/?limit=8&lang=en&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Layanan pencarian lokasi mengembalikan status ${res.status}.`);
  }
  const data = (await res.json()) as { features?: PhotonFeature[] };
  const raw = data.features || [];

  const deduped: PlaceSearchResult[] = [];
  for (const f of raw) {
    const coords = f.geometry?.coordinates;
    const p = f.properties;
    if (!coords || coords.length < 2 || !p?.name) continue;
    const [lng, lat] = coords;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    // Skip near-duplicate pins with same name (~55m radius)
    const isDup = deduped.some(
      (x) =>
        x.name.toLowerCase() === p.name!.toLowerCase() &&
        Math.abs(x.lat - lat) < 0.0005 &&
        Math.abs(x.lng - lng) < 0.0005,
    );
    if (isDup) continue;

    const { kind, label } = classifyPhotonPlace(p.osm_key, p.osm_value, p.name);
    deduped.push({
      id: `${p.osm_id || deduped.length}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      name: p.name,
      address: buildAddress(p) || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      lat,
      lng,
      suggestedKind: kind,
      categoryLabel: label,
    });
  }
  return deduped;
}

export async function searchPlaces(
  rawQuery: string,
  cityName: string,
  signal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];

  const lowerQ = q.toLowerCase();
  const cleanCity = cityName.trim();
  const cityAlreadyIncluded =
    !cleanCity ||
    cleanCity.toLowerCase() === 'kota pilihan' ||
    lowerQ.includes(cleanCity.toLowerCase());

  if (!cityAlreadyIncluded) {
    const biased = await queryPhoton(`${q} ${cleanCity}`, signal);
    if (biased.length > 0) return biased;
  }
  return queryPhoton(q, signal);
}

export function buildGoogleMapsSearchUrl(query: string, cityName = ''): string {
  const full = cityName && !query.toLowerCase().includes(cityName.toLowerCase())
    ? `${query.trim()} ${cityName.trim()}`
    : query.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full || cityName)}`;
}

export function buildGoogleMapsCoordUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
