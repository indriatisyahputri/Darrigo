import { getGeoPoint, projectGeoToMap, projectPointToBounds, type GeoBounds } from './jogjaGeo';

/**
 * Shared parchment map coordinates + smart collision-free placement for selected pins
 * on the final route summary map (works for all 68 Jogja destinations, hotels, dining, and other cities).
 */

export const ALL_STATION_POS: [number, number] = [38, 43];

export const ALL_JOGJA_DEST_COORDS: Record<string, [number, number]> = {
  'dest-borobudur': [12, 22],
  'dest-ullen-sentalu': [42, 14],
  'dest-merapi': [60, 15],
  'dest-ske': [26, 37],
  'dest-malioboro': [47, 36],
  'dest-sonobudoyo': [31, 52],
  'dest-keraton': [46, 55],
  'dest-taman-sari': [35, 65],
  'dest-gembira-loka': [61, 52],
  'dest-prambanan': [76, 28],
  'dest-tebing-breksi': [89, 41],
  'dest-ratu-boko': [77, 47],
  'dest-hutan-pinus': [66, 69],
  'dest-parangtritis': [22, 82],
  'dest-obelix-sea': [42, 83],
  'dest-heha-ocean': [63, 84],
  'dest-indrayanti': [86, 82],
};

export const ALL_HOTEL_COORDS: Record<string, [number, number]> = {
  'hotel-neo-malioboro': [36, 30],
  'hotel-royal-malioboro': [52, 28],
  'hotel-dafam-fortuna': [21, 46],
  'hotel-el-malioboro': [54, 42],
  'hotel-novotel-suites': [65, 41],
  'hotel-khas-malioboro': [47, 65],
  'hotel-phoenix': [63, 24],
  'hotel-tentrem': [52, 19],
  'hotel-fave-malioboro': [59, 31],
  'hotel-ibis-styles-malioboro': [33, 38],
  'hotel-aveta-malioboro': [45, 35],
  'hotel-greenhost-prawirotaman': [50, 68],
  'hotel-grand-rohan': [64, 49],
  'hotel-swissbel-boutique': [61, 29],
  'hotel-harper-malioboro': [42, 26],
  'hotel-santika-premiere': [56, 26],
  'hotel-jambuluwuk-malioboro': [56, 46],
  'hotel-melia-purosani': [51, 49],
  'hotel-eastparc': [70, 34],
  'hotel-royal-ambarrukmo': [68, 37],
  'hotel-sheraton-mustika': [74, 32],
  'hotel-heha-ocean-glamping': [63, 83],
  'hotel-dkaliurang': [44, 17],
  'hotel-griya-persada': [48, 13],
  'hotel-alana-jogja': [45, 22],
  'hotel-hyatt-regency': [38, 22],
  'hotel-marriott-jogja': [56, 24],
  'hotel-queen-south': [25, 81],
  'hotel-grand-dafam-yia': [12, 72],
  'hotel-manohara-borobudur': [14, 24],
  'hotel-plataran-borobudur': [10, 26],
};

export const ALL_DINING_COORDS: Record<string, [number, number]> = {
  'dine-kopi-klothok': [51, 11],
  'dine-jejamuran': [29, 20],
  'dine-kopi-joss': [24, 31],
  'dine-raminten': [58, 33],
  'dine-abhayagiri': [87, 25],
  'dine-yu-djum': [41, 49],
  'dine-bakmi-mbah-gito': [71, 57],
  'dine-tempo-gelato': [28, 63],
  'dine-mbah-marto': [49, 73],
  'dine-sate-klathak': [75, 74],
  'dine-soto-kadipiro': [29, 44],
  'dine-gudeg-mbah-lindhu': [39, 39],
  'dine-gudeg-pawon': [60, 56],
  'dine-bakmi-pak-pele': [46, 51],
  'dine-bale-raos': [41, 56],
  'dine-ayam-suharti': [64, 48],
  'dine-rama-shinta': [78, 30],
  'dine-kandang-ingkung': [72, 42],
  'dine-sego-abang-gk': [82, 65],
  'dine-de-slili': [87, 81],
  'dine-bakmi-mbah-mo': [38, 76],
  'dine-mie-lethek-mendes': [44, 78],
  'dine-seafood-depok': [18, 82],
  'dine-waroeng-pohon': [34, 68],
  'dine-sate-ratu': [48, 22],
  'dine-tengkleng-gajah': [55, 19],
  'dine-westlake-resto': [31, 28],
  'dine-kopi-merapi': [62, 16],
  'dine-kopi-ampirono': [20, 32],
  'dine-geblek-pari': [22, 35],
  'dine-tumpeng-menoreh': [12, 30],
};

// Bounding centers (xMin, xMax, yMin, yMax) matching the illustrated zone ellipses
const ZONE_BOXES: Record<string, [number, number, number, number]> = {
  barat: [9, 24, 15, 36],
  utara: [33, 68, 10, 24],
  pusat: [26, 62, 32, 62],
  timur: [68, 91, 20, 56],
  selatan: [16, 88, 67, 86],
};

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getBasePinCoords(params: {
  isJogja: boolean;
  kind: 'station' | 'destination' | 'hotel' | 'dining';
  id: string;
  zone: string;
  fallbackX?: number;
  fallbackY?: number;
  geoBounds?: GeoBounds | null;
}): [number, number] {
  const { isJogja, kind, id, zone, fallbackX, fallbackY, geoBounds } = params;
  if (kind === 'station') {
    return isJogja ? ALL_STATION_POS : [15, 48];
  }
  if (!isJogja) {
    if (geoBounds) {
      const geo = getGeoPoint(id, zone, false);
      if (geo) return projectPointToBounds(geo.lat, geo.lng, geoBounds);
    }
    return [
      Math.max(12, Math.min(88, fallbackX || 50)),
      Math.max(16, Math.min(84, fallbackY || 50)),
    ];
  }
  if (id.startsWith('custom-place-')) {
    const geo = getGeoPoint(id, zone);
    if (geo) return projectGeoToMap(geo.lat, geo.lng, 'populer');
  }
  if (kind === 'destination' && id in ALL_JOGJA_DEST_COORDS) {
    return ALL_JOGJA_DEST_COORDS[id];
  }
  if (kind === 'hotel' && id in ALL_HOTEL_COORDS) {
    return ALL_HOTEL_COORDS[id];
  }
  if (kind === 'dining' && id in ALL_DINING_COORDS) {
    return ALL_DINING_COORDS[id];
  }
  // Place extra destinations deterministically inside their geographical zone ellipse
  const [xMin, xMax, yMin, yMax] = ZONE_BOXES[zone] || ZONE_BOXES.pusat;
  const h = stableHash(id);
  const rx = ((h % 100) / 100);
  const ry = (((Math.floor(h / 100)) % 100) / 100);
  return [
    xMin + rx * (xMax - xMin),
    yMin + ry * (yMax - yMin),
  ];
}

/**
 * Light iterative repulsion so selected pins never stack directly on top of one another,
 * keeping labels crisp and clickable.
 */
export function resolveNonOverlappingPositions<T extends { id: string; x: number; y: number; pinned?: boolean }>(
  items: T[],
  minDistX = 11.5,
  minDistY = 12,
): T[] {
  const out = items.map((i) => ({ ...i }));
  for (let iter = 0; iter < 18; iter++) {
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const b = out[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const nx = dx / minDistX;
        const ny = dy / minDistY;
        const dist = Math.hypot(nx, ny);
        if (dist < 1) {
          const safeDist = dist < 0.01 ? 0.01 : dist;
          const push = (1 - safeDist) * 0.5;
          const angle = dist < 0.01 ? (i * 1.9 + j * 0.7) : Math.atan2(ny, nx);
          const ox = Math.cos(angle) * push * minDistX;
          const oy = Math.sin(angle) * push * minDistY;
          if (!a.pinned) {
            a.x -= ox;
            a.y -= oy;
          }
          if (!b.pinned) {
            b.x += ox;
            b.y += oy;
          }
        }
      }
    }
    for (const p of out) {
      if (!p.pinned) {
        p.x = Math.max(8, Math.min(91, p.x));
        p.y = Math.max(13, Math.min(86, p.y));
      }
    }
  }
  return out;
}
