import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BedDouble,
  Car,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  Printer,
  Route,
  TrainFront,
  Utensils,
} from 'lucide-react';
import type { Destination, DiningSpot, Hotel, TripDetail } from '../lib/types';
import { buildDoorToDoorSchedule, getEntryCheckinKey } from '../lib/routeScheduler';
import { getBasePinCoords, resolveNonOverlappingPositions } from '../lib/mapCoordinates';
import {
  computeGeoBounds,
  estimateRouteBetween,
  formatKm,
  formatTravelMin,
  getGeoPoint,
  projectAnchorOnEdge,
  resolveAnchorGeo,
  type RouteEstimate,
} from '../lib/jogjaGeo';
import { formatDuration, formatRp, ZONE_LABELS, type TripOriginAnchor } from '../lib/format';
import { getDestinationArtKind, getDiningArtKind, getLodgingArtKind, MapLandmarkArt, type MapLandmarkArtKind } from './IllustratedMapIcons';
import { RealStreetMap, type StreetMapPin, type StreetMapSegment } from './RealStreetMap';

interface StepFinalMapProps {
  tripDetail: TripDetail;
  cityName: string;
  stationLabel: string;
  originAnchor?: TripOriginAnchor;
  destinations: Destination[];
  hotels: Hotel[];
  diningSpots: DiningSpot[];
  onToggleCheckin: (stopKey: string, checked: boolean) => Promise<void>;
  onJumpStep: (step: number) => void;
}

interface FinalMapPin {
  id: string;
  geoId: string;
  kind: 'station' | 'destination' | 'hotel' | 'dining';
  label: string;
  shortLabel: string;
  zone: string;
  x: number;
  y: number;
  pinned?: boolean;
  artKind: MapLandmarkArtKind;
  orderNumber?: number;
  dayNumber?: number;
  nightBadge?: string;
  timeRange?: string;
  subtitle: string;
  priceText?: string;
  imageUrl?: string;
  checkinKeys: string[]; // All linked schedule checkin keys (for station/hotel we sync nicely)
  dayNumbers: number[]; // All days this pin belongs to
}

const DAY_ROUTE_COLORS = ['#2b6e52', '#c46b2f', '#4e6d82', '#926b17', '#6b4775', '#7a3f32'];

export function StepFinalMap({
  tripDetail,
  cityName,
  stationLabel,
  originAnchor,
  destinations,
  hotels,
  diningSpots,
  onToggleCheckin,
  onJumpStep,
}: StepFinalMapProps) {
  const [selectedDay, setSelectedDay] = useState<'all' | number>('all');
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const [pickAId, setPickAId] = useState<string>('');
  const [pickBId, setPickBId] = useState<string>('');
  const [mapStyle, setMapStyle] = useState<'street' | 'illustrated'>('street');

  const isJogja = cityName.toLowerCase().includes('yogya');
  const checkedSet = useMemo(() => new Set(tripDetail.checkedStopKeys || []), [tripDetail.checkedStopKeys]);

  const schedule = useMemo(
    () =>
      buildDoorToDoorSchedule({
        tripDetail,
        destinations,
        diningSpots,
        homeToStationMin: 60,
        stationBufferMin: 45,
        dailyStartTime: '08:00',
      }),
    [tripDetail, destinations, diningSpots],
  );

  const destMap = useMemo(() => new Map(destinations.map((d) => [d.id, d])), [destinations]);
  const dineMap = useMemo(() => new Map(diningSpots.map((d) => [d.id, d])), [diningSpots]);
  const hotelMap = useMemo(() => new Map(hotels.map((h) => [h.id, h])), [hotels]);

  // Group selected hotel nights by hotel ID
  const hotelNightGroups = useMemo(() => {
    const map = new Map<string, number[]>();
    tripDetail.hotelNights.forEach((hn) => {
      const arr = map.get(hn.hotelId) ?? [];
      arr.push(hn.nightNumber);
      map.set(hn.hotelId, arr.sort((a, b) => a - b));
    });
    return map;
  }, [tripDetail.hotelNights]);

  const formatNightBadge = (nights: number[]) => {
    if (!nights.length) return '';
    const isContig = nights.every((n, i) => i === 0 || n === nights[i - 1] + 1);
    if (nights.length === 1) return `Malam ${nights[0]}`;
    if (isContig) return `Malam ${nights[0]}–${nights[nights.length - 1]}`;
    return `Malam ${nights.join(', ')}`;
  };

  // Build pins exclusively from selected items
  const { pins, allPins, routeSegments, visibleDayNumbers, checkedStopsCount, totalStopsCount, routeOpts } = useMemo(() => {
    const rawPins: FinalMapPin[] = [];
    const pinIdByItineraryId = new Map<string, string>();
    const pinIdByHotelId = new Map<string, string>();

    // Compute real GPS bounding box for non-Jogja trips (e.g. Bogor / Puncak / Custom City)
    const selectedGeoPoints: { lat: number; lng: number }[] = [];
    if (!isJogja) {
      hotelNightGroups.forEach((_nights, hotelId) => {
        const h = hotelMap.get(hotelId);
        const geo = h ? getGeoPoint(h.id, h.zone, false) : null;
        if (geo) selectedGeoPoints.push(geo);
      });
      schedule.days.forEach((day) => {
        day.entries.forEach((entry) => {
          if (!entry.itineraryItemId) return;
          const itin = tripDetail.itinerary.find((i) => i.id === entry.itineraryItemId);
          if (!itin || (itin.itemType !== 'destination' && itin.itemType !== 'dining')) return;
          const geo = getGeoPoint(itin.refId || itin.id, itin.zone, false);
          if (geo) selectedGeoPoints.push(geo);
        });
      });
    }
    const geoBounds = !isJogja ? computeGeoBounds(selectedGeoPoints) : null;
    const anchorLabel = originAnchor?.label || stationLabel;
    const anchorIsTrain = originAnchor ? originAnchor.isTrain : true;
    const anchorGeo = !isJogja ? resolveAnchorGeo(cityName, anchorLabel, anchorIsTrain) : null;
    const routeOptsLocal = {
      allowJogjaFallback: isJogja,
      anchorOverride: isJogja ? getGeoPoint('anchor-station', 'pusat') : anchorGeo,
    };

    // 1. Titik Awal (Stasiun / Kedatangan / Rumah pada arah kompas sebenarnya)
    const [sx, sy] =
      !isJogja && geoBounds && anchorGeo
        ? projectAnchorOnEdge(anchorGeo, geoBounds)
        : getBasePinCoords({
            isJogja,
            kind: 'station',
            id: 'station-anchor',
            zone: 'pusat',
          });
    const outTrain = tripDetail.selectedOutboundTrain;
    const stationKeys = schedule.days[0]?.entries
      .filter((e) => e.id === 'home-depart' || e.id === 'origin-station' || e.id === 'day1-start')
      .map((e) => getEntryCheckinKey(e)) || [];
    const anchorShortLabel =
      originAnchor?.shortLabel || (isJogja ? 'Titik Awal · Stasiun Tugu' : `Titik Awal · ${stationLabel}`);
    const anchorArt = originAnchor?.artKind || 'station';

    rawPins.push({
      id: 'anchor-station',
      geoId: 'anchor-station',
      kind: 'station',
      label: anchorLabel,
      shortLabel: anchorShortLabel.startsWith('Titik Awal') || anchorShortLabel.startsWith('Berangkat:')
        ? anchorShortLabel
        : `Titik Awal · ${anchorShortLabel}`,
      zone: 'pusat',
      x: sx,
      y: sy,
      pinned: true,
      artKind: anchorArt,
      timeRange:
        anchorIsTrain && tripDetail.trip.useTrain && outTrain
          ? `Tiba ${outTrain.arriveTime} WIB`
          : `Berangkat ${schedule.homeDepartureLabel}`,
      subtitle:
        anchorIsTrain && tripDetail.trip.useTrain && outTrain
          ? `${outTrain.trainName} (${outTrain.originCode} → ${outTrain.destCode}) · Berangkat rumah ${schedule.homeDepartureLabel}`
          : originAnchor?.subtitle ||
            `Titik awal perjalanan dari ${(tripDetail.trip.gocarOriginLabel || tripDetail.trip.originCity).split('||')[0].trim()}`,
      checkinKeys: stationKeys.length ? stationKeys : ['stop:origin-station'],
      dayNumbers: [1, tripDetail.trip.daysCount],
    });

    // 2. Selected Hotels (per unique hotel, tagged with assigned nights)
    hotelNightGroups.forEach((nights, hotelId) => {
      const h = hotelMap.get(hotelId);
      if (!h) return;
      const [hx, hy] = getBasePinCoords({
        isJogja,
        kind: 'hotel',
        id: h.id,
        zone: h.zone,
        geoBounds,
      });
      const hotelCheckinEntries = schedule.days.flatMap((d) =>
        d.entries.filter((e) => e.kind === 'hotel' && e.title.includes(h.name)),
      );
      const checkinKeys = hotelCheckinEntries.length
        ? hotelCheckinEntries.map((e) => getEntryCheckinKey(e))
        : [`stop:hotel-${h.id}`];
      const pinDays = Array.from(
        new Set(
          nights.flatMap((n) => [n, Math.min(tripDetail.trip.daysCount, n + 1)]),
        ),
      );
      const pinId = `hotel:${h.id}`;
      pinIdByHotelId.set(h.id, pinId);
      rawPins.push({
        id: pinId,
        geoId: h.id,
        kind: 'hotel',
        label: h.name,
        shortLabel: h.name.replace(/^Hotel\s+/i, ''),
        zone: h.zone,
        x: hx,
        y: hy,
        artKind: getLodgingArtKind(h),
        nightBadge: formatNightBadge(nights),
        subtitle: `${h.area} · ${formatNightBadge(nights)} · ${tripDetail.trip.hotelRooms} kamar`,
        priceText: `${formatRp(h.pricePerNight)} / mlm`,
        imageUrl: h.imageUrl,
        checkinKeys,
        dayNumbers: pinDays,
      });
    });

    // 3. Selected Destinations & Dining (ordered chronologically per schedule)
    let visitSeq = 1;
    const daySet = new Set<number>();
    schedule.days.forEach((day) => {
      day.entries.forEach((entry) => {
        if (!entry.itineraryItemId) return;
        const itin = tripDetail.itinerary.find((i) => i.id === entry.itineraryItemId);
        if (!itin) return;
        const isDest = itin.itemType === 'destination';
        const isDine = itin.itemType === 'dining';
        if (!isDest && !isDine) return;
        daySet.add(day.dayNumber);

        const dest = isDest && itin.refId ? destMap.get(itin.refId) : undefined;
        const dine = isDine && itin.refId ? dineMap.get(itin.refId) : undefined;
        const [px, py] = getBasePinCoords({
          isJogja,
          kind: isDest ? 'destination' : 'dining',
          id: itin.refId || itin.id,
          zone: itin.zone,
          fallbackX: dest?.mapX,
          fallbackY: dest?.mapY,
          geoBounds,
        });
        const pinId = `${isDest ? 'dest' : 'dine'}:${itin.id}`;
        pinIdByItineraryId.set(itin.id, pinId);

        const htm = dest
          ? tripDetail.trip.isWeekendPricing
            ? dest.htmWeekend
            : dest.htmWeekday
          : undefined;
        const priceText = dest
          ? dest.pricingUnit === 'free'
            ? 'Gratis Masuk'
            : dest.pricingUnit === 'per_jeep_4'
              ? `${formatRp(htm || 0)} / jeep`
              : `${formatRp(htm || 0)} / org`
          : dine
            ? `±${formatRp(dine.avgPricePerPerson)} / org`
            : undefined;

        rawPins.push({
          id: pinId,
          geoId: itin.refId || itin.id,
          kind: isDest ? 'destination' : 'dining',
          label: itin.title,
          shortLabel: itin.title
            .replace(' (Pulang Syawal)', '')
            .replace(' & Titik Nol', '')
            .replace(' (Kota Tua & Perak)', '')
            .replace(' (Kuliner Seafood)', '')
            .replace(' (Cave Tubing)', '')
            .replace(' (Kampoeng Cyber)', '')
            .replace(' (Gereja Ayam)', '')
            .replace(' (Pal Putih)', ''),
          zone: itin.zone,
          x: px,
          y: py,
          artKind: isDest
            ? getDestinationArtKind(dest?.id || itin.id, dest?.category || 'Wisata')
            : getDiningArtKind(dine?.id || itin.id),
          orderNumber: visitSeq++,
          dayNumber: day.dayNumber,
          timeRange: `${entry.startClock} – ${entry.endClock} WIB`,
          subtitle: dest?.shortDesc || dine?.familyTips || entry.subtitle,
          priceText,
          imageUrl: dest?.imageUrl || dine?.imageUrl,
          checkinKeys: [getEntryCheckinKey(entry)],
          dayNumbers: [day.dayNumber],
        });
      });
    });

    // Keep genuinely neighboring places (e.g., Bobocabin & Kebun Teh Gunung Mas) visibly clustered while preventing overlap
    const placed = geoBounds
      ? resolveNonOverlappingPositions(rawPins, 8.2, 10.5)
      : resolveNonOverlappingPositions(rawPins);
    const placedMap = new Map(placed.map((p) => [p.id, p]));

    // Build chronological route line segments per day
    const segments: {
      id: string;
      dayNumber: number;
      from: FinalMapPin;
      to: FinalMapPin;
      color: string;
      done: boolean;
      estimate: RouteEstimate | null;
    }[] = [];

    schedule.days.forEach((day) => {
      if (selectedDay !== 'all' && day.dayNumber !== selectedDay) return;
      const color = DAY_ROUTE_COLORS[(day.dayNumber - 1) % DAY_ROUTE_COLORS.length];
      let prevPin: FinalMapPin | null = null;

      if (day.dayNumber === 1) {
        prevPin = placedMap.get('anchor-station') || null;
      } else {
        const morningHotelEntry = tripDetail.hotelNights.find((hn) => hn.nightNumber === day.dayNumber - 1);
        if (morningHotelEntry) {
          prevPin = placedMap.get(pinIdByHotelId.get(morningHotelEntry.hotelId) || '') || null;
        }
      }

      day.entries.forEach((entry) => {
        let curPin: FinalMapPin | null = null;
        if (entry.itineraryItemId) {
          curPin = placedMap.get(pinIdByItineraryId.get(entry.itineraryItemId) || '') || null;
        } else if (entry.kind === 'hotel') {
          if (entry.refHotelId) {
            curPin = placedMap.get(pinIdByHotelId.get(entry.refHotelId) || '') || null;
          }
          if (!curPin) {
            const matchedHotel = Array.from(hotelNightGroups.keys()).find((hid) => {
              const h = hotelMap.get(hid);
              return h && entry.title.includes(h.name);
            });
            if (matchedHotel) {
              curPin = placedMap.get(pinIdByHotelId.get(matchedHotel) || '') || null;
            }
          }
        } else if (entry.id === 'return-to-station') {
          curPin = placedMap.get('anchor-station') || null;
        }

        if (curPin && prevPin && curPin.id !== prevPin.id) {
          const done = checkedSet.has(getEntryCheckinKey(entry));
          const estimate = estimateRouteBetween(
            prevPin.geoId,
            prevPin.zone,
            curPin.geoId,
            curPin.zone,
            routeOptsLocal,
          );
          segments.push({
            id: `seg-${day.dayNumber}-${prevPin.id}-${curPin.id}-${entry.id}`,
            dayNumber: day.dayNumber,
            from: prevPin,
            to: curPin,
            color,
            done,
            estimate,
          });
        }
        if (curPin) prevPin = curPin;
      });
    });

    const filteredPins =
      selectedDay === 'all'
        ? placed
        : placed.filter((p) => p.dayNumbers.includes(selectedDay) || p.kind === 'station');

    const allSchedEntries = schedule.days.flatMap((d) => d.entries);
    const checkedCount = allSchedEntries.filter((e) => checkedSet.has(getEntryCheckinKey(e))).length;

    return {
      pins: filteredPins,
      allPins: placed,
      routeSegments: segments,
      visibleDayNumbers: Array.from(daySet).sort((a, b) => a - b),
      checkedStopsCount: checkedCount,
      totalStopsCount: allSchedEntries.length,
      routeOpts: routeOptsLocal,
    };
  }, [
    isJogja,
    stationLabel,
    originAnchor,
    tripDetail,
    schedule.days,
    schedule.homeDepartureLabel,
    hotelNightGroups,
    hotelMap,
    destMap,
    dineMap,
    selectedDay,
    checkedSet,
  ]);

  const activePin = activePinId ? pins.find((p) => p.id === activePinId) || null : null;

  // Interactive A -> B selector (defaults to first two stops so estimate shows immediately!)
  const resolvedA = allPins.find((p) => p.id === pickAId) || allPins[0] || null;
  const resolvedB =
    allPins.find((p) => p.id === pickBId && p.id !== resolvedA?.id) ||
    allPins.find((p) => p.id !== resolvedA?.id) ||
    null;
  const customPairEstimate =
    resolvedA && resolvedB
      ? estimateRouteBetween(resolvedA.geoId, resolvedA.zone, resolvedB.geoId, resolvedB.zone, routeOpts)
      : null;

  const totalLegKm = routeSegments.reduce((acc, s) => acc + (s.estimate?.distanceKm || 0), 0);
  const totalLegMin = routeSegments.reduce((acc, s) => acc + (s.estimate?.carMinutes || 0), 0);

  const isPinChecked = (pin: FinalMapPin) =>
    pin.checkinKeys.length > 0 && pin.checkinKeys.every((k) => checkedSet.has(k));

  // Build real-world GPS pins & road-following segments for the Google-Maps-style street view
  const streetPins = useMemo<StreetMapPin[]>(() => {
    const out: StreetMapPin[] = [];
    pins.forEach((pin) => {
      const geo =
        pin.geoId === 'anchor-station' && 'anchorOverride' in routeOpts
          ? routeOpts.anchorOverride
          : getGeoPoint(pin.geoId, pin.zone, isJogja);
      if (!geo) return;
      const checked = isPinChecked(pin);
      const badgeColor =
        pin.kind === 'station'
          ? '#172620'
          : pin.kind === 'hotel'
            ? '#926b17'
            : pin.kind === 'dining'
              ? '#c46b2f'
              : pin.dayNumber
                ? DAY_ROUTE_COLORS[(pin.dayNumber - 1) % DAY_ROUTE_COLORS.length]
                : '#1f4739';
      out.push({
        id: pin.id,
        kind: pin.kind,
        label: pin.kind === 'hotel' && pin.nightBadge ? `${pin.shortLabel} (${pin.nightBadge.replace('Malam ', 'M')})` : pin.shortLabel,
        lat: geo.lat,
        lng: geo.lng,
        checked,
        active: activePinId === pin.id,
        badgeText: pin.orderNumber !== undefined && !checked ? String(pin.orderNumber) : undefined,
        badgeColor,
        artKind: pin.artKind,
      });
    });
    return out;
  }, [pins, routeOpts, isJogja, activePinId, checkedSet]);

  const streetSegments = useMemo<StreetMapSegment[]>(() => {
    const out: StreetMapSegment[] = [];
    routeSegments.forEach((seg) => {
      const fromGeo =
        seg.from.geoId === 'anchor-station' && 'anchorOverride' in routeOpts
          ? routeOpts.anchorOverride
          : getGeoPoint(seg.from.geoId, seg.from.zone, isJogja);
      const toGeo =
        seg.to.geoId === 'anchor-station' && 'anchorOverride' in routeOpts
          ? routeOpts.anchorOverride
          : getGeoPoint(seg.to.geoId, seg.to.zone, isJogja);
      if (!fromGeo || !toGeo) return;
      out.push({
        id: seg.id,
        from: fromGeo,
        to: toGeo,
        color: seg.done ? '#2b6e52' : seg.color,
        dashed: !seg.done,
        weight: seg.done ? 5 : 4,
      });
    });
    return out;
  }, [routeSegments, routeOpts, isJogja]);

  const handleTogglePinCheckin = async (pin: FinalMapPin) => {
    const nextChecked = !isPinChecked(pin);
    for (const k of pin.checkinKeys) {
      await onToggleCheckin(k, nextChecked);
    }
  };

  const hasSelections =
    tripDetail.hotelNights.length > 0 ||
    tripDetail.itinerary.some((i) => i.itemType === 'destination' || i.itemType === 'dining');

  const destCount = tripDetail.itinerary.filter((i) => i.itemType === 'destination').length;
  const dineCount = tripDetail.itinerary.filter((i) => i.itemType === 'dining').length;
  const hotelCount = hotelNightGroups.size;
  const progressPct = totalStopsCount > 0 ? Math.round((checkedStopsCount / totalStopsCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#172620] sm:text-xl">
            Peta Akhir — Rute Terpilih Anda
          </h2>
          <p className="text-xs text-[#5a6b63]">
            Hanya menampilkan titik awal, wisata, hotel &amp; tempat makan yang sudah dipilih · klik ikon untuk cek detail &amp; tanda sudah sampai
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#ccd3cb] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7] print:hidden"
        >
          <Printer className="h-3.5 w-3.5" /> Cetak Peta
        </button>
      </div>

      {/* Empty State if nothing chosen yet */}
      {!hasSelections ? (
        <div className="rounded-lg border border-dashed border-[#9fb0a5] bg-[#fffdf8] p-8 text-center">
          <MapPin className="mx-auto h-8 w-8 text-[#c46b2f]" />
          <p className="mt-2 text-sm font-extrabold text-[#172620]">Belum ada lokasi yang dipilih</p>
          <p className="mt-1 text-xs text-[#5a6b63]">
            Pilih destinasi wisata, hotel, dan tempat makan di Peta Pilihan terlebih dahulu agar peta akhir dan garis rutenya terbentuk otomatis.
          </p>
          <button
            type="button"
            onClick={() => onJumpStep(3)}
            className="mt-4 cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#1f4739] px-4 py-2 text-xs font-bold text-white hover:bg-[#16342a]"
          >
            Buka Peta Pilihan <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <>
          {/* Single Compact Toolbar above the Final Map */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ccd3cb] bg-[#fffdf8] px-3 py-2 print:hidden">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter hari peta akhir">
              <button
                type="button"
                role="tab"
                aria-selected={selectedDay === 'all'}
                onClick={() => {
                  setSelectedDay('all');
                  setActivePinId(null);
                }}
                className={`cursor-pointer rounded px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  selectedDay === 'all' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:bg-[#f3f1e9]'
                }`}
              >
                Semua Hari
              </button>
              {Array.from({ length: tripDetail.trip.daysCount }, (_, i) => i + 1).map((dayNum) => {
                const active = selectedDay === dayNum;
                const color = DAY_ROUTE_COLORS[(dayNum - 1) % DAY_ROUTE_COLORS.length];
                return (
                  <button
                    key={dayNum}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setSelectedDay(dayNum);
                      setActivePinId(null);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      active ? 'text-white' : 'text-[#3c4e46] hover:bg-[#f3f1e9]'
                    }`}
                    style={active ? { backgroundColor: color } : undefined}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#fffdf8' : color }}
                    />
                    Hari {dayNum}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="hidden items-center gap-2.5 text-[#3c4e46] md:flex">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <TrainFront className="h-3.5 w-3.5 text-[#172620]" /> Awal
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <MapPin className="h-3.5 w-3.5 text-[#2b6e52]" /> {destCount} wisata
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <BedDouble className="h-3.5 w-3.5 text-[#926b17]" /> {hotelCount} hotel
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Utensils className="h-3.5 w-3.5 text-[#c46b2f]" /> {dineCount} makan
                </span>
              </div>

              <div className="inline-flex rounded-full border border-[#ccd3cb] bg-[#f3f1e9] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setMapStyle('street')}
                  className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                    mapStyle === 'street' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:text-[#172620]'
                  }`}
                >
                  Peta Jalan
                </button>
                <button
                  type="button"
                  onClick={() => setMapStyle('illustrated')}
                  className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                    mapStyle === 'illustrated' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:text-[#172620]'
                  }`}
                >
                  Ilustrasi
                </button>
              </div>

              <span className="num-tabular inline-flex items-center gap-1.5 rounded bg-[#e7f1ec] px-2.5 py-1 font-bold text-[#2b4732] ring-1 ring-[#c3d3b8]">
                <Check className="h-3.5 w-3.5" /> {checkedStopsCount}/{totalStopsCount} ({progressPct}%)
              </span>
            </div>
          </div>

          {/* Real Google-Maps-Style Road Map (no noisy POIs) OR Illustrated Parchment Map */}
          <div className="relative overflow-hidden rounded-lg border-2 border-[#adbab0] bg-[#f5f2e8] shadow-[0_8px_24px_rgba(31,71,57,0.08)]">
            {mapStyle === 'street' ? (
              <div className="p-2 sm:p-2.5">
                <RealStreetMap
                  pins={streetPins}
                  segments={streetSegments}
                  fitKey={`${tripDetail.trip.id}-${selectedDay}-${streetPins.map((p) => p.id).join(',')}`}
                  heightClass="h-[460px] sm:h-[540px]"
                  fallbackCenter={isJogja ? [-7.7956, 110.3695] : [-6.65, 106.92]}
                  fallbackZoom={12}
                  alwaysShowLabels
                  onPinClick={(id) => setActivePinId((prev) => (prev === id ? null : id))}
                  onMapClick={() => setActivePinId(null)}
                />
              </div>
            ) : (
            <>
            <div className="relative z-10 px-4 pt-4 text-center sm:pt-5">
              <h3 className="text-base font-extrabold tracking-[0.04em] text-[#172620] sm:text-xl">
                {tripDetail.trip.title.toUpperCase()}
              </h3>
              <p className="mt-0.5 text-[11px] font-bold tracking-[0.08em] text-[#42554d] sm:text-xs">
                {selectedDay === 'all'
                  ? `PETA RUTE TERPILIH · ${visibleDayNumbers.length || tripDetail.trip.daysCount} HARI (${destCount} WISATA · ${hotelCount} HOTEL · ${dineCount} MAKAN)`
                  : `RUTE HARI ${selectedDay} · GARIS SOLID = SUDAH SAMPAI · GARIS PUTUS = BELUM`}
              </p>
              <p className="mt-1 text-[10px] font-semibold text-[#9a4f1c] md:hidden">
                Geser peta ke kanan/kiri untuk melihat seluruh rute di layar HP
              </p>
            </div>

            <div className="ios-scroll overflow-x-auto">
            <div
              className="relative mx-auto mt-2 aspect-[16/10] min-h-[460px] w-full min-w-[720px] max-w-[1160px] select-none md:min-w-0 sm:min-h-[560px]"
              onClick={() => setActivePinId(null)}
            >
              {/* Parchment base + zone geography + route connector SVG */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <rect x="0" y="0" width="100" height="100" fill="#f5f2e8" />

                {isJogja ? (
                  <g>
                    <ellipse cx="52" cy="17.7" rx="24" ry="14.5" fill="#e2ebd0" stroke="#c3cfa9" strokeWidth="0.35" strokeDasharray="1.3 0.9" />
                    <ellipse cx="14" cy="25.8" rx="11.5" ry="14.5" fill="#efe2cc" stroke="#d0be9e" strokeWidth="0.35" strokeDasharray="1.3 0.9" />
                    <ellipse cx="45.5" cy="47.5" rx="20.5" ry="23" fill="#eceae0" stroke="#c4c0b0" strokeWidth="0.4" />
                    <ellipse cx="79.5" cy="41" rx="15.5" ry="20" fill="#f1e7db" stroke="#d6b38f" strokeWidth="0.35" strokeDasharray="1.3 0.9" />
                    <ellipse cx="64" cy="70" rx="16.5" ry="9.5" fill="#e3ebd2" stroke="#c1cea7" strokeWidth="0.35" strokeDasharray="1.3 0.9" />
                    <path
                      d="M 0 83 Q 24 77 50 81 T 100 80 L 100 100 L 0 100 Z"
                      fill="#c9dfe6"
                      stroke="#90b3be"
                      strokeWidth="0.5"
                    />
                  </g>
                ) : (
                  <ellipse cx="50" cy="49" rx="40" ry="34" fill="#e9eed9" stroke="#c3cfa9" strokeWidth="0.4" strokeDasharray="1.3 0.9" />
                )}

                {/* Route lines connecting chronological stops */}
                {routeSegments.map((seg) => {
                  const mx = (seg.from.x + seg.to.x) / 2;
                  const my = (seg.from.y + seg.to.y) / 2;
                  const dx = seg.to.x - seg.from.x;
                  const dy = seg.to.y - seg.from.y;
                  const curveOffset = Math.min(4.5, Math.hypot(dx, dy) * 0.14);
                  const cx = mx - (dy / (Math.hypot(dx, dy) || 1)) * curveOffset;
                  const cy = my + (dx / (Math.hypot(dx, dy) || 1)) * curveOffset;
                  return (
                    <path
                      key={seg.id}
                      d={`M ${seg.from.x} ${seg.from.y} Q ${cx} ${cy} ${seg.to.x} ${seg.to.y}`}
                      fill="none"
                      stroke={seg.done ? '#2b6e52' : seg.color}
                      strokeWidth={seg.done ? '0.68' : '0.52'}
                      strokeDasharray={seg.done ? undefined : '1.4 1'}
                      strokeOpacity={seg.done ? '0.92' : '0.78'}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {/* Soft zone labels & compass rose rendered cleanly without stretch distortion */}
              {isJogja && (
                <>
                  <span className="pointer-events-none absolute left-[52%] top-[4%] -translate-x-1/2 text-[10px] font-extrabold tracking-[0.14em] text-[#4c6440]">
                    UTARA · MERAPI
                  </span>
                  <span className="pointer-events-none absolute left-[14%] top-[10%] -translate-x-1/2 text-[10px] font-extrabold tracking-[0.12em] text-[#6b4d2e]">
                    BARAT
                  </span>
                  <span className="pointer-events-none absolute left-[79%] top-[19%] -translate-x-1/2 text-[10px] font-extrabold tracking-[0.12em] text-[#9a4f1c]">
                    TIMUR · PRAMBANAN
                  </span>
                  <span className="pointer-events-none absolute bottom-[3%] left-1/2 -translate-x-1/2 text-[10px] font-extrabold tracking-[0.16em] text-[#3a6170]">
                    PESISIR SELATAN · SAMUDRA HINDIA
                  </span>
                </>
              )}

              {/* Compass badge */}
              <div className="pointer-events-none absolute right-3 top-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#c6c1b1] bg-[#fffdf8]/90 text-[9px] font-extrabold text-[#1f4739] shadow-sm">
                <span className="absolute top-0.5">U</span>
                <span className="absolute bottom-0.5 text-[#5d6e66]">S</span>
                <span className="absolute right-1 text-[#c46b2f]">T</span>
                <span className="absolute left-1 text-[#5d6e66]">B</span>
                <span className="h-2.5 w-2.5 rotate-45 bg-[#1f4739]" />
              </div>

              {/* Selected Landmark Pins */}
              {pins.map((pin) => {
                const checked = isPinChecked(pin);
                const isActive = activePinId === pin.id;
                const badgeColor =
                  pin.kind === 'station'
                    ? '#172620'
                    : pin.kind === 'hotel'
                      ? '#926b17'
                      : pin.kind === 'dining'
                        ? '#c46b2f'
                        : pin.dayNumber
                          ? DAY_ROUTE_COLORS[(pin.dayNumber - 1) % DAY_ROUTE_COLORS.length]
                          : '#2b6e52';

                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePinId(isActive ? null : pin.id);
                    }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
                      isActive ? 'z-30 scale-110' : 'z-10 hover:z-20 hover:scale-105'
                    }`}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  >
                    <div className="relative flex flex-col items-center">
                      {/* Sequence or Hotel/Start indicator badge */}
                      {pin.orderNumber !== undefined && !checked && (
                        <span
                          className="absolute -left-2 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white ring-2 ring-[#fffdf8]"
                          style={{ backgroundColor: badgeColor }}
                        >
                          {pin.orderNumber}
                        </span>
                      )}

                      {/* Visited green check badge */}
                      {checked && (
                        <span
                          className="absolute -right-2 -top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#2b6e52] text-white ring-2 ring-[#fffdf8]"
                          title="Sudah sampai"
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}

                      {/* Landmark miniature SVG */}
                      <div
                        className={`rounded-full p-0.5 transition-shadow ${
                          checked
                            ? 'bg-[#dce9d5]/85 ring-2 ring-[#2b6e52]'
                            : isActive
                              ? 'bg-[#fffdf8] ring-2 ring-[#1f4739]'
                              : ''
                        }`}
                      >
                        <MapLandmarkArt
                          kind={pin.artKind}
                          className={pin.kind === 'station' ? 'h-12 w-12 drop-shadow-sm' : 'h-10 w-10 drop-shadow-sm sm:h-11 sm:w-11'}
                        />
                      </div>

                      {/* Pill Label */}
                      <span
                        className={`mt-0.5 max-w-[132px] truncate rounded px-1.5 py-0.5 text-[10px] font-bold shadow-sm ${
                          checked
                            ? 'bg-[#2b6e52] text-white'
                            : pin.kind === 'station'
                              ? 'bg-[#172620] text-[#fffdf8] ring-1 ring-[#fffdf8]'
                              : pin.kind === 'hotel'
                                ? 'bg-[#f9f1de] text-[#5a410b] ring-1 ring-[#cbb06c]'
                                : pin.kind === 'dining'
                                  ? 'bg-[#faeee3] text-[#9a4f1c] ring-1 ring-[#d6a67e]'
                                  : 'bg-[#fffdf8] text-[#172620] ring-1 ring-[#9fb0a5]'
                        }`}
                      >
                        {pin.kind === 'hotel' && pin.nightBadge ? `${pin.shortLabel} (${pin.nightBadge.replace('Malam ', 'M')})` : pin.shortLabel}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Close outer map scroll area before detail card so mobile users always see activePin cleanly! */}
            </div>
            </div>
            </>
            )}

            {/* Interactive Selected Pin Card (always full-width on iPhone 11 / 11 Pro, floating overlay on desktop) */}
            {activePin && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-40 m-3 rounded-2xl border-2 border-[#1f4739] bg-[#fffdf8] p-3.5 shadow-xl md:absolute md:bottom-12 md:left-auto md:right-4 md:m-0 md:w-80"
              >
                  <div className="flex items-start gap-3">
                    {activePin.imageUrl && (
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-[#e3e8e2]">
                        <img
                          src={activePin.imageUrl}
                          alt={activePin.label}
                          decoding="async"
                          className="h-full w-full object-cover object-[50%_35%]"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#e9e7de] px-1.5 py-0.5 text-[10px] font-bold text-[#1f4739]">
                          {activePin.kind === 'station'
                            ? 'Titik Awal'
                            : activePin.kind === 'hotel'
                              ? activePin.nightBadge || 'Hotel'
                              : activePin.kind === 'dining'
                                ? `Makan · Hari ${activePin.dayNumber}`
                                : `#${activePin.orderNumber} · Hari ${activePin.dayNumber}`}
                        </span>
                        {isPinChecked(activePin) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#dce9d5] px-1.5 py-0.5 text-[10px] font-bold text-[#2b4732]">
                            <Check className="h-3 w-3" /> Sudah sampai
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1 text-sm font-extrabold leading-snug text-[#172620]">
                        {activePin.label}
                      </h4>
                      {activePin.timeRange && (
                        <p className="num-tabular mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#1f4739]">
                          <Clock className="h-3 w-3" /> {activePin.timeRange}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#3c4e46]">{activePin.subtitle}</p>
                  {activePin.kind !== 'station' && (() => {
                    const legToHere = routeSegments.find((s) => s.to.id === activePin.id && s.estimate);
                    const est = legToHere?.estimate || estimateRouteBetween('anchor-station', 'pusat', activePin.geoId, activePin.zone, routeOpts);
                    if (!est) return null;
                    return (
                      <div className="num-tabular mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#f9f1de] px-2.5 py-1.5 text-[11px] font-bold text-[#5a410b]">
                        <span className="flex min-w-0 items-center gap-1">
                          <Route className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {legToHere ? `Dari ${legToHere.from.shortLabel}` : 'Dari Titik Awal'}: ±{formatKm(est.distanceKm)} · ±{formatTravelMin(est.carMinutes)}
                          </span>
                        </span>
                        <a
                          href={est.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 text-[#1f4739] underline"
                        >
                          Maps
                        </a>
                      </div>
                    );
                  })()}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6b63]">
                    <span>Zona: {ZONE_LABELS[activePin.zone] || activePin.zone}</span>
                    {activePin.priceText && (
                      <span className="num-tabular font-bold text-[#1f4739]">{activePin.priceText}</span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#dde3dc] pt-2.5">
                    <button
                      type="button"
                      onClick={() => handleTogglePinCheckin(activePin)}
                      className={`flex-1 cursor-pointer inline-flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold transition-colors ${
                        isPinChecked(activePin)
                          ? 'border border-[#9fb592] bg-[#e7f1ec] text-[#2b4732] hover:bg-[#dce9d5]'
                          : 'bg-[#2b6e52] text-white hover:bg-[#1f533d]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {isPinChecked(activePin) ? 'Batalkan Ceklis' : 'Tandai Sudah Sampai'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePinId(null)}
                      className="cursor-pointer rounded border border-[#ccd3cb] px-2.5 py-1.5 text-xs font-bold text-[#3c4e46] hover:bg-[#e4ece7]"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              )}

            {/* Subtle legend footer inside map frame */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d2dbd3] bg-[#f3f1e9] px-4 py-2 text-[11px] text-[#3c4e46]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-[#c46b2f]" /> Belum dilewati
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#2b4732]">
                  <span className="inline-block h-0.5 w-5 bg-[#2b6e52]" /> Sudah sampai
                </span>
              </div>
              <span className="text-[#5a6b63]">
                {!isJogja
                  ? 'Posisi mengikuti koordinat GPS asli (Utara di atas) · klik ikon untuk detail & ceklis'
                  : 'Klik ikon mana saja di peta untuk detail & ceklis kunjungan'}
              </span>
            </div>
          </div>

          {/* Estimasi Perjalanan Antar Tempat (A -> B) Panel */}
          <div className="bubble-card border border-[#cbb06c] bg-[#fffdf8] p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f9f1de] text-[#9a4f1c] ring-1 ring-[#cbb06c]">
                  <Route className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#172620]">
                    Estimasi Perjalanan (Tempat A → Tempat B)
                  </h3>
                  <p className="text-[11px] text-[#5a6b63]">
                    Pilih bebas 2 lokasi atau lihat rincian jarak &amp; waktu tempuh tiap perpindahan rute
                  </p>
                </div>
              </div>
              {totalLegKm > 0 && (
                <span className="num-tabular rounded-full bg-[#e7f1ec] px-3 py-1 text-[11px] font-extrabold text-[#1f4739] ring-1 ring-[#c3d3b8]">
                  Total {selectedDay === 'all' ? 'Rute' : `Hari ${selectedDay}`}: ±{formatKm(totalLegKm)} · ±{formatTravelMin(totalLegMin)} mobil
                </span>
              )}
            </div>

            {/* Interactive A -> B Picker */}
            {allPins.length >= 2 && (
              <div className="mt-3 rounded-2xl border border-[#e3d2ab] bg-[#f9f4e7] p-3">
                <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <label className="block min-w-0">
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold text-[#1f4739]">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1f4739] text-[10px] text-white">
                        A
                      </span>
                      Dari Tempat A
                    </span>
                    <select
                      value={resolvedA?.id || ''}
                      onChange={(e) => setPickAId(e.target.value)}
                      className="h-10 w-full rounded-full border border-[#cbb06c] bg-[#fffdf8] px-3 text-[16px] font-bold text-[#172620] focus:border-[#1f4739] focus:outline-none sm:text-xs"
                    >
                      {allPins.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.kind === 'station' ? 'Titik Awal: ' : p.kind === 'hotel' ? 'Penginapan: ' : p.kind === 'dining' ? 'Makan: ' : ''}
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      if (!resolvedA || !resolvedB) return;
                      setPickAId(resolvedB.id);
                      setPickBId(resolvedA.id);
                    }}
                    className="mx-auto inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#cbb06c] bg-[#fffdf8] text-[#1f4739] transition-colors hover:bg-[#e7f1ec] sm:mb-0.5"
                    title="Tukar Tempat A dan Tempat B"
                    aria-label="Tukar Tempat A dan Tempat B"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </button>

                  <label className="block min-w-0">
                    <span className="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold text-[#9a4f1c]">
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#c46b2f] text-[10px] text-white">
                        B
                      </span>
                      Ke Tempat B
                    </span>
                    <select
                      value={resolvedB?.id || ''}
                      onChange={(e) => setPickBId(e.target.value)}
                      className="h-10 w-full rounded-full border border-[#cbb06c] bg-[#fffdf8] px-3 text-[16px] font-bold text-[#172620] focus:border-[#c46b2f] focus:outline-none sm:text-xs"
                    >
                      {allPins.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.kind === 'station' ? 'Titik Awal: ' : p.kind === 'hotel' ? 'Penginapan: ' : p.kind === 'dining' ? 'Makan: ' : ''}
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {customPairEstimate ? (
                  <div className="num-tabular mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fffdf8] px-3 py-2.5 ring-1 ring-[#e3d2ab]">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-[#1f4739] px-2.5 py-1 font-extrabold text-white">
                        ±{formatKm(customPairEstimate.distanceKm)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f1ec] px-2.5 py-1 font-bold text-[#1f4739]">
                        <Car className="h-3.5 w-3.5" /> Mobil ±{formatTravelMin(customPairEstimate.carMinutes)}
                      </span>
                      <span className="rounded-full bg-[#f3f1e9] px-2.5 py-1 font-semibold text-[#3c4e46]">
                        Motor ±{formatTravelMin(customPairEstimate.bikeMinutes)}
                      </span>
                      <span className="text-[11px] font-medium text-[#5a6b63]">
                        {customPairEstimate.roadTypeLabel}
                      </span>
                    </div>
                    <a
                      href={customPairEstimate.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[#2b6e52] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1f533d] print:hidden"
                    >
                      Rute Google Maps <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <p className="mt-2.5 text-[11px] text-[#7a5a18]">
                    Koordinat GPS salah satu titik belum tersedia — tambahkan lewat pencarian + Tempat agar estimasi km &amp; waktu muncul otomatis.
                  </p>
                )}
              </div>
            )}

            {/* Automatic Leg-by-Leg Breakdown */}
            {routeSegments.length > 0 && (
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {routeSegments.map((seg) => (
                  <div
                    key={`leg-${seg.id}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      seg.done
                        ? 'border-[#b9d2c4] bg-[#e9f3ee]'
                        : 'border-[#e0e4de] bg-[#f8f6ef]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide" style={{ color: seg.done ? '#2b6e52' : seg.color }}>
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: seg.done ? '#2b6e52' : seg.color }} />
                        Hari {seg.dayNumber} {seg.done ? '· Sudah sampai' : ''}
                      </p>
                      <p className="mt-0.5 truncate font-bold text-[#172620]">
                        {seg.from.shortLabel} <span className="text-[#c46b2f]">→</span> {seg.to.shortLabel}
                      </p>
                    </div>
                    {seg.estimate ? (
                      <div className="num-tabular flex shrink-0 items-center gap-1.5">
                        <div className="text-right leading-tight">
                          <p className="font-extrabold text-[#1f4739]">±{formatKm(seg.estimate.distanceKm)}</p>
                          <p className="text-[10px] font-semibold text-[#5a6b63]">±{formatTravelMin(seg.estimate.carMinutes)} mbl</p>
                        </div>
                        <a
                          href={seg.estimate.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#c7d3cb] bg-white text-[#1f4739] hover:bg-[#e7f1ec] print:hidden"
                          title="Buka rute di Google Maps"
                          aria-label={`Buka rute ${seg.from.shortLabel} ke ${seg.to.shortLabel} di Google Maps`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    ) : (
                      <span className="shrink-0 text-[10px] text-[#7a8a82]">GPS belum ada</span>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2.5 text-[10px] text-[#6d7c74]">
              *Estimasi dihitung dari koordinat GPS &amp; faktor jalan berkelok (bukan traffic langsung). Klik tombol Google Maps untuk cek kondisi macet real-time.
            </p>
          </div>

          {/* Clean Compact Checklist List Below Map (synced with Step 5 Jadwal Rute) */}
          <div className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#172620]">
                Daftar Ceklis Rute Terpilih ({checkedStopsCount}/{totalStopsCount} selesai)
              </h3>
              <button
                type="button"
                onClick={() => onJumpStep(5)}
                className="cursor-pointer text-xs font-bold text-[#1f4739] underline hover:text-[#c46b2f] print:hidden"
              >
                Atur jam &amp; urutan di Jadwal Rute
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {schedule.days
                .filter((d) => selectedDay === 'all' || d.dayNumber === selectedDay)
                .map((day) => (
                  <div key={day.dayNumber} className="rounded-md border border-[#dfe4dd] bg-[#f6f4ec] p-3">
                    <p
                      className="mb-2 flex items-center gap-1.5 text-xs font-extrabold"
                      style={{ color: DAY_ROUTE_COLORS[(day.dayNumber - 1) % DAY_ROUTE_COLORS.length] }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: DAY_ROUTE_COLORS[(day.dayNumber - 1) % DAY_ROUTE_COLORS.length] }}
                      />
                      Hari {day.dayNumber} — {day.dateLabel}
                    </p>
                    <ul className="space-y-1.5">
                      {day.entries.map((entry) => {
                        const key = getEntryCheckinKey(entry);
                        const checked = checkedSet.has(key);
                        return (
                          <li key={entry.id}>
                            <button
                              type="button"
                              onClick={() => onToggleCheckin(key, !checked)}
                              className={`flex w-full cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 text-left text-xs transition-colors ${
                                checked
                                  ? 'bg-[#e3efe9] text-[#2b4732]'
                                  : 'bg-[#fffdf8] text-[#172620] hover:bg-[#e4ece7]'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  checked
                                    ? 'border-[#2b6e52] bg-[#2b6e52] text-white'
                                    : 'border-[#9a7e63] bg-white'
                                }`}
                              >
                                {checked && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <span className="num-tabular shrink-0 text-[10px] font-bold text-[#5a6b63]">
                                {entry.startClock}
                              </span>
                              <span className={`min-w-0 flex-1 truncate font-semibold ${checked ? 'line-through decoration-[#2b6e52]/50' : ''}`}>
                                {entry.title}
                              </span>
                              {entry.durationMin > 0 && (
                                <span className="num-tabular shrink-0 text-[10px] text-[#5d6e66]">
                                  {formatDuration(entry.durationMin)}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
