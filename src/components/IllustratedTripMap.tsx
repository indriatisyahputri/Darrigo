import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BedDouble,
  Car,
  Check,
  Clock,
  ExternalLink,
  Home,
  Layers,
  MapPin,
  MapPinPlus,
  Pencil,
  Plane,
  Route,
  Search,
  Star,
  TrainFront,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type { Destination, DiningSpot, Hotel, HotelNight, ItineraryItem, TrainTicket } from '../lib/types';
import {
  formatDuration,
  formatRp,
  getLodgingType,
  LODGING_TYPE_LABELS,
  ZONE_LABELS,
  type TripOriginAnchor,
} from '../lib/format';
import {
  BOGOR_MAP_BOUNDS,
  estimateRouteBetween,
  formatKm,
  formatTravelMin,
  getGeoPoint,
  projectAnchorOnEdge,
  projectGeoToMap,
  projectPointToBounds,
  resolveAnchorGeo,
} from '../lib/jogjaGeo';
import { getDestinationArtKind, getDiningArtKind, getLodgingArtKind, MapLandmarkArt } from './IllustratedMapIcons';
import { IllustratedMapRoads } from './IllustratedMapRoads';
import { RealStreetMap, type StreetMapPin, type StreetMapSegment } from './RealStreetMap';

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
  originAnchor?: TripOriginAnchor;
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
  onOpenAddPlace?: () => void;
  onDeleteCustomPlace?: (placeId: string) => void;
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
  originAnchor,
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
  onOpenAddPlace,
  onDeleteCustomPlace,
}: IllustratedTripMapProps) {
  const isJogja = cityName.toLowerCase().includes('yogya');
  const isBogor = cityName.toLowerCase().includes('bogor');
  const [layer, setLayer] = useState<MapLayerFilter>(initialLayer);
  const [mapScope, setMapScope] = useState<MapScope>(
    initialLayer === 'hotels' && isJogja ? 'pusat' : 'populer',
  );
  const [hovered, setHovered] = useState<MapPinItem | null>(null);
  const [focusedPinId, setFocusedPinId] = useState<string | null>(null);
  const detailCardRef = useRef<HTMLDivElement | null>(null);
  const [measureMode, setMeasureMode] = useState(false);
  const [pointA, setPointA] = useState<MapPinItem | null>(null);
  const [pointB, setPointB] = useState<MapPinItem | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogZone, setCatalogZone] = useState('all');
  const [catalogCat, setCatalogCat] = useState('all');
  const [catalogTab, setCatalogTab] = useState<'destinations' | 'hotels' | 'dining'>('destinations');
  const [hotelStarFilter, setHotelStarFilter] = useState('all');
  const [lodgingTypeFilter, setLodgingTypeFilter] = useState('all');
  const [mapStyle, setMapStyle] = useState<'street' | 'illustrated'>('street');

  useEffect(() => {
    if (!focusedPinId) return;
    const t = setTimeout(() => {
      detailCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
    return () => clearTimeout(t);
  }, [focusedPinId]);

  useEffect(() => {
    setLayer(initialLayer);
    setHovered(null);
    setFocusedPinId(null);
    if (initialLayer === 'hotels' && isJogja) {
      setMapScope('pusat');
    }
  }, [initialLayer, isJogja]);

  const showCityStreets = isJogja && mapScope === 'pusat';

  // Starting-point anchor pin — dynamically reflects Step 2 transport mode (Kereta / Pesawat / Mobil Rental / Rumah)
  const anchorLabel = originAnchor?.label || stationLabel;
  const anchorShortLabel = originAnchor?.shortLabel || (isJogja ? 'Stasiun Tugu (YK)' : stationLabel);
  const anchorArt = originAnchor?.artKind || 'station';
  const anchorCategory = originAnchor?.category || 'Titik Awal Kereta';
  const anchorLegend = originAnchor?.legendLabel || 'Stasiun (Titik Awal)';
  const anchorIsTrain = originAnchor ? originAnchor.isTrain : true;
  const routeOpts = {
    allowJogjaFallback: isJogja,
    anchorOverride: isJogja ? getGeoPoint('anchor-station', 'pusat') : resolveAnchorGeo(cityName, anchorLabel, anchorIsTrain),
  };

  const [stationX, stationY] =
    isBogor && routeOpts.anchorOverride
      ? projectAnchorOnEdge(routeOpts.anchorOverride, BOGOR_MAP_BOUNDS)
      : showCityStreets
        ? KOTA_STATION_POS
        : isJogja
          ? ALL_STATION_POS
          : [14, 50];

  const stationPin: MapPinItem = {
    id: 'anchor-station',
    layer: 'station',
    label: anchorLabel,
    shortLabel: anchorShortLabel,
    category: anchorCategory,
    zone: 'pusat',
    x: stationX,
    y: stationY,
    artKind: anchorArt,
    priceLabel: anchorIsTrain && outboundTrain ? `Tiba ${outboundTrain.arriveTime} WIB` : 'Titik Awal',
    priceSub:
      anchorIsTrain && outboundTrain
        ? `${outboundTrain.trainName} (${outboundTrain.originCode}→${outboundTrain.destCode})`
        : anchorIsTrain
          ? 'Pilih kereta di Langkah 2'
          : 'Diatur dari Langkah 2 (Transport)',
    badges: anchorIsTrain
      ? isJogja
        ? ['Titik Turun Kereta', 'Area GoCar Instan', 'Dekat Jl. Malioboro']
        : ['Titik Turun Kereta', 'Titik Awal Rute']
      : [anchorCategory, 'Bisa diubah di 2. Transport'],
    extraLine: originAnchor?.subtitle || 'Titik awal perjalanan Anda saat tiba di kota tujuan.',
  };

  const isCustomCityEmpty =
    !isJogja && destinations.length === 0 && hotels.length === 0 && diningSpots.length === 0;

  // Build visible pins per layer toggle
  const pins: MapPinItem[] = [stationPin];

  if (layer === 'all' || layer === 'destinations') {
    const destList = !isJogja
      ? destinations
      : mapScope === 'populer'
        ? destinations.filter(
            (d) => POPULAR_JOGJA_IDS.has(d.id) || selectedDestIds.has(d.id) || d.id.startsWith('custom-place-'),
          )
        : destinations.filter((d) => d.zone === mapScope);
    destList.forEach((d, idx) => {
      const geo = getGeoPoint(d.id, d.zone, false);
      const customGeo = d.id.startsWith('custom-place-') ? getGeoPoint(d.id, d.zone) : null;
      const coords = isBogor && geo
        ? projectPointToBounds(geo.lat, geo.lng, BOGOR_MAP_BOUNDS)
        : !isJogja
          ? undefined
          : customGeo
            ? projectGeoToMap(customGeo.lat, customGeo.lng, mapScope)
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
        ? hotels.filter(
            (h) => POPULAR_HOTEL_IDS.has(h.id) || selectedHotelIds.has(h.id) || h.id.startsWith('custom-place-'),
          )
        : hotels.filter((h) => h.zone === mapScope);
    hotelList.forEach((h, idx) => {
      const geo = getGeoPoint(h.id, h.zone, false);
      const customGeo = h.id.startsWith('custom-place-') ? getGeoPoint(h.id, h.zone) : null;
      const rawCoords = isBogor && geo
        ? projectPointToBounds(geo.lat, geo.lng, BOGOR_MAP_BOUNDS)
        : customGeo && isJogja
          ? projectGeoToMap(customGeo.lat, customGeo.lng, mapScope)
          : showCityStreets
            ? KOTA_HOTEL_COORDS[h.id] || layoutGrid(hotelList.length, idx, 18, 88, 18, 80)
            : isJogja && mapScope === 'populer'
              ? ALL_HOTEL_COORDS[h.id] || EXTRA_ALL_HOTEL_COORDS[h.id]
              : isJogja
                ? layoutGrid(hotelList.length, idx, 15, 86, 20, 76)
                : undefined;
      const [x, y] = rawCoords
        ? layer === 'all' && !isBogor
          ? spreadForAllLayer('hotels', rawCoords[0], rawCoords[1])
          : rawCoords
        : layoutGrid(hotelList.length, idx, 18, 86, 18, 80);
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
        category: `${LODGING_TYPE_LABELS[getLodgingType(h)]} ★${h.stars}`,
        zone: h.zone,
        x,
        y,
        artKind: getLodgingArtKind(h),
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
    const POPULAR_DINING_IDS = new Set([
      'dine-yu-djum',
      'dine-raminten',
      'dine-soto-kadipiro',
      'dine-kopi-joss',
      'dine-tempo-gelato',
      'dine-abhayagiri',
      'dine-rama-shinta',
      'dine-bakmi-mbah-gito',
      'dine-de-slili',
      'dine-kopi-klothok',
      'dine-jejamuran',
      'dine-sate-ratu',
      'dine-kopi-merapi',
      'dine-seafood-depok',
      'dine-sate-klathak',
      'dine-mbah-marto',
      'dine-kopi-ampirono',
      'dine-tumpeng-menoreh',
    ]);
    const EXTRA_ALL_DINING_COORDS: Record<string, [number, number]> = {
      'dine-soto-kadipiro': [29, 44],
      'dine-rama-shinta': [78, 30],
      'dine-de-slili': [87, 78],
      'dine-sate-ratu': [48, 22],
      'dine-kopi-merapi': [62, 16],
      'dine-seafood-depok': [18, 80],
      'dine-kopi-ampirono': [20, 32],
      'dine-tumpeng-menoreh': [12, 30],
      'dine-gudeg-mbah-lindhu': [39, 39],
      'dine-gudeg-pawon': [60, 56],
      'dine-bakmi-pak-pele': [46, 51],
      'dine-bale-raos': [41, 56],
      'dine-ayam-suharti': [64, 48],
      'dine-kandang-ingkung': [72, 42],
      'dine-sego-abang-gk': [82, 65],
      'dine-bakmi-mbah-mo': [38, 76],
      'dine-mie-lethek-mendes': [44, 78],
      'dine-waroeng-pohon': [34, 68],
      'dine-tengkleng-gajah': [55, 19],
      'dine-westlake-resto': [31, 28],
      'dine-geblek-pari': [22, 35],
    };
    const dineList = !isJogja
      ? diningSpots
      : mapScope === 'populer'
        ? diningSpots.filter(
            (d) => POPULAR_DINING_IDS.has(d.id) || selectedDiningIds.has(d.id) || d.id.startsWith('custom-place-'),
          )
        : diningSpots.filter((d) => d.zone === mapScope);
    dineList.forEach((d, idx) => {
      const geo = getGeoPoint(d.id, d.zone, false);
      const customGeo = d.id.startsWith('custom-place-') ? getGeoPoint(d.id, d.zone) : null;
      const rawCoords = isBogor && geo
        ? projectPointToBounds(geo.lat, geo.lng, BOGOR_MAP_BOUNDS)
        : customGeo && isJogja
          ? projectGeoToMap(customGeo.lat, customGeo.lng, mapScope)
          : showCityStreets
            ? KOTA_DINING_COORDS[d.id] || layoutGrid(dineList.length, idx, 16, 86, 20, 82)
            : isJogja && mapScope === 'populer'
              ? ALL_DINING_COORDS[d.id] || EXTRA_ALL_DINING_COORDS[d.id]
              : isJogja
                ? layoutGrid(dineList.length, idx, 15, 86, 22, 82)
                : undefined;
      const [x, y] = rawCoords
        ? layer === 'all' && !isBogor
          ? spreadForAllLayer('dining', rawCoords[0], rawCoords[1])
          : rawCoords
        : layoutGrid(dineList.length, idx, 16, 86, 20, 82);
      pins.push({
        id: d.id,
        layer: 'dining',
        label: d.name,
        shortLabel: d.name
          .replace('Warung ', '')
          .replace('Resto ', '')
          .replace(' & Lesehan Malioboro', '')
          .replace(' Kotabaru', '')
          .replace(' (Asli 1921)', '')
          .replace(' Yogyakarta', '')
          .replace(' (View Prambanan)', '')
          .replace(' (Sawah & Joglo)', '')
          .replace(' (Pesisir Gunungkidul)', '')
          .replace(' (Alun-Alun Utara)', '')
          .replace(' (Code, Bantul)', '')
          .replace(' (Bantul)', '')
          .replace(' (Jl. Kaliurang)', '')
          .replace(' (Kepuharjo)', '')
          .replace(' (Nanggulan)', '')
          .replace(' (Gunungkidul)', '')
          .replace(' (Gedongkuning)', '')
          .replace(' (Kuliner Keraton)', ''),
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
    // Always open the Detail Card first so user can review HTM/rate/facilities before checking/selecting!
    setFocusedPinId((prev) => (prev === item.id ? null : item.id));
    setHovered(null);
  };

  const focusedPin = focusedPinId ? pins.find((p) => p.id === focusedPinId) || null : null;

  const routeEstimate =
    pointA && pointB
      ? estimateRouteBetween(pointA.id, pointA.zone, pointB.id, pointB.zone, routeOpts)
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
  const mapSubtitle = isJogja
    ? scopeTitles[mapScope]
    : isBogor
      ? '(POSISI GPS ASLI · UTARA DI ATAS · KLIK IKON UNTUK PILIH)'
      : '(SEMUA ZONA · KLIK GAMBAR UNTUK PILIH / BATAL)';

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
    station: { ring: '#172620', pill: '#172620', text: '#fffdf8' },
    destinations: { ring: '#2b6e52', pill: '#fffdf8', selectedBg: '#2b6e52' },
    hotels: { ring: '#b88b2a', pill: '#f9f1de', selectedBg: '#926b17' },
    dining: { ring: '#c46b2f', pill: '#faeee3', selectedBg: '#c46b2f' },
  };

  const compactPins = layer === 'all';

  return (
    <div className="space-y-3">
      {/* ONE Single Clean Compact Toolbar above the Map */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ccd3cb] bg-[#fffdf8] px-3 py-2">
        {/* Left: Simple Layer Toggle */}
        <div className="inline-flex items-center gap-1" role="tablist" aria-label="Filter layer peta">
          {(
            [
              ['all', 'Semua', Layers, '#1f4739'],
              ['destinations', 'Wisata', MapPin, '#2b6e52'],
              ['hotels', 'Penginapan', BedDouble, '#926b17'],
              ['dining', 'Makan', Utensils, '#c46b2f'],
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
                  active ? 'text-white' : 'text-[#3c4e46] hover:bg-[#f3f1e9]'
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
            <label className="inline-flex items-center gap-1.5 text-[#5a6b63]">
              <span className="font-semibold">Area:</span>
              <select
                value={mapScope}
                onChange={(e) => {
                  setMapScope(e.target.value as MapScope);
                  setHovered(null);
                }}
                className="num-tabular cursor-pointer rounded border border-[#ccd3cb] bg-[#f6f4ec] px-2 py-1 text-xs font-bold text-[#172620]"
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
                className="num-tabular cursor-pointer rounded border border-[#9fb592] bg-[#e3efe9] px-2 py-1 text-xs font-bold text-[#2b4732]"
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
              <label className="inline-flex items-center gap-1.5 text-[#5a410b]">
                <span className="font-semibold">Hotel:</span>
                <select
                  value={activeNight}
                  onChange={(e) => onChangeActiveNight(Number(e.target.value))}
                  className="num-tabular cursor-pointer rounded border border-[#cbb06c] bg-[#f9f1de] px-2 py-1 text-xs font-bold text-[#5a410b]"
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
                className="num-tabular cursor-pointer rounded border border-[#ccd3cb] bg-[#f6f4ec] px-2 py-1 text-xs font-bold text-[#172620]"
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
                  className="cursor-pointer rounded border border-[#926b17] bg-[#fffdf8] px-2 py-1 text-[11px] font-bold text-[#5a410b] hover:bg-[#f9f1de]"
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
                ? 'bg-[#c46b2f] text-white'
                : 'border border-[#cbb06c] bg-[#f9f1de] text-[#5a410b] hover:bg-[#f2e6cf]'
            }`}
            title="Klik dua titik di peta untuk estimasi jarak (km) & waktu tempuh"
          >
            <Route className="h-3.5 w-3.5" />
            <span>Ukur A→B</span>
          </button>

          {onOpenAddPlace && (
            <button
              type="button"
              onClick={onOpenAddPlace}
              className="bubble-pill inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#1f4739] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#16342a]"
              title="Tambah lokasi baru ke peta menggunakan koordinat Google Maps"
            >
              <MapPinPlus className="h-3.5 w-3.5" />
              <span>+ Tempat</span>
            </button>
          )}

          <div className="inline-flex rounded-full border border-[#ccd3cb] bg-[#f3f1e9] p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setMapStyle('street')}
              className={`cursor-pointer rounded-full px-2.5 py-0.5 transition-colors ${
                mapStyle === 'street' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:text-[#172620]'
              }`}
            >
              Peta Jalan
            </button>
            <button
              type="button"
              onClick={() => setMapStyle('illustrated')}
              className={`cursor-pointer rounded-full px-2.5 py-0.5 transition-colors ${
                mapStyle === 'illustrated' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:text-[#172620]'
              }`}
            >
              Ilustrasi
            </button>
          </div>
        </div>
      </div>

      {/* Inline A -> B Distance Estimator Strip (only shown when Ukur A->B mode is active) */}
      {measureMode && (
        <div className="space-y-2 rounded-2xl border-2 border-[#c46b2f] bg-[#f9f1de] px-3.5 py-2.5 text-xs text-[#172620]">
          {/* Mobile-friendly dropdown picker so users can choose A & B without aiming at tiny pins */}
          <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[1fr_auto_1fr]">
            <select
              value={pointA?.id || ''}
              onChange={(e) => {
                const chosen = pins.find((p) => p.id === e.target.value) || null;
                setPointA(chosen);
                if (chosen && pointB?.id === chosen.id) setPointB(null);
              }}
              aria-label="Pilih Titik A"
              className="h-9 w-full rounded-full border border-[#cbb06c] bg-[#fffdf8] px-3 text-[16px] font-bold text-[#172620] focus:border-[#1f4739] focus:outline-none sm:text-xs"
            >
              <option value="">A · Pilih tempat awal (atau klik peta)...</option>
              {pins.map((p) => (
                <option key={`a-${p.id}`} value={p.id}>
                  {p.layer === 'station' ? 'Titik Awal: ' : p.layer === 'hotels' ? 'Penginapan: ' : p.layer === 'dining' ? 'Makan: ' : ''}
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const tmp = pointA;
                setPointA(pointB);
                setPointB(tmp);
              }}
              disabled={!pointA || !pointB}
              className="mx-auto inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#cbb06c] bg-[#fffdf8] text-[#1f4739] hover:bg-white disabled:opacity-40"
              title="Tukar Titik A dan B"
              aria-label="Tukar Titik A dan B"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
            <select
              value={pointB?.id || ''}
              onChange={(e) => {
                const chosen = pins.find((p) => p.id === e.target.value) || null;
                setPointB(chosen);
                if (chosen && pointA?.id === chosen.id) setPointA(null);
              }}
              aria-label="Pilih Titik B"
              className="h-9 w-full rounded-full border border-[#cbb06c] bg-[#fffdf8] px-3 text-[16px] font-bold text-[#172620] focus:border-[#c46b2f] focus:outline-none sm:text-xs"
            >
              <option value="">B · Pilih tempat tujuan (atau klik peta)...</option>
              {pins.map((p) => (
                <option key={`b-${p.id}`} value={p.id}>
                  {p.layer === 'station' ? 'Titik Awal: ' : p.layer === 'hotels' ? 'Penginapan: ' : p.layer === 'dining' ? 'Makan: ' : ''}
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
          {!pointA ? (
            <p className="font-semibold text-[#5a410b]">
              Mode Ukur Jarak aktif — klik <strong>Titik A</strong> (stasiun, wisata, hotel, atau tempat makan) di peta.
            </p>
          ) : !pointB ? (
            <p className="font-semibold text-[#5a410b]">
              <span className="mr-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1f4739] text-[10px] font-extrabold text-white">
                A
              </span>
              <strong>{pointA.label}</strong> — sekarang klik <strong>Titik B</strong> di peta untuk melihat estimasi km &amp; menit.
            </p>
          ) : routeEstimate ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5 font-bold">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1f4739] text-[10px] text-white">
                  A
                </span>
                <span className="max-w-[160px] truncate">{pointA.shortLabel}</span>
                <span className="text-[#c46b2f]">→</span>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#c46b2f] text-[10px] text-white">
                  B
                </span>
                <span className="max-w-[160px] truncate">{pointB.shortLabel}</span>
              </div>

              <div className="num-tabular flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#1f4739] px-2 py-0.5 font-extrabold text-[#fffdf8]">
                  ±{formatKm(routeEstimate.distanceKm)}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-[#fffdf8] px-2 py-0.5 font-bold text-[#2b6e52] ring-1 ring-[#9fb592]">
                  <Car className="h-3 w-3" /> Mobil ±{formatTravelMin(routeEstimate.carMinutes)}
                </span>
                <span className="rounded bg-[#fffdf8] px-2 py-0.5 font-semibold text-[#3c4e46] ring-1 ring-[#ccd3cb]">
                  Motor ±{formatTravelMin(routeEstimate.bikeMinutes)}
                </span>
                <span className="hidden text-[11px] text-[#5a6b63] lg:inline">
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#cbb06c] bg-[#fffdf8] px-2 py-1 text-[11px] font-bold text-[#1f4739] hover:bg-white"
                  title="Tukar Titik A dan B"
                >
                  <ArrowLeftRight className="h-3 w-3" /> Balik
                </button>
                {routeEstimate && (
                  <a
                    href={routeEstimate.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded bg-[#2b6e52] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#1f533d]"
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
                className="cursor-pointer rounded border border-[#ccd3cb] bg-[#fffdf8] px-2 py-1 text-[11px] font-bold text-[#3c4e46] hover:bg-white"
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
              className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[#1f4739] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#16342a]"
            >
              <X className="h-3 w-3" /> Selesai
            </button>
          </div>
          </div>
        </div>
      )}

      {/* Real Google-Maps-Style Street Map (default — only Wisata, Penginapan & Tempat Makan!) OR Illustrated Map */}
      <div className="relative overflow-hidden rounded-lg border-2 border-[#adbab0] bg-[#f5f2e8] shadow-[0_8px_24px_rgba(31,71,57,0.08)]">
        {mapStyle === 'street' ? (() => {
          const streetPins: StreetMapPin[] = [];
          pins.forEach((item) => {
            const geo =
              item.id === 'anchor-station' && 'anchorOverride' in routeOpts
                ? routeOpts.anchorOverride
                : getGeoPoint(item.id, item.zone, isJogja);
            if (!geo) return;
            const selected = isSelectedItem(item);
            const isA = pointA?.id === item.id;
            const isB = pointB?.id === item.id;
            streetPins.push({
              id: item.id,
              kind:
                item.layer === 'station'
                  ? 'station'
                  : item.layer === 'hotels'
                    ? 'hotel'
                    : item.layer === 'dining'
                      ? 'dining'
                      : 'destination',
              label: item.shortLabel,
              lat: geo.lat,
              lng: geo.lng,
              selected,
              // IMPORTANT: Never tie `active` to `hovered?.id` or Leaflet tears down the marker between mouseover & click!
              active: isA || isB || focusedPinId === item.id,
              badgeText: isA ? 'A' : isB ? 'B' : undefined,
              badgeColor: isA ? '#1f4739' : isB ? '#c46b2f' : undefined,
              artKind: item.artKind,
            });
          });
          const aGeo =
            pointA &&
            (pointA.id === 'anchor-station' && 'anchorOverride' in routeOpts
              ? routeOpts.anchorOverride
              : getGeoPoint(pointA.id, pointA.zone, isJogja));
          const bGeo =
            pointB &&
            (pointB.id === 'anchor-station' && 'anchorOverride' in routeOpts
              ? routeOpts.anchorOverride
              : getGeoPoint(pointB.id, pointB.zone, isJogja));
          const streetSegments: StreetMapSegment[] =
            measureMode && aGeo && bGeo && routeEstimate
              ? [
                  {
                    id: `measure-${pointA!.id}-${pointB!.id}`,
                    from: aGeo,
                    to: bGeo,
                    color: '#c46b2f',
                    weight: 5,
                    label: `±${formatKm(routeEstimate.distanceKm)} · ±${formatTravelMin(routeEstimate.carMinutes)}`,
                  },
                ]
              : [];

          return (
            <div className="relative p-2 sm:p-2.5">
              <RealStreetMap
                pins={streetPins}
                segments={streetSegments}
                fitKey={`${cityName}-${mapScope}-${layer}-${streetPins.length}`}
                heightClass="h-[460px] sm:h-[560px]"
                fallbackCenter={isJogja ? [-7.7956, 110.3695] : isBogor ? [-6.65, 106.92] : [-6.9175, 107.6191]}
                fallbackZoom={12}
                onPinClick={(id) => {
                  const found = pins.find((p) => p.id === id);
                  if (found) handlePinClick(found);
                }}
                onPinHover={(id) => {
                  if (!id) {
                    setHovered(null);
                    return;
                  }
                  const found = pins.find((p) => p.id === id);
                  if (found) setHovered(found);
                }}
                onMapClick={() => {
                  setHovered(null);
                  setFocusedPinId(null);
                }}
              />

              {/* Subtle Legend Pill bottom-left */}
              <div className="pointer-events-none absolute bottom-5 left-5 z-[400] hidden flex-wrap items-center gap-2.5 rounded-full border border-[#c3cdc5] bg-[#fffdf8]/95 px-3 py-1.5 text-[10.5px] font-bold text-[#3c4e46] shadow-md sm:flex">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#172620]" /> Titik Awal
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1f4739]" /> Wisata
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#926b17]" /> Penginapan
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#c46b2f]" /> Makan
                </span>
              </div>

              {/* Clean floating desktop hover card docked bottom-right (hidden while a pin Detail Card is open) */}
              {hovered && !focusedPin && (
                <div className="animate-popover pointer-events-none absolute bottom-5 right-5 z-[500] hidden w-72 overflow-hidden rounded-2xl border border-[#9fb0a5] bg-[#fffdf8] shadow-[0_14px_32px_rgba(23,38,32,0.24)] md:block lg:w-80">
                  {hovered.imageUrl ? (
                    <div className="relative h-28 w-full bg-[#e3e8e2]">
                      <img
                        src={hovered.imageUrl}
                        alt={hovered.label}
                        decoding="async"
                        className="h-full w-full object-cover object-[50%_35%]"
                      />
                      <span className="absolute left-2 top-2 rounded bg-[#172620]/85 px-2 py-0.5 text-[10px] font-semibold text-[#fffdf8]">
                        {hovered.category}
                      </span>
                      <span className="num-tabular absolute bottom-2 right-2 rounded bg-[#fffdf8]/95 px-2 py-0.5 text-xs font-extrabold text-[#1f4739]">
                        {hovered.priceLabel}
                      </span>
                    </div>
                  ) : null}
                  <div className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold leading-snug text-[#172620]">{hovered.label}</h4>
                      {isSelectedItem(hovered) && (
                        <span className="shrink-0 rounded bg-[#e3efe9] px-1.5 py-0.5 text-[10px] font-bold text-[#2b6e52]">
                          Dipilih
                        </span>
                      )}
                    </div>
                    {hovered.priceSub && (
                      <p className="num-tabular mt-0.5 text-[11px] font-medium text-[#9a4f1c]">{hovered.priceSub}</p>
                    )}
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-[#3c4e46]">{hovered.extraLine}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {hovered.badges.slice(0, 4).map((b) => (
                        <span key={b} className="rounded bg-[#f3f1e9] px-1.5 py-0.5 text-[10px] font-medium text-[#3c4e46]">
                          {b}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 border-t border-[#dde3dc] pt-1.5 text-[10px] font-bold text-[#1f4739]">
                      Klik ikon untuk lihat detail &amp; ceklis pilihan
                    </p>
                  </div>
                </div>
              )}

              {isCustomCityEmpty && (
                <div className="pointer-events-none absolute inset-x-0 top-14 z-[400] flex justify-center px-3">
                  <div className="pointer-events-auto rounded-full border border-[#cbb06c] bg-[#fffdf8]/95 px-4 py-1.5 text-center text-xs font-bold text-[#5a410b] shadow-md">
                    Belum ada lokasi tersimpan untuk {cityName} — klik <strong>+ Tempat</strong> untuk menambahkan!
                  </div>
                </div>
              )}
            </div>
          );
        })() : (
        <>
        <div className="relative z-10 px-4 pt-5 text-center sm:pt-6">
          <h3 className="text-lg font-extrabold tracking-[0.04em] text-[#172620] sm:text-2xl">
            {mapTitle}
          </h3>
          <p className="mt-0.5 text-xs font-bold tracking-[0.08em] text-[#42554d] sm:text-sm">
            {mapSubtitle}
          </p>
          <p className="mt-1 text-[10px] font-semibold text-[#9a4f1c] md:hidden">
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
                    stroke="#fffdf8"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeOpacity="0.95"
                  />
                  <path
                    d={`M ${visibleA.x} ${visibleA.y} Q ${cx} ${cy} ${visibleB.x} ${visibleB.y}`}
                    fill="none"
                    stroke="#c46b2f"
                    strokeWidth="0.72"
                    strokeDasharray="1.8 1.2"
                    strokeLinecap="round"
                  />
                </svg>
                <div
                  className="num-tabular pointer-events-none absolute z-[38] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 border-[#fffdf8] bg-[#1f4739] px-2.5 py-1 text-[11px] font-extrabold text-[#fffdf8] shadow-lg"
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
              <span className="mt-0.5 inline-block rounded bg-[#fffdf8]/95 px-1.5 py-0.5 text-[9px] font-bold text-[#1f4739] ring-1 ring-[#c6c1b1]">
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
              ? 'bg-[#172620] text-[#fffdf8] ring-2 ring-[#fffdf8]'
              : isSelected
                ? 'text-white'
                : isHovered
                  ? 'bg-[#1f4739] text-[#fffdf8]'
                  : item.layer === 'hotels'
                    ? 'bg-[#f9f1de]/95 text-[#5a410b] ring-1 ring-[#cbb06c]'
                    : item.layer === 'dining'
                      ? 'bg-[#faeee3]/95 text-[#7e4016] ring-1 ring-[#c99265]'
                      : 'bg-[#fffdf8]/95 text-[#172620] ring-1 ring-[#b7c7a9]';

            const selectedPillBg =
              item.layer === 'hotels'
                ? layerColors.hotels.selectedBg
                : item.layer === 'dining'
                  ? layerColors.dining.selectedBg
                  : layerColors.destinations.selectedBg;

            const ringColor =
              item.layer === 'station'
                ? '#172620'
                : item.layer === 'hotels'
                  ? '#b88b2a'
                  : item.layer === 'dining'
                    ? '#c46b2f'
                    : '#2b6e52';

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
                        ? 'bg-[#e0ebe4] ring-2 ring-[#172620] shadow-[0_4px_12px_rgba(23,38,32,0.28)]'
                        : isSelected
                          ? 'scale-105 bg-[#fffdf8] shadow-[0_4px_12px_rgba(23,38,32,0.28)]'
                          : isHovered
                            ? 'scale-110 bg-[#fffdf8] shadow-[0_6px_16px_rgba(23,38,32,0.25)]'
                            : 'bg-[#fffdf8]/90 shadow-[0_2px_6px_rgba(31,71,57,0.12)] hover:scale-105'
                    }`}
                    style={
                      !isStation
                        ? { boxShadow: `0 0 0 ${isSelected || isHovered ? 2.2 : 1.1}px ${ringColor}` }
                        : undefined
                    }
                  >
                    <MapLandmarkArt kind={item.artKind} className={artSize} />
                    {pointA?.id === item.id && (
                      <span className="absolute -left-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#1f4739] text-[10px] font-extrabold text-white ring-2 ring-[#fffdf8]">
                        A
                      </span>
                    )}
                    {pointB?.id === item.id && (
                      <span className="absolute -left-1.5 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#c46b2f] text-[10px] font-extrabold text-white ring-2 ring-[#fffdf8]">
                        B
                      </span>
                    )}
                    {isSelected && (
                      <span
                        className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-white ring-2 ring-[#f5f2e8] sm:h-5 sm:w-5"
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

          {/* Floating Hover Card (desktop pointer only — prevents stuck/clipped popovers on iPhone touch) */}
          {hovered && (
            <div
              className="animate-popover pointer-events-none absolute z-[60] hidden w-72 overflow-hidden rounded-lg border border-[#9fb0a5] bg-[#fffdf8] shadow-[0_14px_32px_rgba(23,38,32,0.24)] md:block lg:w-80"
              style={{
                left: hovered.x > 55 ? undefined : `min(${Math.max(2, hovered.x + 5)}%, calc(100% - 332px))`,
                right: hovered.x > 55 ? `max(12px, calc(${100 - hovered.x}% + 22px))` : undefined,
                top: hovered.y > 55 ? undefined : `max(12px, calc(${hovered.y}% - 26px))`,
                bottom: hovered.y > 55 ? `max(12px, calc(${100 - hovered.y}% - 20px))` : undefined,
              }}
            >
              {hovered.imageUrl ? (
                <div className="relative h-32 w-full bg-[#e3e8e2]">
                  <img
                    src={hovered.imageUrl}
                    alt={hovered.label}
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_35%]"
                  />
                  <span className="absolute left-2 top-2 rounded bg-[#172620]/85 px-2 py-0.5 text-[10px] font-semibold text-[#fffdf8]">
                    {hovered.category}
                  </span>
                  <span className="num-tabular absolute bottom-2 right-2 rounded bg-[#fffdf8]/95 px-2 py-0.5 text-xs font-extrabold text-[#1f4739]">
                    {hovered.priceLabel}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between border-b border-[#dde3dc] bg-[#172620] px-3 py-2.5 text-[#fffdf8]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                    {hovered.artKind === 'car' ? (
                      <Car className="h-4 w-4" />
                    ) : hovered.artKind === 'plane' ? (
                      <Plane className="h-4 w-4" />
                    ) : hovered.artKind === 'home' ? (
                      <Home className="h-4 w-4" />
                    ) : (
                      <TrainFront className="h-4 w-4" />
                    )}{' '}
                    {hovered.category}
                  </span>
                  <span className="num-tabular text-xs font-bold text-[#f4d5a6]">{hovered.priceLabel}</span>
                </div>
              )}

              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold leading-snug text-[#172620]">{hovered.label}</h4>
                  {isSelectedItem(hovered) && (
                    <span className="shrink-0 rounded bg-[#e3efe9] px-1.5 py-0.5 text-[10px] font-bold text-[#2b6e52]">
                      Dipilih
                    </span>
                  )}
                </div>

                {hovered.priceSub && (
                  <p className="num-tabular mt-0.5 text-[11px] font-medium text-[#9a4f1c]">{hovered.priceSub}</p>
                )}

                <div className="mt-2 flex items-start gap-1.5 text-[11px] text-[#3c4e46]">
                  {hovered.layer === 'hotels' ? (
                    <Star className="mt-0.5 h-3 w-3 shrink-0 fill-[#b88628] text-[#b88628]" />
                  ) : hovered.layer === 'dining' ? (
                    <Utensils className="mt-0.5 h-3 w-3 shrink-0 text-[#c46b2f]" />
                  ) : hovered.layer === 'station' ? (
                    hovered.artKind === 'car' ? (
                      <Car className="mt-0.5 h-3 w-3 shrink-0 text-[#172620]" />
                    ) : hovered.artKind === 'plane' ? (
                      <Plane className="mt-0.5 h-3 w-3 shrink-0 text-[#172620]" />
                    ) : hovered.artKind === 'home' ? (
                      <Home className="mt-0.5 h-3 w-3 shrink-0 text-[#172620]" />
                    ) : (
                      <TrainFront className="mt-0.5 h-3 w-3 shrink-0 text-[#172620]" />
                    )
                  ) : (
                    <Clock className="mt-0.5 h-3 w-3 shrink-0 text-[#2b6e52]" />
                  )}
                  <span className="line-clamp-2">{hovered.extraLine}</span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {hovered.badges.map((b) => (
                    <span key={b} className="rounded bg-[#f3f1e9] px-1.5 py-0.5 text-[10px] font-medium text-[#3c4e46]">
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
                    routeOpts,
                  );
                  if (!est) return null;
                  return (
                    <p className="num-tabular mt-2 flex items-center gap-1.5 rounded bg-[#f9f1de] px-2 py-1 text-[10px] font-bold text-[#5a410b]">
                      <Route className="h-3 w-3 shrink-0" />
                      <span>
                        {measureMode && pointA
                          ? `Dari ${pointA.shortLabel}: `
                          : `Dari ${anchorShortLabel}: `}
                        ±{formatKm(est.distanceKm)} · ±{formatTravelMin(est.carMinutes)} mobil
                      </span>
                    </p>
                  );
                })()}

                {hovered.layer !== 'station' && (
                  <p className="mt-2.5 border-t border-[#dde3dc] pt-2 text-[10px] font-bold text-[#1f4739]">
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
          <div className="pointer-events-none absolute bottom-3 left-3 hidden rounded-md border border-[#ccd3cb] bg-[#fffdf8]/95 px-3 py-2 text-[10px] text-[#3c4e46] shadow-sm sm:block">
            <p className="font-bold text-[#172620]">Keterangan Layer</p>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#172620]" /> {anchorLegend}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2b6e52]" /> Destinasi Wisata
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b88b2a]" /> Penginapan (Hotel/Villa/Glamping)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c46b2f]" /> Tempat Makan
              </span>
            </div>
          </div>
        </div>
        </div>

        {/* Helpful Empty-State Guide Overlay for custom cities like Bogor (always centered on mobile & desktop!) */}
        {isCustomCityEmpty && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-4 pt-20">
            <div className="bubble-card pointer-events-auto max-w-sm border-2 border-[#b3bfb6] bg-[#fffdf8]/95 p-5 text-center shadow-xl backdrop-blur-sm">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#e3efe9] text-[#1f4739]">
                <MapPinPlus className="h-5 w-5" />
              </span>
              <h4 className="mt-2.5 text-sm font-extrabold text-[#172620]">
                Peta {cityName} masih kosong
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#5a6b63]">
                Karena <strong>{cityName}</strong> adalah kota tujuan bebas, belum ada tempat bawaan. Cari nama wisata, penginapan, atau tempat makan langsung lalu taruh di peta!
              </p>
              <p className="mt-2 rounded-full bg-[#f6f4ec] px-3 py-1 text-[11px] font-semibold text-[#1f4739]">
                Titik awal: <strong>{anchorShortLabel}</strong> ({anchorCategory.replace('Titik Awal ', '')})
              </p>
              {onOpenAddPlace && (
                <button
                  type="button"
                  onClick={onOpenAddPlace}
                  className="bubble-pill mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1f4739] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_#132c23] hover:bg-[#16342a]"
                >
                  <MapPinPlus className="h-3.5 w-3.5" /> Tambah Tempat ke {cityName}
                </button>
              )}
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {/* Interactive Pin Detail Card (opens when clicking/tapping ANY location on Peta Jalan or Ilustrasi!) */}
      {focusedPin && (() => {
        const selected = isSelectedItem(focusedPin);
        const isDest = focusedPin.layer === 'destinations';
        const isDine = focusedPin.layer === 'dining';
        const isHotel = focusedPin.layer === 'hotels';
        const isStation = focusedPin.layer === 'station';
        const assignedDay = isDest || isDine
          ? itemDayMap.get(`${isDest ? 'destination' : 'dining'}:${focusedPin.id}`)
          : undefined;
        const hotelNightsForPin = isHotel ? hotelNightMap.get(focusedPin.id) || [] : [];
        const isAssignedActiveNight = isHotel && activeNightEntry?.hotelId === focusedPin.id;
        const estFromAnchor = !isStation
          ? estimateRouteBetween(
              measureMode && pointA ? pointA.id : 'anchor-station',
              measureMode && pointA ? pointA.zone : 'pusat',
              focusedPin.id,
              focusedPin.zone,
              routeOpts,
            )
          : null;
        const mapsUrl =
          focusedPin.rawDest?.sourceUrl ||
          focusedPin.rawHotel?.sourceUrl ||
          focusedPin.rawDining?.sourceUrl ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${focusedPin.label} ${cityName}`)}`;
        const isCustom = focusedPin.id.startsWith('custom-place-');

        return (
          <div
            ref={detailCardRef}
            className="bubble-card border-2 border-[#1f4739] bg-[#fffdf8] p-3.5 shadow-[0_10px_28px_rgba(23,38,32,0.16)] sm:p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              {focusedPin.imageUrl && (
                <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-[#e3e8e2] sm:h-28 sm:w-36">
                  <img
                    src={focusedPin.imageUrl}
                    alt={focusedPin.label}
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_35%]"
                  />
                  <span className="absolute left-2 top-2 rounded-full bg-[#172620]/85 px-2 py-0.5 text-[10px] font-bold text-[#fffdf8]">
                    {focusedPin.category}
                  </span>
                  <span className="num-tabular absolute bottom-2 right-2 rounded-full bg-[#fffdf8]/95 px-2.5 py-0.5 text-xs font-extrabold text-[#1f4739]">
                    {focusedPin.priceLabel}
                  </span>
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!focusedPin.imageUrl && (
                        <span className="rounded-full bg-[#e9e7de] px-2 py-0.5 text-[10px] font-bold text-[#172620]">
                          {focusedPin.category}
                        </span>
                      )}
                      {selected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#dce9d5] px-2 py-0.5 text-[10px] font-extrabold text-[#2b4732]">
                          <Check className="h-3 w-3 stroke-[3]" />
                          {isHotel
                            ? formatNightBadge(hotelNightsForPin)
                            : assignedDay
                              ? `Terpilih · Hari ${assignedDay.day}`
                              : 'Dipilih'}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1 text-base font-extrabold leading-snug text-[#172620]">
                      {focusedPin.label}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFocusedPinId(null)}
                    className="shrink-0 cursor-pointer rounded-full p-1.5 text-[#5d6e66] hover:bg-[#e4ece7]"
                    aria-label="Tutup detail lokasi"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {focusedPin.priceSub && (
                  <p className="num-tabular mt-0.5 text-xs font-semibold text-[#9a4f1c]">{focusedPin.priceSub}</p>
                )}

                <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#3c4e46]">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2b6e52]" />
                  <span>{focusedPin.extraLine}</span>
                </p>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {focusedPin.badges.map((b) => (
                    <span
                      key={b}
                      className="rounded-full bg-[#f3f1e9] px-2.5 py-0.5 text-[11px] font-medium text-[#3c4e46]"
                    >
                      {b}
                    </span>
                  ))}
                </div>

                {estFromAnchor && (
                  <p className="num-tabular mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f9f1de] px-3 py-1 text-[11px] font-bold text-[#5a410b]">
                    <Route className="h-3.5 w-3.5 shrink-0" />
                    {measureMode && pointA ? `Dari ${pointA.shortLabel}: ` : `Dari ${anchorShortLabel}: `}
                    ±{formatKm(estFromAnchor.distanceKm)} · ±{formatTravelMin(estFromAnchor.carMinutes)} mobil
                  </p>
                )}
              </div>
            </div>

            {/* Action Footer: Explicit Check / Select button + Edit / Maps / Delete */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#dde3dc] pt-3">
              {!isStation && (
                <button
                  type="button"
                  onClick={() => {
                    if (isDest) onToggleDestination(focusedPin.id);
                    else if (isHotel) onToggleHotel(focusedPin.id);
                    else if (isDine) onToggleDining(focusedPin.id);
                  }}
                  className={`bubble-pill inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-colors sm:flex-none ${
                    isHotel
                      ? isAssignedActiveNight
                        ? 'border border-[#9fb592] bg-[#e7f1ec] text-[#2b4732] hover:bg-[#dce9d5]'
                        : 'bg-[#2b6e52] text-white shadow-[0_3px_0_#1d4b37] hover:bg-[#1f533d]'
                      : assignedDay?.day === activeDay
                        ? 'border border-[#9fb592] bg-[#e7f1ec] text-[#2b4732] hover:bg-[#dce9d5]'
                        : 'bg-[#2b6e52] text-white shadow-[0_3px_0_#1d4b37] hover:bg-[#1f533d]'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.8]" />
                  {isHotel
                    ? isAssignedActiveNight
                      ? `Batal dari Malam ${activeNight}`
                      : `Pilih untuk Malam ${activeNight}`
                    : assignedDay?.day === activeDay
                      ? `Terpilih di Hari ${activeDay} · Batal`
                      : assignedDay
                        ? `Pindah ke Hari ${activeDay}`
                        : `Pilih ke Hari ${activeDay}`}
                </button>
              )}

              {isHotel && nightsCount > 1 && (
                <button
                  type="button"
                  onClick={() => onApplyHotelAllNights(focusedPin.id)}
                  className="bubble-pill cursor-pointer rounded-full border border-[#cbb06c] bg-[#f9f1de] px-3 py-2 text-xs font-bold text-[#5a410b] hover:bg-[#f2e6cf]"
                >
                  Semua {nightsCount} mlm
                </button>
              )}

              {onEditItem && !isStation && (
                <button
                  type="button"
                  onClick={() => onEditItem(focusedPin)}
                  className="bubble-pill inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#ccd3cb] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#3c4e46] hover:bg-[#e4ece7]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit Harga
                </button>
              )}

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bubble-pill inline-flex items-center gap-1 rounded-full border border-[#ccd3cb] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Maps
              </a>

              {isCustom && onDeleteCustomPlace && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomPlace(focusedPin.id);
                    setFocusedPinId(null);
                  }}
                  className="bubble-pill ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#e7c2c2] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Combined Selected Tray */}
      <div className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-bold text-[#172620]">
            <Layers className="h-4 w-4 text-[#c46b2f]" />
            Semua Pilihan dari Peta ({chosenSummary.length})
          </p>
          <span className="text-xs text-[#5d6e66]">
            Klik tanda × untuk batalkan · ikon pensil untuk ubah harga
          </span>
        </div>

        {chosenSummary.length === 0 ? (
          <p className="mt-2 text-xs italic text-[#5d6e66]">
            Belum ada yang dipilih. Arahkan kursor ke ikon di peta untuk melihat HTM/harga &amp; fasilitas, lalu klik untuk memilih.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {chosenSummary.map(({ item, badge, itemId, assignedDay }) => (
              <div
                key={`${item.layer}:${item.id}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#b8c3b9] bg-[#f3f1e9] px-2.5 py-1.5 text-xs"
              >
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                  style={{
                    backgroundColor:
                      item.layer === 'hotels'
                        ? '#926b17'
                        : item.layer === 'dining'
                          ? '#c46b2f'
                          : '#2b6e52',
                  }}
                >
                  {badge}
                </span>
                <span className="font-semibold text-[#172620]">{item.shortLabel}</span>
                <span className="num-tabular text-[#9a4f1c]">{item.priceLabel}</span>
                {itemId && assignedDay !== undefined && (
                  <select
                    value={assignedDay}
                    onChange={(e) => onMoveStopDay(itemId, Number(e.target.value))}
                    className="cursor-pointer rounded border border-[#b8c3b9] bg-white px-1 py-0.5 text-[10px] font-bold text-[#172620]"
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
                    className="cursor-pointer rounded p-0.5 text-[#1f4739] hover:bg-[#e5d6c0]"
                    title="Ubah harga"
                    aria-label={`Ubah harga ${item.label}`}
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                )}
                {onDeleteCustomPlace && item.id.startsWith('custom-place-') && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPlace(item.id)}
                    className="cursor-pointer rounded p-0.5 text-[#9e2a2b] hover:bg-[#fcecec]"
                    title="Hapus tempat kustom dari peta"
                    aria-label={`Hapus permanen ${item.label}`}
                  >
                    <Trash2 className="h-3 w-3" />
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
            if (lodgingTypeFilter !== 'all' && getLodgingType(h) !== lodgingTypeFilter) return false;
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
          <section className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4">
            <div className="flex flex-col gap-3 border-b border-[#dde3dc] pb-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Katalog lengkap">
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'destinations'}
                  onClick={() => setCatalogTab('destinations')}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                    catalogTab === 'destinations' ? 'bg-[#2b6e52] text-white' : 'bg-[#f3f1e9] text-[#3c4e46] hover:bg-[#dde3dc]'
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
                    catalogTab === 'hotels' ? 'bg-[#926b17] text-white' : 'bg-[#f9f1de] text-[#5a410b] hover:bg-[#f2e6cf]'
                  }`}
                >
                  Penginapan ({hotels.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={catalogTab === 'dining'}
                  onClick={() => setCatalogTab('dining')}
                  className={`cursor-pointer rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                    catalogTab === 'dining' ? 'bg-[#c46b2f] text-white' : 'bg-[#faeee3] text-[#9a4f1c] hover:bg-[#efd7bf]'
                  }`}
                >
                  Tempat Makan ({diningSpots.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="relative w-full sm:w-auto">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5d6e66]" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={
                      catalogTab === 'hotels'
                        ? 'Cari hotel, glamping, bobocabin, villa...'
                        : catalogTab === 'dining'
                          ? 'Cari kuliner...'
                          : 'Cari wisata...'
                    }
                    className="w-full rounded border border-[#ccd3cb] bg-[#fefdf9] py-2 pl-8 pr-2.5 text-xs text-[#172620] sm:w-44 sm:py-1.5"
                  />
                </label>
                <select
                  value={catalogZone}
                  onChange={(e) => setCatalogZone(e.target.value)}
                  className="cursor-pointer rounded border border-[#ccd3cb] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172620]"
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
                    className="cursor-pointer rounded border border-[#ccd3cb] bg-white px-2.5 py-1.5 text-xs font-medium text-[#172620]"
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
                  <>
                    <select
                      value={lodgingTypeFilter}
                      onChange={(e) => setLodgingTypeFilter(e.target.value)}
                      className="cursor-pointer rounded border border-[#cbb06c] bg-[#f9f1de] px-2.5 py-1.5 text-xs font-bold text-[#5a410b]"
                      aria-label="Filter tipe penginapan"
                    >
                      <option value="all">Semua Tipe</option>
                      <option value="hotel">Hotel</option>
                      <option value="glamping">Glamping &amp; Cabin</option>
                      <option value="resort">Resort &amp; Lodge</option>
                      <option value="villa">Villa &amp; Cottage</option>
                      <option value="homestay">Homestay / Guesthouse</option>
                    </select>
                    <select
                      value={hotelStarFilter}
                      onChange={(e) => setHotelStarFilter(e.target.value)}
                      className="cursor-pointer rounded border border-[#cbb06c] bg-[#f9f1de] px-2.5 py-1.5 text-xs font-bold text-[#5a410b]"
                      aria-label="Filter bintang penginapan"
                    >
                      <option value="all">Semua Bintang</option>
                      <option value="3">Bintang 3</option>
                      <option value="4">Bintang 4</option>
                      <option value="5">Bintang 5</option>
                    </select>
                  </>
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
                          meta ? 'border-[#2b6e52] bg-[#e3efe9]/45' : 'border-[#d8dfd8] bg-[#f6f4ec]'
                        }`}
                      >
                        <img
                          src={d.imageUrl}
                          alt={d.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#e3e8e2] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#172620]" title={d.name}>
                            {d.name}
                          </p>
                          <p className="text-[10px] text-[#5d6e66]">
                            {ZONE_LABELS[d.zone] || d.zone} · {d.category}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#9a4f1c]">
                            {d.pricingUnit === 'free'
                              ? 'Gratis Masuk'
                              : d.pricingUnit === 'per_jeep_4'
                                ? `${formatRp(htm)}/jeep`
                                : `${formatRp(htm)}/org`}
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#5a6b63]">{d.openHours}</span>
                            <button
                              type="button"
                              onClick={() => onToggleDestination(d.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                meta && meta.day === activeDay
                                  ? 'bg-[#2b6e52] text-white'
                                  : meta
                                    ? 'bg-[#c46b2f] text-white'
                                    : 'border border-[#2b6e52] bg-white text-[#2b6e52] hover:bg-[#e3efe9]'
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
                  <div className="py-6 text-center text-xs text-[#5d6e66]">
                    <p>
                      {destinations.length === 0
                        ? `Belum ada destinasi di ${cityName}. Cari nama tempat langsung lewat tombol di bawah!`
                        : `Tidak ada destinasi yang cocok dengan pencarian "${catalogSearch}".`}
                    </p>
                    {destinations.length === 0 && onOpenAddPlace && (
                      <button
                        type="button"
                        onClick={onOpenAddPlace}
                        className="bubble-pill mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#1f4739] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#16342a]"
                      >
                        + Cari &amp; Tambah Tempat
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {catalogTab === 'hotels' && (
              <>
                <p className="mt-2.5 text-[11px] text-[#5a6b63]">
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
                            ? 'border-[#926b17] bg-[#f9f1de]'
                            : assignedNights.length > 0
                              ? 'border-[#cbb06c] bg-[#f9f1de]/55'
                              : 'border-[#d8dfd8] bg-[#f6f4ec]'
                        }`}
                      >
                        <img
                          src={h.imageUrl}
                          alt={h.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#e3e8e2] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#172620]" title={h.name}>
                            {h.name}
                          </p>
                          <p className="truncate text-[10px] text-[#5d6e66]">
                            <span className="font-bold text-[#9a4f1c]">{LODGING_TYPE_LABELS[getLodgingType(h)]}</span> · {'★'.repeat(h.stars)} · {ZONE_LABELS[h.zone] || h.zone}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#5a410b]">
                            {formatRp(h.pricePerNight)} / mlm
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#5a6b63]" title={h.distanceNote}>
                              {assignedNights.length > 0 ? `Dipakai: ${formatNightBadge(assignedNights)}` : h.area}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleHotel(h.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                isActiveNightHere
                                  ? 'bg-[#926b17] text-white'
                                  : 'border border-[#926b17] bg-white text-[#5a410b] hover:bg-[#f9f1de]'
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
                  <div className="py-6 text-center text-xs text-[#5d6e66]">
                    <p>
                      {hotels.length === 0
                        ? `Belum ada hotel di ${cityName}. Tambahkan hotel/villa pilihan lewat tombol + Tempat.`
                        : 'Tidak ada hotel yang cocok dengan filter tersebut.'}
                    </p>
                    {hotels.length === 0 && onOpenAddPlace && (
                      <button
                        type="button"
                        onClick={onOpenAddPlace}
                        className="bubble-pill mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#926b17] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#775610]"
                      >
                        + Tambah Hotel Pertama
                      </button>
                    )}
                  </div>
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
                          meta ? 'border-[#c46b2f] bg-[#faeee3]/65' : 'border-[#d8dfd8] bg-[#f6f4ec]'
                        }`}
                      >
                        <img
                          src={d.imageUrl}
                          alt={d.name}
                          className="h-16 w-20 shrink-0 rounded bg-[#e3e8e2] object-cover"
                          loading="lazy"
                        />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-xs font-bold text-[#172620]" title={d.name}>
                            {d.name}
                          </p>
                          <p className="text-[10px] text-[#5d6e66]">
                            {ZONE_LABELS[d.zone] || d.zone} · {d.cuisine}
                          </p>
                          <p className="num-tabular mt-0.5 text-[11px] font-extrabold text-[#9a4f1c]">
                            ±{formatRp(d.avgPricePerPerson)} / org
                          </p>
                          <div className="mt-auto flex items-center justify-between gap-1 pt-1">
                            <span className="truncate text-[10px] text-[#5a6b63]">{d.openHours}</span>
                            <button
                              type="button"
                              onClick={() => onToggleDining(d.id)}
                              className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors ${
                                meta && meta.day === activeDay
                                  ? 'bg-[#c46b2f] text-white'
                                  : meta
                                    ? 'bg-[#1f4739] text-white'
                                    : 'border border-[#c46b2f] bg-white text-[#9a4f1c] hover:bg-[#faeee3]'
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
                  <div className="py-6 text-center text-xs text-[#5d6e66]">
                    <p>
                      {diningSpots.length === 0
                        ? `Belum ada tempat makan di ${cityName}. Tambahkan kuliner pilihan lewat tombol + Tempat.`
                        : `Tidak ada tempat makan yang cocok dengan pencarian "${catalogSearch}".`}
                    </p>
                    {diningSpots.length === 0 && onOpenAddPlace && (
                      <button
                        type="button"
                        onClick={onOpenAddPlace}
                        className="bubble-pill mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#c46b2f] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#9a4f1c]"
                      >
                        + Tambah Tempat Makan Pertama
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        );
      })()}
    </div>
  );
}
