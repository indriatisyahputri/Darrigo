/**
 * Multi-engine live place search:
 * 1) Primary: Esri ArcGIS World Geocoder (enterprise CDN, CORS "*", rich Indonesian POIs,
 *    proximity-biased by active city center, zero API key required!)
 * 2) Secondary: Photon / OpenStreetMap (short 3.5s timeout, merged & deduplicated)
 * Plus optional Google Maps short-link resolver via Supabase Edge Function `rl-resolve-map-link`.
 */
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase';

export type SuggestedPlaceKind = 'destination' | 'hotel' | 'dining';

export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  suggestedKind: SuggestedPlaceKind;
  categoryLabel: string;
  source: 'arcgis' | 'osm';
}

// Proximity centers [lng, lat] for common Indonesian & regional vacation cities
const CITY_CENTERS: Array<[RegExp, [number, number]]> = [
  [/yogyakarta|jogja|sleman|bantul|gunungkidul|kulon progo/i, [110.3695, -7.7956]],
  [/jakarta selatan|jaksel|kemang|blok m|senayan|pondok indah/i, [106.8106, -6.2615]],
  [/jakarta pusat|jakpus/i, [106.8272, -6.1754]],
  [/jakarta utara|jakut|ancol|pik/i, [106.8456, -6.1256]],
  [/jakarta barat|jakbar/i, [106.7588, -6.1674]],
  [/jakarta timur|jaktim|tmii/i, [106.8951, -6.225]],
  [/jakarta/i, [106.8272, -6.2088]],
  [/bogor|puncak|cisarua|sentul|ciawi/i, [106.806, -6.5971]],
  [/bandung|lembang|ciwidey/i, [107.6191, -6.9175]],
  [/bali|ubud|kuta|seminyak|canggu|sanur|nusa dua|denpasar/i, [115.1889, -8.4095]],
  [/malang|batu|bromo/i, [112.6326, -7.9666]],
  [/solo|surakarta/i, [110.8243, -7.5755]],
  [/semarang/i, [110.4203, -6.9667]],
  [/surabaya/i, [112.7521, -7.2575]],
  [/lombok|mataram|senggigi|mandalika/i, [116.1165, -8.5833]],
  [/labuan bajo|komodo/i, [119.8877, -8.4964]],
  [/depok/i, [106.8186, -6.4025]],
  [/tangerang|bsd|bintaro/i, [106.6403, -6.1783]],
  [/bekasi/i, [106.9756, -6.2383]],
  [/cirebon/i, [108.5523, -6.732]],
  [/pangandaran/i, [108.654, -7.6844]],
  [/dieng|wonosobo/i, [109.9082, -7.2044]],
  [/banyuwangi/i, [114.3691, -8.2192]],
  [/medan|toba/i, [98.6722, 3.5952]],
  [/makassar/i, [119.4327, -5.1477]],
  [/singap/i, [103.8198, 1.3521]],
  [/kuala lumpur/i, [101.6869, 3.139]],
  [/tokyo/i, [139.6917, 35.6895]],
];

const INTERNATIONAL_CITY_RE = /(singap|kuala lumpur|tokyo|osaka|kyoto|bangkok|seoul|busan|malaysia|thailand|jepang|japan|korea|eropa|europe|dubai|australia|sydney|melbourne|paris|london|hong kong|taiwan|taipei|vietnam|hanoi|saigon|turki|turkey|istanbul|mekkah|madinah|arab)/i;

function getCityCenter(cityName: string): [number, number] | null {
  for (const [re, coords] of CITY_CENTERS) {
    if (re.test(cityName)) return coords;
  }
  return null;
}

function approxDistSq(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dy = lat1 - lat2;
  const dx = lng1 - lng2;
  return dx * dx + dy * dy;
}

function classifyPlace(typeText = '', name = ''): {
  kind: SuggestedPlaceKind;
  label: string;
} {
  const t = typeText.toLowerCase();
  const n = name.toLowerCase();

  if (
    /(hotel|resort|lodging|motel|hostel|guest_house|guest house|chalet|camp_site|campground|alpine_hut|bed and breakfast|inn)/.test(t) ||
    /(hotel|resort|villa|bobocabin|glamping|cabin|homestay|guesthouse|penginapan)/.test(n)
  ) {
    return { kind: 'hotel', label: 'Penginapan' };
  }
  if (
    /(restaurant|food|coffee|cafe|bakery|ice cream|ice_cream|fast_food|food_court|dessert|seafood|diner|bistro|tea|bar)/.test(t) ||
    /(resto|restoran|warung|cafe|kafe|kopi|bakmi|gudeg|sate|soto|gelato|bakery|rumah makan|kedai|mie|bakso)/.test(n)
  ) {
    return { kind: 'dining', label: 'Tempat Makan' };
  }
  if (/(shopping|mall|market|department_store|store)/.test(t)) {
    return { kind: 'destination', label: 'Belanja / Mall' };
  }
  if (/(museum|park|zoo|aquarium|amusement|tourist|attraction|performing arts|beach|historical|monument|landmark|leisure|natural)/.test(t)) {
    return { kind: 'destination', label: 'Wisata' };
  }
  return { kind: 'destination', label: 'Wisata / Lokasi' };
}

interface ArcGisCandidate {
  address?: string;
  score?: number;
  location?: { x: number; y: number };
  attributes?: {
    PlaceName?: string;
    Place_addr?: string;
    Type?: string;
    Addr_type?: string;
  };
}

async function queryArcGis(
  query: string,
  center: [number, number] | null,
  restrictIdn: boolean,
  signal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const params = new URLSearchParams({
    f: 'json',
    outFields: 'PlaceName,Place_addr,Type,Addr_type',
    maxLocations: '10',
    SingleLine: query,
  });
  if (center) {
    params.set('location', `${center[0]},${center[1]}`);
  }
  if (restrictIdn) {
    params.set('countryCode', 'IDN');
  }
  const url = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${params.toString()}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { candidates?: ArcGisCandidate[] };
  const raw = data.candidates || [];

  // Filter out pure generic city/region hits when actual POIs exist
  const poiHits = raw.filter((c) => {
    const at = c.attributes?.Addr_type || '';
    return at !== 'Locality' && at !== 'Postal' && at !== 'Country';
  });
  const usable = poiHits.length > 0 ? poiHits : raw;

  return usable
    .filter((c) => c.location && Number.isFinite(c.location.y) && Number.isFinite(c.location.x))
    .map((c, idx) => {
      const name = (c.attributes?.PlaceName || c.address || '').trim();
      const addr = (c.attributes?.Place_addr || c.address || '').trim();
      const { kind, label } = classifyPlace(c.attributes?.Type || '', name);
      return {
        id: `arcgis-${idx}-${c.location!.y.toFixed(4)}-${c.location!.x.toFixed(4)}`,
        name: name || query,
        address: addr || `${c.location!.y.toFixed(4)}, ${c.location!.x.toFixed(4)}`,
        lat: c.location!.y,
        lng: c.location!.x,
        suggestedKind: kind,
        categoryLabel: label,
        source: 'arcgis' as const,
      };
    });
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

function buildPhotonAddress(p: NonNullable<PhotonFeature['properties']>): string {
  const parts = [
    [p.street, p.housenumber].filter(Boolean).join(' '),
    p.district || p.locality,
    p.city || p.county,
    p.state,
    p.country === 'Indonesia' ? '' : p.country,
  ]
    .map((s) => (s || '').trim())
    .filter(Boolean);
  return parts.filter((val, idx) => idx === 0 || val.toLowerCase() !== parts[idx - 1].toLowerCase()).join(', ');
}

async function queryPhoton(
  query: string,
  center: [number, number] | null,
  parentSignal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const params = new URLSearchParams({ limit: '6', q: query });
  if (center) {
    params.set('lon', String(center[0]));
    params.set('lat', String(center[1]));
  }
  const timeoutCtrl = new AbortController();
  const timer = setTimeout(() => timeoutCtrl.abort(), 3500);
  const onParentAbort = () => timeoutCtrl.abort();
  parentSignal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      signal: timeoutCtrl.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const out: PlaceSearchResult[] = [];
    for (const f of data.features || []) {
      const coords = f.geometry?.coordinates;
      const p = f.properties;
      if (!coords || coords.length < 2 || !p?.name) continue;
      const [lng, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const { kind, label } = classifyPlace(`${p.osm_key || ''} ${p.osm_value || ''}`, p.name);
      out.push({
        id: `osm-${p.osm_id || out.length}-${lat.toFixed(4)}-${lng.toFixed(4)}`,
        name: p.name,
        address: buildPhotonAddress(p) || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        lat,
        lng,
        suggestedKind: kind,
        categoryLabel: label,
        source: 'osm',
      });
    }
    return out;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    parentSignal?.removeEventListener('abort', onParentAbort);
  }
}

export async function searchPlaces(
  rawQuery: string,
  cityName: string,
  signal?: AbortSignal,
): Promise<PlaceSearchResult[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];

  const cleanCity = cityName.trim();
  const center = getCityCenter(cleanCity) || getCityCenter(q);
  const restrictIdn = !INTERNATIONAL_CITY_RE.test(cleanCity) && !INTERNATIONAL_CITY_RE.test(q);
  const baseCity = cleanCity.replace(/\b(selatan|utara|timur|barat|pusat)\b/gi, '').trim();

  // Search both engines in parallel using proximity bias & IDN lock (for Indonesian trips)
  const [arcSettled, osmSettled] = await Promise.allSettled([
    queryArcGis(q, center, restrictIdn, signal),
    queryPhoton(q, center, signal),
  ]);

  let combined: PlaceSearchResult[] = [
    ...(arcSettled.status === 'fulfilled' ? arcSettled.value : []),
    ...(osmSettled.status === 'fulfilled' ? osmSettled.value : []),
  ];

  // Fallback: retry ArcGIS with broader city suffix if raw query found nothing
  if (combined.length === 0 && baseCity && !q.toLowerCase().includes(baseCity.toLowerCase())) {
    combined = await queryArcGis(`${q} ${baseCity}`, center, restrictIdn, signal);
  }

  // Deduplicate near-identical entries (~110m radius + matching name)
  const deduped: PlaceSearchResult[] = [];
  for (const item of combined) {
    const isDup = deduped.some(
      (x) =>
        x.name.toLowerCase() === item.name.toLowerCase() &&
        Math.abs(x.lat - item.lat) < 0.001 &&
        Math.abs(x.lng - item.lng) < 0.001,
    );
    if (!isDup) deduped.push(item);
  }

  // Sort closest to the active city center first so local Indonesian hits float to top!
  if (center) {
    const [clng, clat] = center;
    deduped.sort((a, b) => approxDistSq(a.lat, a.lng, clat, clng) - approxDistSq(b.lat, b.lng, clat, clng));
  }

  return deduped.slice(0, 10);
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

export async function resolveGoogleMapsLink(inputUrl: string): Promise<{
  lat: number;
  lng: number;
  name?: string;
} | null> {
  const trimmed = inputUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/rl-resolve-map-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ url: trimmed }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; lat?: number; lng?: number; name?: string };
    if (data.ok && typeof data.lat === 'number' && typeof data.lng === 'number') {
      return { lat: data.lat, lng: data.lng, name: data.name };
    }
    return null;
  } catch {
    return null;
  }
}
