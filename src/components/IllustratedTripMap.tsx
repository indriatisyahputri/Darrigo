import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Car,
  Check,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Pencil,
  Route,
  Search,
  Star,
  TrainFront,
  Utensils,
  X,
} from 'lucide-react';
import type { Destination, DiningSpot, Hotel, HotelNight, ItineraryItem, TrainTicket } from '../lib/types';
import { formatDuration, formatRp, ZONE_LABELS } from '../lib/format';
import { estimateRouteBetween, formatKm, formatTravelMin } from '../lib/jogjaGeo';
import { getDestinationArtKind, getDiningArtKind, MapLandmarkArt } from './IllustratedMapIcons';
import { IllustratedMapRoads } from './IllustratedMapRoads';

export type MapLayerFilter = 'all' | 'destinations' | 'hotels' | 'dining';

export interface MapPinItem {
  id: string;
  layer: 'station' | 'destinations' | 'hotels' | 'dining';
  label: string;
  shortLabel: string;
  category: string;
  zone: string;
  x: number;
  y: number;
  artKind: Parameters<typeof MapLandmarkArt>[0]['kind'];
  imageUrl?: string;
  priceLabel: string;
  priceSub?: string;
  badges: string[];
  extraLine: string;
  rawDest?: Destination;
  rawHotel?: Hotel;
  rawDining?: DiningSpot;
}

interface IllustratedTripMapProps {
  initialLayer?: MapLayerFilter;
  cityName: string;
  stationLabel?: string;
  isWeekend: boolean;
  destinations: Destination[];
  hotels: Hotel[];
  diningSpots: DiningSpot[];
  selectedDestIds: Set<string>;
  selectedHotelIds: Set<string>;
  selectedDiningIds: Set<string>;
  hotelNights: HotelNight[];
  itinerary: ItineraryItem[];
  daysCount: number;
  nightsCount: number;
  hotelRooms: number;
  onChangeHotelRooms: (rooms: number) => void;
  activeDay: number;
  activeNight: number;
  onChangeActiveDay: (day: number) => void;
  onChangeActiveNight: (night: number) => void;
  onMoveStopDay: (itemId: string, newDay: number) => void;
  onApplyHotelAllNights: (hotelId: string) => void;
  onClearNight: (night: number) => void;
  outboundTrain?: TrainTicket | null;
  onToggleDestination: (id: string) => void;
  onToggleHotel: (id: string) => void;
  onToggleDining: (id: string) => void;
  onEditItem?: (item: MapPinItem) => void;
}

// Spacious Area Kota coordinates (Stasiun Tugu anchor + central spots)
const KOTA_STATION_POS: [number, number] = [10, 39];
const KOTA_DEST_COORDS: Record<string, [number, number]> = {
  'dest-malioboro': [28, 28],
  'dest-sonobudoyo': [62, 37],
  'dest-gembira-loka': [86, 44],
  'dest-keraton': [55, 62],
  'dest-taman-sari': [29, 76],
  'dest-ske': [19, 53],
};
const KOTA_HOTEL_COORDS: Record<string, [number, number]> = {
  'hotel-neo-malioboro': [23, 21],
  'hotel-royal-malioboro': [39, 25],
  'hotel-dafam-fortuna': [35, 45],
  'hotel-el-malioboro': [47, 46],
  'hotel-novotel-suites': [68, 49],
  'hotel-khas-malioboro': [49, 73],
  'hotel-phoenix': [66, 22],
  'hotel-tentrem': [82, 26],
};
const KOTA_DINING_COORDS: Record<string, [number, number]> = {
  'dine-kopi-joss': [18, 29],
  'dine-raminten': [58, 28],
  'dine-yu-djum': [46, 56],
  'dine-tempo-gelato': [39, 69],
  'dine-bakmi-mbah-gito': [76, 62],
};

// Unified "Semua Wilayah Jogja" coordinates carefully spaced across all 4 layers!
const ALL_STATION_POS: [number, number] = [38, 43];
const ALL_JOGJA_DEST_COORDS: Record<string, [number, number]> = {
  'dest-borobudur': [11, 22],
  'dest-ullen-sentalu': [42, 13],
  'dest-merapi': [60, 14],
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
  'dest-parangtritis': [22, 83],
  'dest-obelix-sea': [42, 84],
  'dest-heha-ocean': [63, 85],
  'dest-indrayanti': [86, 83],
};
const ALL_HOTEL_COORDS: Record<string, [number, number]> = {
  'hotel-neo-malioboro': [36, 31],
  'hotel-royal-malioboro': [51, 28],
  'hotel-dafam-fortuna': [21, 46],
  'hotel-el-malioboro': [54, 42],
  'hotel-novotel-suites': [65, 41],
  'hotel-khas-malioboro': [46, 64],
  'hotel-phoenix': [63, 25],
  'hotel-tentrem': [52, 20],
};
const ALL_DINING_COORDS: Record<string, [number, number]> = {
  'dine-kopi-klothok': [51, 10],
  'dine-jejamuran': [29, 20],
  'dine-kopi-joss': [24, 31],
  'dine-raminten': [58, 33],
  'dine-abhayagiri': [87, 25],
  'dine-yu-djum': [41, 49],
  'dine-bakmi-mbah-gito': [71, 57],
  'dine-tempo-gelato': [28, 63],
  'dine-mbah-marto': [49, 73],
  'dine-sate-klathak': [75, 74],
};

const POPULAR_JOGJA_IDS = new Set([
  'dest-prambanan',
  'dest-borobudur',
  'dest-keraton',
  'dest-taman-sari',
  'dest-malioboro',
  'dest-gembira-loka',
  'dest-tebing-breksi',
  'dest-ratu-boko',
  'dest-merapi',
  'dest-ullen-sentalu',
  'dest-ske',
  'dest-heha-ocean',
  'dest-obelix-sea',
  'dest-indrayanti',
  'dest-parangtritis',
  'dest-hutan-pinus',
  'dest-sonobudoyo',
]);

// Evenly spaced grid helper for focused zone views (keeps 10–17 pins super legible!)
function layoutGrid(count: number, idx: number, xMin = 15, xMax = 88, yMin = 18, yMax = 80): [number, number] {
  const cols = count <= 6 ? 3 : count <= 12 ? 4 : 5;
  const rows = Math.max(1, Math.ceil(count / cols));
  const r = Math.floor(idx / cols);
  const c = idx % cols;
  const rowItems = r === rows - 1 ? count - r * cols : cols;
  const xStep = rowItems <= 1 ? 0 : (xMax - xMin) / (rowItems - 1);
  const yStep = rows <= 1 ? 0 : (yMax - yMin) / (rows - 1);
  // Subtle organic offset per row so it looks natural like an illustrated map
  const xJitter = rowItems > 1 && r % 2 === 1 ? (c % 2 === 0 ? 1.5 : -1.5) : 0;
  const yJitter = c % 2 === 0 ? -1.5 : 1.5;
  const x = rowItems <= 1 ? (xMin + xMax) / 2 : xMin + c * xStep + xJitter;
  const y = rows <= 1 ? (yMin + yMax) / 2 : yMin + r * yStep + yJitter;
  return [Math.max(10, Math.min(91, x)), Math.max(14, Math.min(84, y))];
}

type MapScope = 'populer' | 'pusat' | 'timur' | 'selatan' | 'utara' | 'barat';

// Slight compact offset when "Semua" is active so overlapping city icons separate nicely!
function spreadForAllLayer(layer: MapPinItem['layer'], x: number, y: number): [number, number] {
  if (layer === 'hotels') return [Math.min(93, Math.max(7, x + 0.5)), Math.min(90, Math.max(10, y - 0.5))];
  if (layer === 'dining') return [Math.min(93, Math.max(7, x - 0.5)), Math.min(90, Math.max(10, y + 0.5))];
  return [x, y];
}

export function IllustratedTripMap({
  initialLayer = 'all',
  cityName,
  stationLabel = 'Stasiun Tugu (YK)',
  isWeekend,
  destinations,
  hotels,
  diningSpots,
  selectedDestIds,
  selectedHotelIds,
  selectedDiningIds,
  hotelNights,
  itinerary,
  daysCount,
  nightsCount,
  hotelRooms,
  onChangeHotelRooms,
  activeDay,
  activeNight,
  onChangeActiveDay,
  onChangeActiveNight,
  onMoveStopDay,
  onApplyHotelAllNights,
  onClearNight,
  outboundTrain,
  onToggleDestination,
  onToggleHotel,
  onToggleDining,
  onEditItem,
}: IllustratedTripMapProps) {
  const isJogja = cityName.toLowerCase().includes('yogya');
  const [layer, setLayer] = useState<MapLayerFilter>(initialLayer);
  const [mapScope, setMapScope] = useState<MapScope>(
    initialLayer === 'hotels' && isJogja ? 'pusat' : 'populer',
  );
  const [hovered, setHovered] = useState<MapPinItem | null>(null);
  const [measureMode, setMeasureMode] = useState(false);
  const [pointA, setPointA] = useState<MapPinItem | null>(null);
  const [pointB, setPointB] = useState<MapPinItem | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogZone, setCatalogZone] = useState('all');
  const [catalogCat, setCatalogCat] = useState('all');
  const [catalogTab, setCatalogTab] = useState<'destinations' | 'hotels' | 'dining'>('destinations');
  const [hotelStarFilter, setHotelStarFilter] = useState('all');

  useEffect(() => {
    setLayer(initialLayer);
    setHovered(null);
    if (initialLayer === 'hotels' && isJogja) {
      setMapScope('pusat');
    }
  }, [initialLayer, isJogja]);

  const showCityStreets = isJogja && mapScope === 'pusat';

  // Station anchor pin — always shown so user knows exact starting point!
  const stationPin: MapPinItem = {
    id: 'anchor-station',
    layer: 'station',
    label: stationLabel,
    shortLabel: isJogja ? 'Stasiun Tugu (YK)' : stationLabel,
    category: 'Titik Awal Kereta',
    zone: 'pusat',
    x: showCityStreets ? KOTA_STATION_POS[0] : isJogja ? ALL_STATION_POS[0] : 14,
    y: showCityStreets ? KOTA_STATION_POS[1] : isJogja ? ALL_STATION_POS[1] : 50,
    artKind: 'station',
    priceLabel: outboundTrain ? `Tiba ${outboundTrain.arriveTime} WIB` : 'Titik Awal',
    priceSub: outboundTrain ? `${outboundTrain.trainName} (${outboundTrain.originCode}→${outboundTrain.destCode})` : 'Pilih kereta di Langkah 2',
    badges: ['Titik Turun Kereta', 'Area GoCar Instan', 'Dekat Jl. Malioboro'],
    extraLine: 'Titik awal perjalanan Anda saat tiba di kota tujuan.',
  };

  // Build visible pins per layer toggle
  const pins: MapPinItem[] = [stationPin];

  if (layer === 'all' || layer === 'destinations') {
    const destList = !isJogja
      ? destinations
      : mapScope === 'populer'
        ? destinations.filter((d) => POPULAR_JOGJA_IDS.has(d.id) || selectedDestIds.has(d.id))
        : destinations.filter((d) => d.zone === mapScope);
    destList.forEach((d, idx) => {
      const coords = !isJogja
        ? undefined
        : mapScope === 'populer'
          ? ALL_JOGJA_DEST_COORDS[d.id]
          : mapScope === 'pusat' && d.id in KOTA_DEST_COORDS
            ? KOTA_DEST_COORDS[d.id]
            : layoutGrid(destList.length, idx, mapScope === 'pusat' ? 20 : 13, 88, 17, 81);
      const htm = isWeekend ? d.htmWeekend : d.htmWeekday;
      const priceLabel =
        d.pricingUnit === 'free'
          ? 'Gratis Masuk'
          : d.pricingUnit === 'per_jeep_4'
            ? `${formatRp(htm)} / jeep`
            : `${formatRp(htm)} / org`;
      pins.push({
        id: d.id,
        layer: 'destinations',
        label: d.name,
        shortLabel: d.name
          .replace(' (Pulang Syawal)', '')
          .replace(' & Titik Nol', '')
          .replace(' (Kota Tua & Perak)', '')
          .replace(' (Kuliner Seafood)', '')
          .replace(' (Cave Tubing)', '')
          .replace(' (Kampoeng Cyber)', '')
          .replace(' (Gereja Ayam)', '')
          .replace(' (Pal Putih)', ''),
        category: d.category,
        zone: d.zone,
        x: coords ? coords[0] : d.mapX || 26 + (idx % 3) * 26,
        y: coords ? coords[1] : d.mapY || 28 + Math.floor(idx / 3) * 26,
        artKind: getDestinationArtKind(d.id, d.category),
        imageUrl: d.imageUrl,
        priceLabel,
        priceSub:
          d.pricingUnit === 'free'
            ? `Parkir ±${formatRp(d.parkingCar)}`
            : d.pricingUnit === 'per_jeep_4'
              ? 'Maks 4 orang / unit jeep'
              : `Anak: ${formatRp(isWeekend ? d.htmChildWeekend : d.htmChildWeekday)} · Parkir ±${formatRp(d.parkingCar)}`,
        badges: d.facilities.slice(0, 6),
        extraLine: `${d.openHours} · ±${formatDuration(d.recommendedDurationMin)}`,
        rawDest: d,
      });
    });
  }

  if (layer === 'all' || layer === 'hotels') {
    const POPULAR_HOTEL_IDS = new Set([
      'hotel-neo-malioboro',
      'hotel-el-malioboro',
      'hotel-novotel-suites',
      'hotel-tentrem',
      'hotel-phoenix',
      'hotel-eastparc',
      'hotel-sheraton-mustika',
      'hotel-heha-ocean-glamping',
      'hotel-griya-persada',
      'hotel-hyatt-regency',
      'hotel-queen-south',
      'hotel-manohara-borobudur',
      'hotel-grand-dafam-yia',
    ]);
    const EXTRA_ALL_HOTEL_COORDS: Record<string, [number, number]> = {
      'hotel-eastparc': [69, 34],
      'hotel-sheraton-mustika': [74, 30],
      'hotel-heha-ocean-glamping': [63, 79],
      'hotel-griya-persada': [47, 15],
      'hotel-hyatt-regency': [38, 22],
      'hotel-queen-south': [25, 78],
      'hotel-manohara-borobudur': [15, 24],
      'hotel-grand-dafam-yia': [12, 68],
    };
    const hotelList = !isJogja
      ? hotels
      : mapScope === 'populer'
        ? hotels.filter((h) => POPULAR_HOTEL_IDS.has(h.id) || selectedHotelIds.has(h.id))
        : hotels.filter((h) => h.zone === mapScope);
    hotelList.forEach((h, idx) => {
      const rawCoords = showCityStreets
        ? KOTA_HOTEL_COORDS[h.id] || layoutGrid(hotelList.length, idx, 18, 88, 18, 80)
        : isJogja && mapScope === 'populer'
          ? ALL_HOTEL_COORDS[h.id] || EXTRA_ALL_HOTEL_COORDS[h.id]
          : isJogja
            ? layoutGrid(hotelList.length, idx, 15, 86, 20, 76)
            : undefined;
      const [x, y] = rawCoords
        ? layer === 'all'
          ? spreadForAllLayer('hotels', rawCoords[0], rawCoords[1])
          : rawCoords
        : [26 + (idx % 3) * 26, 42 + Math.floor(idx / 3) * 25];
      pins.push({
        id: h.id,
        layer: 'hotels',
        label: h.name,
        shortLabel: h.name
          .replace(/^Hotel\s+/i, '')
          .replace(' Yogyakarta', '')
          .replace(' by Aston', '')
          .replace(' – MGallery', '')
          .replace(' (Malioboro)', '')
          .replace(' & Convention', ''),
        category: `Hotel ★${h.stars}`,
        zone: h.zone,
        x,
        y,
        artKind: h.stars >= 5 ? 'hotel-grand' : 'hotel',
        imageUrl: h.imageUrl,
        priceLabel: `${formatRp(h.pricePerNight)} / mlm`,
        priceSub: h.breakfastIncluded ? 'Termasuk sarapan · estimasi online' : 'Tanpa sarapan',
        badges: h.familyHighlights,
        extraLine: h.distanceNote,
        rawHotel: h,
      });
    });
  }

  if (layer === 'all' || layer === 'dining') {
    const dineList = !isJogja
      ? diningSpots
      : mapScope === 'populer'
        ? diningSpots
        : diningSpots.filter((d) => d.zone === mapScope);
    dineList.forEach((d, idx) => {
      const rawCoords = showCityStreets
        ? KOTA_DINING_COORDS[d.id]
        : isJogja && mapScope === 'populer'
          ? ALL_DINING_COORDS[d.id]
          : layoutGrid(dineList.length, idx, 22, 82, 68, 86);
      const [x, y] = rawCoords
        ? layer === 'all'
          ? spreadForAllLayer('dining', rawCoords[0], rawCoords[1])
          : rawCoords
        : [24 + (idx % 3) * 28, 35 + Math.floor(idx / 3) * 26];
      pins.push({
        id: d.id,
        layer: 'dining',
        label: d.name,
        shortLabel: d.name
          .replace('Warung ', '')
          .replace('Resto ', '')
          .replace(' & Lesehan Malioboro', '')
          .replace(' Kotabaru', ''),
        category: d.cuisine,
        zone: d.zone,
        x,
        y,
        artKind: getDiningArtKind(d.id),
        imageUrl: d.imageUrl,
        priceLabel: `${formatRp(d.avgPricePerPerson)} / org`,
        priceSub: d.priceRangeLabel,
        badges: d.signatureDishes,
        extraLine: `${d.openHours} · ${d.familyTips}`,
        rawDining: d,
      });
    });
  }

  const isSelectedItem = (item: MapPinItem) => {
    if (item.layer === 'destinations') return selectedDestIds.has(item.id);
    if (item.layer === 'hotels') return selectedHotelIds.has(item.id);
    if (item.layer === 'dining') return selectedDiningIds.has(item.id);
    return false;
  };

  const handlePinClick = (item: MapPinItem) => {
    if (measureMode) {
      if (!pointA) {
        setPointA(item);
        setPointB(null);
      } else if (pointA.id === item.id) {
        setPointA(null);
        setPointB(null);
      } else if (pointB?.id === item.id) {
        setPointB(null);
      } else {
        setPointB(item);
      }
      return;
    }
    if (item.layer === 'station') return;
    if (item.layer === 'destinations') onToggleDestination(item.id);
    else if (item.layer === 'hotels') onToggleHotel(item.id);
    else if (item.layer === 'dining') onToggleDining(item.id);
  };

  const routeEstimate =
    pointA && pointB
      ? estimateRouteBetween(pointA.id, pointA.zone, pointB.id, pointB.zone)
      : null;

  const visibleA = pointA ? pins.find((p) => p.id === pointA.id) || null : null;
  const visibleB = pointB ? pins.find((p) => p.id === pointB.id) || null : null;

  const mapTitle =
    layer === 'all'
      ? `PETA LENGKAP ${cityName.toUpperCase()}`
      : layer === 'destinations'
        ? `PETA WISATA ${cityName.toUpperCase()}`
        : layer === 'hotels'
          ? `PETA HOTEL ${cityName.toUpperCase()}`
          : `PETA KULINER ${cityName.toUpperCase()}`;

  const scopeTitles: Record<MapScope, string> = {
    populer: '(17 IKON POPULER · PILIH ZONA DI ATAS UNTUK 60+ LOKASI)',
    pusat: '(AREA KOTA · PUSAT & HERITAGE)',
    timur: '(TIMUR · PRAMBANAN, SLEMAN TIMUR & GUNUNGKIDUL)',
    selatan: '(SELATAN · BANTUL, MANGUNAN & PESISIR)',
    utara: '(UTARA · KALIURANG & LERENG MERAPI)',
    barat: '(BARAT · KULON PROGO & BOROBUDUR)',
  };
  const mapSubtitle = isJogja ? scopeTitles[mapScope] : '(SEMUA ZONA · KLIK GAMBAR UNTUK PILIH / BATAL)';

  // Combined selected tray matching visible layers (or all chosen)
  const hotelNightMap = new Map<string, number[]>();
  hotelNights.forEach((hn) => {
    const arr = hotelNightMap.get(hn.hotelId) ?? [];
    arr.push(hn.nightNumber);
    hotelNightMap.set(hn.hotelId, arr.sort((a, b) => a - b));
  });
  const itemDayMap = new Map<string, { day: number; itemId: string }>();
  itinerary.forEach((it) => {
    if (it.refId && (it.itemType === 'destination' || it.itemType === 'dining')) {
      itemDayMap.set(`${it.itemType}:${it.refId}`, { day: it.dayNumber, itemId: it.id });
    }
  });
  const dayStopCounts = (day: number) =>
    itinerary.filter((it) => it.dayNumber === day && (it.itemType === 'destination' || it.itemType === 'dining')).length;
  const formatNightBadge = (nights: number[]) => {
    if (!nights.length) return '';
    const isContig = nights.every((n, i) => i === 0 || n === nights[i - 1] + 1);
    if (nights.length === 1) return `Malam ${nights[0]}`;
    if (isContig) return `Malam ${nights[0]}–${nights[nights.length - 1]}`;
    return `Malam ${nights.join(',')}`;
  };
  const activeNightEntry = hotelNights.find((hn) => hn.nightNumber === activeNight);

  const chosenSummary: { item: MapPinItem; badge: string; itemId?: string; assignedDay?: number }[] = [
    ...destinations
      .filter((d) => selectedDestIds.has(d.id))
      .map((d) => {
        const meta = itemDayMap.get(`destination:${d.id}`);
        return {
          badge: meta ? `Wisata · H${meta.day}` : 'Wisata',
          itemId: meta?.itemId,
          assignedDay: meta?.day,
          item: {
            id: d.id,
            layer: 'destinations' as const,
            label: d.name,
            shortLabel: d.name.replace(' (Pulang Syawal)', ''),
            category: d.category,
            zone: d.zone,
            x: 0,
            y: 0,
            artKind: getDestinationArtKind(d.id, d.category),
            priceLabel:
              d.pricingUnit === 'free'
                ? 'Gratis'
                : formatRp(isWeekend ? d.htmWeekend : d.htmWeekday),
            badges: [],
            extraLine: '',
            rawDest: d,
          },
        };
      }),
    ...hotels
      .filter((h) => selectedHotelIds.has(h.id))
      .map((h) => ({
        badge: `Hotel · ${formatNightBadge(hotelNightMap.get(h.id) || [])}`,
        item: {
          id: h.id,
          layer: 'hotels' as const,
          label: h.name,
          shortLabel: h.name,
          category: `Hotel ★${h.stars}`,
          zone: h.zone,
          x: 0,
          y: 0,
          artKind: 'hotel' as const,
          priceLabel: `${formatRp(h.pricePerNight)}/mlm`,
          badges: [],
          extraLine: '',
          rawHotel: h,
        },
      })),
    ...diningSpots
      .filter((d) => selectedDiningIds.has(d.id))
      .map((d) => {
        const meta = itemDayMap.get(`dining:${d.id}`);
        return {
          badge: meta ? `Makan · H${meta.day}` : 'Makan',
          itemId: meta?.itemId,
          assignedDay: meta?.day,
          item: {
            id: d.id,
            layer: 'dining' as const,
            label: d.name,
            shortLabel: d.name,
            category: d.cuisine,
            zone: d.zone,
            x: 0,
            y: 0,
            artKind: 'dining' as const,
            priceLabel: `${formatRp(d.avgPricePerPerson)}/org`,
            badges: [],
            extraLine: '',
            rawDining: d,
          },
        };
      }),
  ];

  // Subtle styling color per layer
  const layerColors = {
    station: { ring: '#2b1b12', pill: '#2b1b12', text: '#fffcf7' },
    destinations: { ring: '#3e6247', pill: '#fffcf7', selectedBg: '#3e6247' },
    hotels: { ring: '#a97b1e', pill: '#faf1dc', selectedBg: '#8c6313' },
    dining: { ring: '#9a5a2a', pill: '#f9ecdf', selectedBg: '#9a5a2a' },
  };

  const compactPins = layer === 'all';

  return (
    <div className="space-y-3">
      {/* ONE Single Clean Compact Toolbar above the Map */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d8c7ae] bg-[#fffcf7] px-3 py-2">
        {/* Left: Simple Layer Toggle */}
        <div className="inline-flex items-center gap-1" role="tablist" aria-label="Filter layer peta">
          {(
            [
              ['all', 'Semua', Layers, '#563522'],
              ['destinations', 'Wisata', MapPin, '#3e6247'],
              ['hotels', 'Hotel', BedDouble, '#8c6313'],
              ['dining', 'Makan', Utensils, '#9a5a2a'],
            ] as const
          ).map(([key, lbl, Icon, activeBg]) => {
            const active = layer === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setLayer(key);
                  setHovered(null);
                  if (key !== 'all') setCatalogTab(key);
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'text-white' : 'text-[#543d2d] hover:bg-[#f4ece0]'
                }`}
                style={active ? { backgroundColor: activeBg } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{lbl}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Compact Dropdowns (Area + Hari + Malam + Kamar) */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isJogja && (
            <label className="inline-flex items-center gap-1.5 text-[#6b5847]">
              <span className="font-semibold">Area:</span>
              <select
                value={mapScope}
                onChange={(e) => {
                  setMapScope(e.target.value as MapScope);
                  setHovered(null);
                }}
                className="num-tabular cursor-pointer rounded border border-[#d8c7ae] bg-[#faf5ea] px-2 py-1 text-xs font-bold text-[#2b1b12]"
              >
                <option value="populer">Populer ({POPULAR_JOGJA_IDS.size})</option>
                <option value="pusat">Pusat ({destinations.filter((d) => d.zone === 'pusat').length})</option>
                <option value="timur">Timur ({destinations.filter((d) => d.zone === 'timur').length})</option>
                <option value="selatan">Selatan ({destinations.filter((d) => d.zone === 'selatan').length})</option>
                <option value="utara">Utara ({destinations.filter((d) => d.zone === 'utara').length})</option>
                <option value="barat">Barat ({destinations.filter((d) => d.zone === 'barat').length})</option>
              </select>
            </label>
          )}

          {daysCount > 0 && (layer === 'all' || layer === 'destinations' || layer === 'dining') && (
            <label className="inline-flex items-center gap-1.5 text-[#2b4732]">
              <span className="font-semibold">Wisata/Makan:</span>
              <select
                value={activeDay}
                onChange={(e) => onChangeActiveDay(Number(e.target.value))}
                className="num-tabular cursor-pointer rounded border border-[#9fb592] bg-[#e6efe2] px-2 py-1 text-xs font-bold text-[#2b4732]"
              >
                {Array.from({ length: daysCount }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Hari {d} ({dayStopCounts(d)})
                  </option>
                ))}
              </select>
            </label>
          )}

          {nightsCount > 0 && (layer === 'all' || layer === 'hotels') && (
            <>
              <label className="inline-flex items-center gap-1.5 text-[#5c3f06]">
                <span className="font-semibold">Hotel:</span>
                <select
                  value={activeNight}
                  onChange={(e) => onChangeActiveNight(Number(e.target.value))}
                  className="num-tabular cursor-pointer rounded border border-[#c9a34c] bg-[#faf1dc] px-2 py-1 text-xs font-bold text-[#5c3f06]"
                >
                  {Array.from({ length: nightsCount }, (_, i) => i + 1).map((n) => {
                    const assigned = hotelNights.find((hn) => hn.nightNumber === n);
                    const lbl = assigned?.hotel
                      ? assigned.hotel.name.replace('Hotel ', '').split(' ')[0]
                      : 'Kosong';
                    return (
                      <option key={n} value={n}>
                        Malam {n} ({lbl})
                      </option>
                    );
                  })}
                </select>
              </label>

              <select
                value={hotelRooms}
                onChange={(e) => onChangeHotelRooms(Number(e.target.value))}
                className="num-tabular cursor-pointer rounded border border-[#d8c7ae] bg-[#faf5ea] px-2 py-1 text-xs font-bold text-[#2b1b12]"
                aria-label="Jumlah kamar hotel"
              >
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} kamar
                  </option>
                ))}
              </select>

              {activeNightEntry && nightsCount > 1 && (
                <button
                  type="button"
                  onClick={() => onApplyHotelAllNights(activeNightEntry.hotelId)}
                  className="cursor-pointer rounded border border-[#8c6313] bg-[#fffcf7] px-2 py-1 text-[11px] font-bold text-[#5c3f06] hover:bg-[#faf1dc]"
                  title={`Pakai hotel Malam ${activeNight} untuk seluruh ${nightsCount} malam`}
                >
                  Semua mlm
                </button>
              )}
              {activeNightEntry && (
                <button
                  type="button"
                  onClick={() => onClearNight(activeNight)}
                  className="cursor-pointer rounded border border-[#e7c2c2] px-1.5 py-1 text-[11px] font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
                  title={`Kosongkan hotel Malam ${activeNight}`}
                >
                  ×
                </button>
              )}
            </>
          )}

          {/* Toggle Measure A -> B Distance & Time Mode */}
          <button
            type="button"
            onClick={() => {
              setMeasureMode((prev) => {
                const next = !prev;
                if (!next) {
                  setPointA(null);
                  setPointB(null);
                }
                return next;
              });
            }}
            aria-pressed={measureMode}
            className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-xs font-bold transition-colors ${
              measureMode
                ? 'bg-[#9a5a2a] text-white'
                : 'border border-[#c9a34c] bg-[#faf1dc] text-[#5c3f06] hover:bg-[#f2e2bf]'
            }`}
            title="Klik dua titik di peta untuk estimasi jarak (km) & waktu tempuh"
          >
            <Route className="h-3.5 w-3.5" />
            <span>Ukur A→B</span>
          </button>
        </div>
      </div>

      {/* Inline A -> B Distance Estimator Strip (only shown when Ukur A->B mode is active) */}
      {measureMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-[#9a5a2a] bg-[#faf1dc] px-3.5 py-2.5 text-xs text-[#2b1b12]">
          {!pointA ? (
            <p className="font-semibold text-[#5c3f06]">
              Mode Ukur Jarak aktif — klik <strong>Titik A</strong> (stasiun, wisata, hotel, atau tempat makan) di peta.
            </p>
          ) : !pointB ? (
            <p className="font-semibold text-[#5c3f06]">
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#563522] text-[10px] font-extrabold text-white">
                A
              </span>
              <strong>{pointA.label}</strong> — sekarang klik <strong>Titik B</strong> di peta untuk melihat estimasi km &amp; menit.
            </p>
          ) : routeEstimate ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 font-bold">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#563522] text-[10px] text-white">
                  A
                </span>
                <span className="max-w-[160px] truncate">{pointA.shortLabel}</span>
                <span className="text-[#9a5a2a]">→</span>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#9a5a2a] text-[10px] text-white">
                  B
                </span>
                <span className="max-w-[160px] truncate">{pointB.shortLabel}</span>
              </div>

              <div className="num-tabular flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#563522] px-2 py-0.5 font-extrabold text-[#fffcf7]">
                  ±{formatKm(routeEstimate.distanceKm)}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#fffcf7] px-2 py-0.5 font-bold text-[#3e6247] ring-1 ring-[#9fb592]">
                  <Car className="h-3 w-3" /> Mobil ±{formatTravelMin(routeEstimate.carMinutes)}
                </span>
                <span className="rounded bg-[#fffcf7] px-2 py-0.5 font-semibold text-[#543d2d] ring-1 ring-[#d8c7ae]">
                  Motor ±{formatTravelMin(routeEstimate.bikeMinutes)}
                </span>
                <span className="hidden text-[11px] text-[#6b5847] lg:inline">
                  ({routeEstimate.roadTypeLabel})
                </span>
              </div>
            </div>
          ) : null}

          <div className="flex shrink-0 items-center gap-1.5">
            {pointA && pointB && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const tmp = pointA;
                    setPointA(pointB);
                    setPointB(tmp);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#c9a34c] bg-[#fffcf7] px-2 py-1 text-[11px] font-bold text-[#563522] hover:bg-white"
                  title="Tukar Titik A dan B"
                >
                  <ArrowLeftRight className="h-3 w-3" /> Balik
                </button>
                {routeEstimate && (
                  <a
                    href={routeEstimate.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded bg-[#3e6247] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#2f4d36]"
                  >
                    Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </>
            )}
            {(pointA || pointB) && (
              <button
                type="button"
                onClick={() => {
                  setPointA(null);
                  setPointB(null);
                }}
                className="cursor-pointer rounded border border-[#d8c7ae] bg-[#fffcf7] px-2 py-1 text-[11px] font-bold text-[#543d2d] hover:bg-white"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMeasureMode(false);
                setPointA(null);
                setPointB(null);
              }}
              className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[#563522] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#3f2617]"
            >
              <X className="h-3 w-3" /> Selesai
            </button>
          </div>
        </div>
      )}

      {/* The Illustrated Parchment Map Container */}
      <div className="relative overflow-hidden rounded-lg border-2 border-[#cbb492] bg-[#faf3e3] shadow-[0_8px_24px_rgba(78,50,32,0.08)]">
        <div className="relative z-10 px-4 pt-5 text-center sm:pt-6">
          <h3 className="text-lg font-extrabold tracking-[0.04em] text-[#2b1b12] sm:text-2xl">
            {mapTitle}
          </h3>
          <p className="mt-0.5 text-xs font-bold tracking-[0.08em] text-[#5c4330] sm:text-sm">
            {mapSubtitle}
          </p>
          <p className="mt-1 text-[10px] font-semibold text-[#7d451b] md:hidden">
            Geser peta ke kanan/kiri untuk melihat seluruh area di layar HP
          </p>
        </div>

        <div className="ios-scroll overflow-x-auto">
          <div
            className={`relative mx-auto mt-2 aspect-[16/10] w-full min-w-[740px] max-w-[1160px] select-none md:min-w-0 ${
              compactPins ? 'min-h-[500px] sm:min-h-[640px]' : 'min-h-[460px] sm:min-h-[560px]'
            }`}
            onMouseLeave={() => setHovered(null)}
          >
          {/* Detailed illustrated parchment road network SVG */}
          <IllustratedMapRoads isJogja={isJogja} mapScope={mapScope} />

          {/* A -> B Highlighted Route Line Overlay */}
          {visibleA && visibleB && routeEstimate && (() => {
            const mx = (visibleA.x + visibleB.x) / 2;
            const my = (visibleA.y + visibleB.y) / 2;
            const dx = visibleB.x - visibleA.x;
            const dy = visibleB.y - visibleA.y;
            const dist = Math.hypot(dx, dy) || 1;
            const curve = Math.min(6, dist * 0.16);
            const cx = mx - (dy / dist) * curve;
            const cy = my + (dx / dist) * curve;
            // Quadratic Bezier midpoint at t = 0.5
            const pillX = 0.25 * visibleA.x + 0.5 * cx + 0.25 * visibleB.x;
            const pillY = 0.25 * visibleA.y + 0.5 * cy + 0.25 * visibleB.y;
            return (
              <>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                  aria-hidden="true"
                >
                  <path
                    d={`M ${visibleA.x} ${visibleA.y} Q ${cx} ${cy} ${visibleB.x} ${visibleB.y}`}
                    fill="none"
                    stroke="#fffcf7"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeOpacity="0.95"
                  />
                  <path
                    d={`M ${visibleA.x} ${visibleA.y} Q ${cx} ${cy} ${visibleB.x} ${visibleB.y}`}
                    fill="none"
                    stroke="#9a5a2a"
                    strokeWidth="0.72"
                    strokeDasharray="1.8 1.2"
                    strokeLinecap="round"
                  />
                </svg>
                <div
                  className="num-tabular pointer-events-none absolute z-[38] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 border-[#fffcf7] bg-[#563522] px-2.5 py-1 text-[11px] font-extrabold text-[#fffcf7] shadow-lg"
                  style={{ left: `${pillX}%`, top: `${pillY}%` }}
                >
                  ±{formatKm(routeEstimate.distanceKm)} · ±{formatTravelMin(routeEstimate.carMinutes)}
                </div>
              </>
            );
          })()}

          {/* Decorative Tugu Yogyakarta in Area Kota view */}
          {showCityStreets && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
              style={{ left: '14%', top: '20%' }}
            >
              <MapLandmarkArt kind="tugu" className="mx-auto h-10 w-10 drop-shadow-sm" />
              <span className="mt-0.5 inline-block rounded bg-[#fffcf7]/95 px-1.5 py-0.5 text-[9px] font-bold text-[#4e3220] ring-1 ring-[#cbb596]">
                Tugu Jogja
              </span>
            </div>
          )}

          {/* All Visible Interactive Pins */}
          {pins.map((item) => {
            const isStation = item.layer === 'station';
            const isSelected = isSelectedItem(item);
            const isHovered = hovered?.id === item.id;
            const artSize = isStation
              ? 'h-11 w-11 sm:h-12 sm:w-12'
              : compactPins
                ? 'h-8 w-8 sm:h-9 sm:w-9'
                : 'h-11 w-11 sm:h-12 sm:w-12';

            const pillStyle = isStation
              ? 'bg-[#2b1b12] text-[#fffcf7] ring-2 ring-[#fffcf7]'
              : isSelected
                ? 'text-white'
                : isHovered
                  ? 'bg-[#563522] text-[#fffcf7]'
                  : item.layer === 'hotels'
                    ? 'bg-[#faf1dc]/95 text-[#5c3f06] ring-1 ring-[#c9a34c]'
                    : item.layer === 'dining'
                      ? 'bg-[#f9ecdf]/95 text-[#663612] ring-1 ring-[#c99265]'
                      : 'bg-[#fffcf7]/95 text-[#2b1b12] ring-1 ring-[#b7c7a9]';

            const selectedPillBg =
              item.layer === 'hotels'
                ? layerColors.hotels.selectedBg
                : item.layer === 'dining'
                  ? layerColors.dining.selectedBg
                  : layerColors.destinations.selectedBg;

            const ringColor =
              item.layer === 'station'
                ? '#2b1b12'
                : item.layer === 'hotels'
                  ? '#a97b1e'
                  : item.layer === 'dining'
                    ? '#9a5a2a'
                    : '#3e6247';

            return (
              <div
                key={`${item.layer}:${item.id}`}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  zIndex: isHovered ? 50 : isStation ? 35 : isSelected ? 25 : item.layer === 'destinations' ? 15 : 10,
                }}
              >
                <button
                  type="button"
                  onClick={() => handlePinClick(item)}
                  onMouseEnter={() => setHovered(item)}
                  onFocus={() => setHovered(item)}
                  onBlur={() => setHovered((cur) => (cur?.id === item.id ? null : cur))}
                  className={`group relative flex flex-col items-center focus:outline-none ${
                    isStation && !measureMode ? 'cursor-default' : 'cursor-pointer'
                  }`}
                  aria-pressed={isStation ? undefined : isSelected}
                  aria-label={
                    measureMode
                      ? `Pilih ${item.label} sebagai titik ukur rute`
                      : isStation
                        ? `${item.label} — titik awal`
                        : `${isSelected ? 'Batalkan' : 'Pilih'} ${item.label} (${item.priceLabel})`
                  }
                >
                  <div
                    className={`relative flex items-center justify-center rounded-full p-0.5 transition-all duration-150 ${
                      isStation
                        ? 'bg-[#efe0c6] ring-2 ring-[#2b1b12] shadow-[0_4px_12px_rgba(43,27,18,0.28)]'
                        : isSelected
                          ? 'scale-105 bg-[#fffcf7] shadow-[0_4px_12px_rgba(43,27,18,0.28)]'
                          : isHovered
                            ? 'scale-110 bg-[#fffcf7] shadow-[0_6px_16px_rgba(43,27,18,0.25)]'
                            : 'bg-[#fffcf7]/90 shadow-[0_2px_6px_rgba(78,50,32,0.12)] hover:scale-105'
                    }`}
                    style={
                      !isStation
                        ? { boxShadow: `0 0 0 ${isSelected || isHovered ? 2.2 : 1.1}px ${ringColor}` }
                        : undefined
                    }
                  >
                    <MapLandmarkArt kind={item.artKind} className={artSize} />
                    {pointA?.id === item.id && (
                      <span className="absolute -left-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#563522] text-[10px] font-extrabold text-white ring-2 ring-[#fffcf7]">
                        A
                      </span>
                    )}
                    {pointB?.id === item.id && (
                      <span className="absolute -left-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#9a5a2a] text-[10px] font-extrabold text-white ring-2 ring-[#fffcf7]">
                        B
                      </span>
                    )}
                    {isSelected && (
                      <span
                        className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-white ring-2 ring-[#faf3e3] sm:h-5 sm:w-5"
                        style={{ backgroundColor: selectedPillBg }}
                      >
                        <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3" strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-0.5 whitespace-nowrap rounded px-1.5 py-0.5 font-bold leading-tight shadow-sm transition-colors ${
                      compactPins ? 'text-[9px] sm:text-[10px]' : 'text-[10px] sm:text-[11px]'
                    } ${pillStyle}`}
                    style={isSelected ? { backgroundColor: selectedPillBg } : undefined}
                  >
                    {item.layer === 'hotels' && hotelNightMap.has(item.id)
                      ? `${item.shortLabel} (${(hotelNightMap.get(item.id) || []).map((n) => `M${n}`).join(',')})`
                      : item.layer === 'destinations' && itemDayMap.has(`destination:${item.id}`)
                        ? `${item.shortLabel} (H${itemDayMap.get(`destination:${item.id}`)!.day})`
                        : item.layer === 'dining' && itemDayMap.has(`dining:${item.id}`)
                          ? `${item.shortLabel} (H${itemDayMap.get(`dining:${item.id}`)!.day})`
                          : item.shortLabel}
                  </span>
                </button>
              </div>
            );
          })}

          {/* Floating Hover Card */}
          {hovered && (
            <div
              className="animate-popover pointer-events-none absolute z-[60] w-72 overflow-hidden rounded-lg border border-[#bca483] bg-[#fffcf7] shadow-[0_14px_32px_rgba(43,27,18,0.24)] sm:w-80"
              style={{
                left: hovered.x > 55 ? undefined : `min(${Math.max(2, hovered.x + 5)}%, calc(100% - 332px))`,
                right: hovered.x > 55 ? `max(12px, calc(${100 - hovered.x}% + 22px))` : undefined,
                top: hovered.y > 55 ? undefined : `max(12px, calc(${hovered.y}% - 26px))`,
                bottom: hovered.y > 55 ? `max(12px, calc(${100 - hovered.y}% - 20px))` : undefined,
              }}
            >
              {hovered.imageUrl ? (
                <div className="relative h-28 w-full bg-[#ebe0cf]">
                  <img src={hovered.imageUrl} alt={hovered.label} className="h-full w-full object-cover" />
                  <span className="absolute left-2 top-2 rounded bg-[#2b1b12]/85 px-2 py-0.5 text-[10px] font-semibold text-[#fffcf7]">
                    {hovered.category}
                  </span>
                  <span className="num-tabular absolute bottom-2 right-2 rounded bg-[#fffcf7]/95 px-2 py-0.5 text-xs font-extrabold text-[#563522]">
                    {hovered.priceLabel}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between border-b border-[#e8dac5] bg-[#2b1b12] px-3 py-2.5 text-[#fffcf7]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    <TrainFront className="h-4 w-4" /> {hovered.category}
                  </span>
                  <span className="num-tabular text-xs font-bold text-[#f3d1a1]">{hovered.priceLabel}</span>
                </div>
              )}

              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold leading-snug text-[#2b1b12]">{hovered.label}</h4>
                  {isSelectedItem(hovered) && (
                    <span className="shrink-0 rounded bg-[#e6efe2] px-1.5 py-0.5 text-[10px] font-bold text-[#3e6247]">
                      Dipilih
                    </span>
                  )}
                </div>

                {hovered.priceSub && (
                  <p className="num-tabular mt-0.5 text-[11px] font-medium text-[#7d451b]">{hovered.priceSub}</p>
                )}

                <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#543d2d]">
                  {hovered.layer === 'hotels' ? (
                    <Star className="mt-0.5 h-3 w-3 shrink-0 fill-[#b88628] text-[#b88628]" />
                  ) : hovered.layer === 'dining' ? (
                    <Utensils className="mt-0.5 h-3 w-3 shrink-0 text-[#9a5a2a]" />
                  ) : hovered.layer === 'station' ? (
                    <TrainFront className="mt-0.5 h-3 w-3 shrink-0 text-[#2b1b12]" />
                  ) : (
                    <Clock className="mt-0.5 h-3 w-3 shrink-0 text-[#3e6247]" />
                  )}
                  <span className="line-clamp-2">{hovered.extraLine}</span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {hovered.badges.map((b) => (
                    <span key={b} className="rounded bg-[#f4ece0] px-1.5 py-0.5 text-[10px] font-medium text-[#543d2d]">
                      {b}
                    </span>
                  ))}
                </div>

                {hovered.layer !== 'station' && hovered.id !== pointA?.id && (() => {
                  const est = estimateRouteBetween(
                    measureMode && pointA ? pointA.id : 'anchor-station',
                    measureMode && pointA ? pointA.zone : 'pusat',
                    hovered.id,
                    hovered.zone,
                  );
                  if (!est) return null;
                  return (
                    <p className="num-tabular mt-2 flex items-center gap-1.5 rounded bg-[#faf1dc] px-2 py-1 text-[10px] font-bold text-[#5c3f06]">
                      <Route className="h-3 w-3 shrink-0" />
                      <span>
                        {measureMode && pointA
                          ? `Dari ${pointA.shortLabel}: `
                          : `Dari ${isJogja ? 'Stasiun Tugu' : stationLabel}: `}
                        ±{formatKm(est.distanceKm)} · ±{formatTravelMin(est.carMinutes)} mobil
                      </span>
                    </p>
                  );
                })()}

                {hovered.layer !== 'station' && (
                  <p className="mt-2.5 border-t border-[#e8dac5] pt-2 text-[10px] font-bold text-[#563522]">
                    {measureMode
                      ? !pointA
                        ? 'Klik untuk jadikan Titik A (titik awal ukur)'
                        : pointA.id === hovered.id
                          ? 'Klik untuk batal memilih Titik A'
                          : 'Klik untuk hitung jarak & waktu dari Titik A'
                      : hovered.layer === 'hotels'
                        ? activeNightEntry?.hotelId === hovered.id
                          ? `Klik untuk batalkan hotel dari Malam ${activeNight}`
                          : `Klik untuk pilih hotel ini di Malam ${activeNight}`
                        : (() => {
                            const key = `${hovered.layer === 'destinations' ? 'destination' : 'dining'}:${hovered.id}`;
                            const assigned = itemDayMap.get(key);
                            if (!assigned) return `Klik untuk menambahkan ke Hari ${activeDay}`;
                            if (assigned.day === activeDay) return `Klik untuk menghapus dari Hari ${activeDay}`;
                            return `Saat ini di Hari ${assigned.day} — klik untuk pindahkan ke Hari ${activeDay}`;
                          })()}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Unified Mini Legend bottom-left */}
          <div className="pointer-events-none absolute bottom-3 left-3 hidden rounded-md border border-[#d8c7ae] bg-[#fffcf7]/95 px-3 py-2 text-[10px] text-[#543d2d] shadow-sm sm:block">
            <p className="font-bold text-[#2b1b12]">Keterangan Layer</p>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2b1b12]" /> Stasiun (Titik Awal)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#3e6247]" /> Destinasi Wisata
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a97b1e]" /> Hotel Keluarga
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9a5a2a]" /> Tempat Makan
              </span>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Combined Selected Tray */}
      <div className="rounded-lg border border-[#d8c7ae] bg-[#fffcf7] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[#2b1b12]">
            <Layers className="h-4 w-4 text-[#9a5a2a]" />
            Semua Pilihan dari Peta ({chosenSummary.length})
          </p>
          <span className="text-xs text-[#725947]">
            Klik tanda × untuk batalkan · ikon pensil untuk ubah harga
          </span>
        </div>

        {chosenSummary.length === 0 ? (
          <p className="mt-2 text-xs italic text-[#725947]">
            Belum ada yang dipilih. Arahkan kursor ke ikon di peta untuk melihat HTM/harga &amp; fasilitas, lalu klik untuk memilih.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {chosenSummary.map(({ item, badge, itemId, assignedDay }) => (
              <div
                key={`${item.layer}:${item.id}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#c8b698] bg-[#f4ece0] px-2.5 py-1.5 text-xs"
              >
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{
                    backgroundColor:
                      item.layer === 'hotels'
                        ? '#8c6313'
                        : item.layer === 'dining'
                          ? '#9a5a2a'
                          : '#3e6247',
                  }}
                >
                  {badge}
                </span>
                <span className="font-semibold text-[#2b1b12]">{item.shortLabel}</span>
                <span className="num-tabular text-[#7d451b]">{item.priceLabel}</span>
                {itemId && assignedDay !== undefined && (
                  <select
                    value={assignedDay}
                    onChange={(e) => onMoveStopDay(itemId, Number(e.target.value))}
                    className="cursor-pointer rounded border border-[#c8b698] bg-white px-1 py-0.5 text-[10px] font-bold text-[#2b1b12]"
                    aria-label={`Pindah hari untuk ${item.label}`}
                  >
                    {Array.from({ length: daysCount }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        H{d}
                      </option>
                    ))}
                  </select>
                )}
                {onEditItem && (
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="cursor-pointer rounded p-0.5 text-[#563522] hover:bg-[#e5d6c0]"
                    title="Ubah harga"
                    aria-label={`Ubah harga ${item.label}`}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handlePinClick(item)}
                  className="cursor-pointer rounded px-1 font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
                  title="Batalkan pilihan"
                  aria-label={`Batalkan ${item.label}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full Searchable Catalog below Map: Destinations (68), Hotels (31), & Dining (10) */}
      {(() => {
        const categories = Array.from(new Set(destinations.map((d) => d.category))).sort();
        const q = catalogSearch.trim().toLowerCase();
        const destFiltered = destinations.filter((d) => {
          if (catalogZone !== 'all' && d.zone !== catalogZone) return false;
          if (catalogCat !== 'all' && d.category !== catalogCat) return false;
          if (q && !`${d.name} ${d.shortDesc} ${d.facilities.join(' ')} ${d.address}`.toLowerCase().includes(q)) return false;
          return true;
        });
        const hotelFiltered = hotels
          .filter((h) => {
            if (catalogZone !== 'all' && h.zone !== catalogZone) return false;
            if (hotelStarFilter !== 'all' && String(h.stars) !== hotelStarFilter) return false;
            if (q && !`${h.name} ${h.area} ${h.distanceNote} ${h.familyHighlights.join(' ')}`.toLowerCase().includes(q)) return false;
            return true;
          })
          .sort((a, b) => a.pricePerNight - b.pricePerNight);
        const diningFiltered = diningSpots.filter((d) => {
          if (catalogZone !== 'all' && d.zone !== catalogZone) return false;
          if (q && !`${d.name} ${d.cuisine} ${d.familyTips} ${d.signatureDishes.join(' ')}`.toLowerCase().includes(q)) return false;
          return true;
        });

        return (
          <section className="rounded-lg border border-[#d8c7ae] bg-[#fffcf7] p-4">
            <div className="flex flex-col gap-3 border-b border-[#e8dac5] pb-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Katalog lengkap">
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'destinations'}
                  onClick={() => setCatalogTab('destinations')}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                    catalogTab === 'destinations' ? 'bg-[#3e6247] text-white' : 'bg-[#f4ece0] text-[#543d2d] hover:bg-[#e8dac5]'
                  }`}
                >
                  Destinasi ({destinations.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'hotels'}
                  onClick={() => setCatalogTab('hotels')}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                    catalogTab === 'hotels' ? 'bg-[#8c6313] text-white' : 'bg-[#faf1dc] text-[#5c3f06] hover:bg-[#f2e2bf]'
                  }`}
                >
                  Hotel ({hotels.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'dining'}
                  onClick={() => setCatalogTab('dining')}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                    catalogTab === 'dining' ? 'bg-[#9a5a2a] text-white' : 'bg-[#f9ecdf] text-[#7d451b] hover:bg-[#efd7bf]'
                  }`}
                >
                  Tempat Makan ({diningSpots.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#725947]" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={
                      catalogTab === 'hotels'
                        ? 'Cari hotel / area...'
                        : catalogTab === 'dining'
                          ? 'Cari kuliner...'
                          : 'Cari wisata...'
                    }
                    className="w-44 rounded border border-[#d8c7ae] bg-[#fffdf9] py-1.5 pl-8 pr-2.5 text-xs text-[#2b1b12]"
                  />
                </label>
                <select
                  value={catalogZone}
                  onChange={(e) => setCatalogZone(e.target.value)}
                  className="cursor-pointer rounded border border-[#d8c7ae] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2b1b12]"
                  aria-label="Filter zona"
                >
                  <option value="all">Semua Zona</option>
                  <option value="pusat">Pusat &amp; Heritage</option>
                  <option value="timur">Timur &amp; Gunungkidul</option>
                  <option value="selatan">Selatan &amp; Bantul</option>
                  <option value="utara">Utara &amp; Merapi</option>
                  <option value="barat">Barat &amp; Kulon Progo</option>
                </select>
                {catalogTab === 'destinations' && (
                  <select
                    value={catalogCat}
                    onChange={(e) => setCatalogCat(e.target.value)}
                    className="cursor-pointer rounded border border-[#d8c7ae] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2b1b12]"
                    aria-label="Filter kategori destinasi"
                  >
                    <option value="all">Semua Kategori</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
                {catalogTab === 'hotels' && (
                  <select
                    value={hotelStarFilter}
                    onChange={(e) => setHotelStarFilter(e.target.value)}
                    className="cursor-pointer rounded border border-[#c9a34c] bg-[#faf1dc] px-2.5 py-1.5 text-xs font-bold text-[#5c3f06]"
                    aria-label="Filter bintang hotel"
                  >
                    <option value="all">Semua Bintang</option>
                    <option value="3">Bintang 3</option>
                    <option value="4">Bintang 4</option>
                    <option value="5">Bintang 5</option>
                  </select>
                )}
              </div>
            </div>

            {catalogTab === 'destinations' && (
              <>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {destFiltered.map((d) => {
                    const meta = itemDayMap.get(`destination:${d.id}`);
                    const htm = isWeekend ? d.htmWeekend : d.htmWeekday;
                    return (
                      <div
                        key={d.id}
                        className={`flex gap-3 rounded-md border p-2.5 transition-colors ${
                          meta ? 'border-[#3e6247] bg-[#e6efe2]/45' : 'border-[#e5d5bc] bg-[#faf5ea]'
                        }`}
                      >
                        <img
                          src={d.imageUrl}
                          alt={d.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#ebe0cf] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#2b1b12]" title={d.name}>
                            {d.name}
                          </p>
                          <p className="text-[10px] text-[#725947]">
                            {ZONE_LABELS[d.zone] || d.zone} · {d.category}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#7d451b]">
                            {d.pricingUnit === 'free'
                              ? 'Gratis Masuk'
                              : d.pricingUnit === 'per_jeep_4'
                                ? `${formatRp(htm)}/jeep`
                                : `${formatRp(htm)}/org`}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#6b5847]">{d.openHours}</span>
                            <button
                              type="button"
                              onClick={() => onToggleDestination(d.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                meta && meta.day === activeDay
                                  ? 'bg-[#3e6247] text-white'
                                  : meta
                                    ? 'bg-[#9a5a2a] text-white'
                                    : 'border border-[#3e6247] bg-white text-[#3e6247] hover:bg-[#e6efe2]'
                              }`}
                            >
                              {meta && meta.day === activeDay
                                ? `✓ H${meta.day}`
                                : meta
                                  ? `H${meta.day}→H${activeDay}`
                                  : `+ Hari ${activeDay}`}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {destFiltered.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#725947]">
                    Tidak ada destinasi yang cocok dengan pencarian &quot;{catalogSearch}&quot;.
                  </p>
                )}
              </>
            )}

            {catalogTab === 'hotels' && (
              <>
                <p className="mt-2.5 text-[11px] text-[#6b5847]">
                  Diurutkan dari harga termurah · klik <strong>+ Malam {activeNight}</strong> untuk menetapkan hotel pada <strong>Malam {activeNight}</strong> (estimasi 2025–2026, bisa diubah kapan saja).
                </p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {hotelFiltered.map((h) => {
                    const assignedNights = hotelNightMap.get(h.id) || [];
                    const isActiveNightHere = assignedNights.includes(activeNight);
                    return (
                      <div
                        key={h.id}
                        className={`flex gap-3 rounded-md border p-2.5 transition-colors ${
                          isActiveNightHere
                            ? 'border-[#8c6313] bg-[#faf1dc]'
                            : assignedNights.length > 0
                              ? 'border-[#c9a34c] bg-[#faf1dc]/55'
                              : 'border-[#e5d5bc] bg-[#faf5ea]'
                        }`}
                      >
                        <img
                          src={h.imageUrl}
                          alt={h.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#ebe0cf] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#2b1b12]" title={h.name}>
                            {h.name}
                          </p>
                          <p className="truncate text-[10px] text-[#725947]">
                            {'★'.repeat(h.stars)} · {ZONE_LABELS[h.zone] || h.zone} · {h.breakfastIncluded ? 'Sarapan' : 'Room only'}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#5c3f06]">
                            {formatRp(h.pricePerNight)} / mlm
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#6b5847]" title={h.distanceNote}>
                              {assignedNights.length > 0 ? `Dipakai: ${formatNightBadge(assignedNights)}` : h.area}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleHotel(h.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                isActiveNightHere
                                  ? 'bg-[#8c6313] text-white'
                                  : 'border border-[#8c6313] bg-white text-[#5c3f06] hover:bg-[#faf1dc]'
                              }`}
                            >
                              {isActiveNightHere ? `✓ M${activeNight}` : `+ Malam ${activeNight}`}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {hotelFiltered.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#725947]">
                    Tidak ada hotel yang cocok dengan filter tersebut.
                  </p>
                )}
              </>
            )}

            {catalogTab === 'dining' && (
              <>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {diningFiltered.map((d) => {
                    const meta = itemDayMap.get(`dining:${d.id}`);
                    return (
                      <div
                        key={d.id}
                        className={`flex gap-3 rounded-md border p-2.5 transition-colors ${
                          meta ? 'border-[#9a5a2a] bg-[#f9ecdf]/65' : 'border-[#e5d5bc] bg-[#faf5ea]'
                        }`}
                      >
                        <img
                          src={d.imageUrl}
                          alt={d.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#ebe0cf] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#2b1b12]" title={d.name}>
                            {d.name}
                          </p>
                          <p className="text-[10px] text-[#725947]">
                            {ZONE_LABELS[d.zone] || d.zone} · {d.cuisine}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#7d451b]">
                            ±{formatRp(d.avgPricePerPerson)} / org
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#6b5847]">{d.openHours}</span>
                            <button
                              type="button"
                              onClick={() => onToggleDining(d.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                meta && meta.day === activeDay
                                  ? 'bg-[#9a5a2a] text-white'
                                  : meta
                                    ? 'bg-[#563522] text-white'
                                    : 'border border-[#9a5a2a] bg-white text-[#7d451b] hover:bg-[#f9ecdf]'
                              }`}
                            >
                              {meta && meta.day === activeDay
                                ? `✓ H${meta.day}`
                                : meta
                                  ? `H${meta.day}→H${activeDay}`
                                  : `+ Hari ${activeDay}`}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {diningFiltered.length === 0 && (
                  <p className="py-6 text-center text-xs text-[#725947]">
                    Tidak ada tempat makan yang cocok dengan pencarian &quot;{catalogSearch}&quot;.
                  </p>
                )}
              </>
            )}
          </section>
        );
      })()}
    </div>
  );
}
