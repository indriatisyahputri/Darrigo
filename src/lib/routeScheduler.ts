import type { Destination, DiningSpot, TripDetail } from './types';
import { getDayDateLabel, ZONE_LABELS } from './format';
import { estimateRouteBetween } from './jogjaGeo';

export interface CheckoutPref {
  mode: 'morning' | 'return';
  deadline: string; // e.g. "12:00"
}

export type CheckoutPrefsMap = Record<number, CheckoutPref>;

export function parseCheckoutPrefs(notes?: string): CheckoutPrefsMap {
  const map: CheckoutPrefsMap = {};
  if (!notes) return map;
  const re = /\[checkout:d(\d+)=(morning|return)@(\d{2}:\d{2})\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(notes)) !== null) {
    const dayNum = parseInt(m[1], 10);
    if (Number.isFinite(dayNum) && dayNum >= 2) {
      map[dayNum] = { mode: m[2] as 'morning' | 'return', deadline: m[3] };
    }
  }
  return map;
}

export function encodeCheckoutPrefs(notes: string, prefs: CheckoutPrefsMap): string {
  const cleaned = (notes || '')
    .replace(/\s*\[checkout:d\d+=(morning|return)@\d{2}:\d{2}\]/g, '')
    .trim();
  const tags = Object.entries(prefs)
    .filter(([, p]) => p.mode === 'return')
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([d, p]) => `[checkout:d${d}=${p.mode}@${p.deadline}]`);
  return [cleaned, ...tags].filter(Boolean).join(' ').trim();
}

function computeLegMinutes(
  fromGeoId: string | null | undefined,
  fromZone: string,
  toGeoId: string | null | undefined,
  toZone: string,
  isJogja: boolean,
  toId?: string | null,
): number {
  if (fromGeoId && toGeoId) {
    const est = estimateRouteBetween(fromGeoId, fromZone, toGeoId, toZone, {
      allowJogjaFallback: isJogja,
    });
    if (est) return Math.max(5, Math.round(est.carMinutes));
  }
  return estimateZoneTravelMinutes(fromZone, toZone, toId);
}

export type TimelineNodeKind = 'home' | 'transit' | 'station' | 'train' | 'hotel' | 'destination' | 'dining' | 'rest';

export interface TimelineEntry {
  id: string;
  itineraryItemId?: string;
  refHotelId?: string;
  dayNumber?: number;
  kind: TimelineNodeKind;
  startClock: string;
  endClock: string;
  durationMin: number;
  title: string;
  subtitle: string;
  transitBeforeMin?: number;
  transitLabel?: string;
  dayOffsetLabel?: string; // e.g. "H-1 malam" or "H+1 subuh"
  zone?: string;
  warning?: string;
  imageUrl?: string;
}

export interface DaySchedulePlan {
  dayNumber: number;
  dateLabel: string;
  primaryZone: string;
  entries: TimelineEntry[];
  totalActivityMin: number;
  totalTransitMin: number;
  note?: string;
  needsCheckoutChoice?: boolean;
  morningHotelName?: string;
  checkoutMode?: 'morning' | 'return';
  checkoutDeadline?: string;
}

export interface FullDoorToDoorSchedule {
  days: DaySchedulePlan[];
  homeDepartureLabel: string;
  homeArrivalLabel: string;
  totalActiveDays: number;
  warnings: string[];
  whatsappText: string;
}

function parseClock(hhmm: string): number {
  const [h, m] = (hhmm || '08:00').split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function formatClock(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatDayOffset(totalMinutes: number): string | undefined {
  if (totalMinutes < 0) return 'Malam sebelumnya (H-1)';
  if (totalMinutes >= 1440) return 'Esok hari (H+1)';
  return undefined;
}

function parseClosingMinutes(openHours?: string): number | null {
  if (!openHours || /24 jam/i.test(openHours)) return null;
  // Find closing HH.MM or HH:MM after dash
  const m = openHours.match(/[–-]\s*(\d{1,2})[.:](\d{2})/);
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

/** Realistic driving time estimates in minutes between Yogyakarta zones */
export function estimateZoneTravelMinutes(fromZone: string, toZone: string, toId?: string | null): number {
  if (!fromZone || !toZone) return 20;
  if (fromZone === toZone) {
    if (toZone === 'selatan') return 35; // Gunungkidul beaches/cliffs are spread out
    if (toZone === 'timur') return 20;
    if (toZone === 'utara') return 20;
    return 15; // Pusat city
  }

  const pair = [fromZone, toZone].sort().join(':');
  // Specific further coastal destinations
  if (toId && toId.includes('indrayanti')) return 105;
  if (toId && toId.includes('heha-ocean')) return 85;
  if (toId && toId.includes('hutan-pinus')) return 55;

  const matrix: Record<string, number> = {
    'pusat:timur': 40,
    'pusat:utara': 55,
    'barat:pusat': 70,
    'pusat:selatan': 65,
    'timur:utara': 55,
    'barat:utara': 65,
    'selatan:timur': 75,
    'barat:timur': 90,
    'barat:selatan': 105,
    'selatan:utara': 110,
  };
  return matrix[pair] ?? 45;
}

export function getEntryCheckinKey(entry: { id: string; itineraryItemId?: string }): string {
  return entry.itineraryItemId ? `item:${entry.itineraryItemId}` : `stop:${entry.id}`;
}

export function buildDoorToDoorSchedule(params: {
  tripDetail: TripDetail;
  destinations: Destination[];
  diningSpots: DiningSpot[];
  homeToStationMin: number;
  stationBufferMin: number;
  dailyStartTime: string; // e.g. "08:00"
}): FullDoorToDoorSchedule {
  const { tripDetail, destinations, diningSpots, homeToStationMin, stationBufferMin, dailyStartTime } = params;
  const { trip, selectedOutboundTrain, selectedReturnTrain, selectedHotel, hotelNights, itinerary } = tripDetail;

  const destMap = new Map(destinations.map((d) => [d.id, d]));
  const dineMap = new Map(diningSpots.map((d) => [d.id, d]));
  const globalWarnings: string[] = [];
  const isJogja = trip.cityId === 'yogyakarta';
  const checkoutPrefs = parseCheckoutPrefs(trip.notes);

  const getNightHotel = (nightNum: number) => {
    const entry = hotelNights.find((hn) => hn.nightNumber === nightNum);
    return entry?.hotel || selectedHotel || null;
  };

  const rawHomeLabel = trip.gocarOriginLabel || `Rumah (${trip.originCity})`;
  const homeLabel = rawHomeLabel.includes('||') ? rawHomeLabel.split('||')[0].trim() || `Rumah (${trip.originCity})` : rawHomeLabel;
  const day1Hotel = getNightHotel(1);
  const hotelName = day1Hotel?.name || 'Hotel / Penginapan Utama';
  const hotelZone = day1Hotel?.zone || 'pusat';
  const hotelTransferMin = 15; // Stasiun Tugu/LPN to Malioboro area

  const useTrainOut = trip.useTrain && selectedOutboundTrain;
  const useTrainRet = trip.useTrain && selectedReturnTrain;

  // Compute Day 1 arrival & home departure
  const outDepartMin = useTrainOut ? parseClock(selectedOutboundTrain.departTime) : parseClock(dailyStartTime);
  const outDurationMin = useTrainOut ? selectedOutboundTrain.durationMin : 0;
  const outArriveRaw = outDepartMin + outDurationMin; // may exceed 1440 for overnight train
  const isOvernightOut = useTrainOut && outArriveRaw >= 1440;
  const hotelReadyDay1Min = useTrainOut
    ? isOvernightOut
      ? Math.max(parseClock('07:30'), (outArriveRaw % 1440) + hotelTransferMin + 30)
      : (outArriveRaw % 1440) + hotelTransferMin + 35
    : parseClock(dailyStartTime);

  const homeDepartMin = outDepartMin - stationBufferMin - homeToStationMin;
  const homeDepartureLabel = `${formatClock(homeDepartMin)} WIB${isOvernightOut || homeDepartMin < 0 ? ' (malam sebelum tiba)' : ''}`;

  // Compute Return Day departure & home arrival
  const retDepartMin = useTrainRet ? parseClock(selectedReturnTrain.departTime) : parseClock('17:00');
  const retDurationMin = useTrainRet ? selectedReturnTrain.durationMin : 0;
  const retLeaveHotelMin = retDepartMin - stationBufferMin - 25; // 25m to station with bags
  const retArriveRaw = retDepartMin + retDurationMin;
  const homeArriveRaw = retArriveRaw + 15 + homeToStationMin; // 15m exit station + GoCar home
  const homeArrivalLabel = `${formatClock(homeArriveRaw)} WIB${homeArriveRaw >= 1440 ? ' (H+1)' : ''}`;

  // Build each day
  const days: DaySchedulePlan[] = [];

  for (let dayNum = 1; dayNum <= trip.daysCount; dayNum++) {
    const isFirst = dayNum === 1;
    const isLast = dayNum === trip.daysCount;
    const entries: TimelineEntry[] = [];

    const morningHotel = getNightHotel(isFirst ? 1 : Math.max(1, dayNum - 1));
    const nightHotel = isLast ? morningHotel : getNightHotel(dayNum);
    const switchingHotel = !isFirst && !isLast && nightHotel && morningHotel && nightHotel.id !== morningHotel.id;
    const needsCheckoutChoice = !isFirst && Boolean(morningHotel) && (Boolean(switchingHotel) || isLast);
    const dayCheckoutPref = checkoutPrefs[dayNum];
    const checkoutMode: 'morning' | 'return' =
      needsCheckoutChoice && dayCheckoutPref?.mode === 'return' ? 'return' : 'morning';
    const checkoutDeadline = dayCheckoutPref?.deadline || '12:00';
    const checkoutDeadlineMin = parseClock(checkoutDeadline);
    const checkoutStayMin = 30;

    let cursorMin = isFirst ? hotelReadyDay1Min : parseClock(dailyStartTime);
    let currentZone = morningHotel?.zone || hotelZone;
    let currentGeoId: string | null = morningHotel?.id || null;
    let totalActivityMin = 0;
    let totalTransitMin = 0;

    // ------- Day 1: Departure from home -> station -> train -> hotel -------
    if (isFirst) {
      if (trip.useGocarStation && useTrainOut) {
        entries.push({
          id: 'home-depart',
          kind: 'home',
          startClock: formatClock(homeDepartMin),
          endClock: formatClock(homeDepartMin + homeToStationMin),
          durationMin: homeToStationMin,
          title: `Berangkat dari ${homeLabel}`,
          subtitle: `Naik GoCar / GrabCar menuju ${selectedOutboundTrain.originStation} (${selectedOutboundTrain.originCode}). Sisihkan waktu untuk macet & bawa koper anak.`,
          dayOffsetLabel: isOvernightOut ? 'H-1 sebelum wisata' : formatDayOffset(homeDepartMin),
          transitLabel: `GoCar ±${homeToStationMin} mnt`,
        });
        totalTransitMin += homeToStationMin;
      }

      if (useTrainOut) {
        const stationArr = outDepartMin - stationBufferMin;
        entries.push({
          id: 'origin-station',
          kind: 'station',
          startClock: formatClock(stationArr),
          endClock: formatClock(outDepartMin),
          durationMin: stationBufferMin,
          title: `Tiba di ${selectedOutboundTrain.originStation} (${selectedOutboundTrain.originCode})`,
          subtitle: `Boarding, cetak/scan tiket, ke toilet, dan beli bekal ringan sebelum kereta berangkat.`,
          dayOffsetLabel: isOvernightOut ? 'H-1 sebelum wisata' : formatDayOffset(stationArr),
        });

        entries.push({
          id: 'train-outbound',
          kind: 'train',
          startClock: selectedOutboundTrain.departTime,
          endClock: selectedOutboundTrain.arriveTime,
          durationMin: selectedOutboundTrain.durationMin,
          title: `${selectedOutboundTrain.trainName} (${selectedOutboundTrain.trainClass})`,
          subtitle: `${selectedOutboundTrain.originCode} → ${selectedOutboundTrain.destCode} · Estimasi tempuh ${Math.floor(selectedOutboundTrain.durationMin / 60)} jam ${selectedOutboundTrain.durationMin % 60} menit.`,
          dayOffsetLabel: isOvernightOut ? 'Kereta malam (tidur di jalan)' : undefined,
        });

        const destArrMin = outArriveRaw % 1440;
        entries.push({
          id: 'hotel-checkin',
          kind: 'hotel',
          startClock: formatClock(destArrMin + hotelTransferMin),
          endClock: formatClock(hotelReadyDay1Min),
          durationMin: Math.max(25, hotelReadyDay1Min - (destArrMin + hotelTransferMin)),
          title: isOvernightOut ? `Titip Koper & Sarapan Dekat ${hotelName}` : `Tiba & Check-in ${hotelName}`,
          subtitle: isOvernightOut
            ? `Tiba subuh di ${selectedOutboundTrain.destStation} (${selectedOutboundTrain.destCode}), naik GoCar ±${hotelTransferMin} mnt lalu titip koper/istirahat sebentar.`
            : `Naik GoCar dari ${selectedOutboundTrain.destStation} (±${hotelTransferMin} mnt), check-in kamar & rapikan barang.`,
          transitBeforeMin: hotelTransferMin,
          transitLabel: `GoCar Stasiun → Hotel ±${hotelTransferMin} mnt`,
        });
        totalTransitMin += hotelTransferMin;
      } else {
        entries.push({
          id: 'day1-start',
          kind: 'home',
          startClock: formatClock(cursorMin),
          endClock: formatClock(cursorMin),
          durationMin: 0,
          title: `Mulai Perjalanan dari ${homeLabel}`,
          subtitle: 'Moda kereta dinonaktifkan — sesuaikan estimasi tiba sendiri dengan kendaraan pribadi/pesawat.',
        });
      }
    } else {
      // Non-first day leaves from last night's hotel
      const depHotelName = morningHotel?.name || hotelName;
      entries.push({
        id: `d${dayNum}-hotel-depart`,
        refHotelId: morningHotel?.id,
        kind: 'hotel',
        startClock: formatClock(cursorMin - 15),
        endClock: formatClock(cursorMin),
        durationMin: 15,
        title:
          needsCheckoutChoice && checkoutMode === 'return'
            ? `Wisata Pagi dari ${depHotelName} (Belum Check-out)`
            : switchingHotel
              ? `Check-out dari ${depHotelName} (Pindah Hotel)`
              : `Sarapan & Siap Berangkat dari ${depHotelName}`,
        subtitle:
          needsCheckoutChoice && checkoutMode === 'return'
            ? `Koper tetap di kamar — akan kembali ke hotel untuk check-out paling lambat ${checkoutDeadline} WIB.`
            : switchingHotel
              ? `Bawa koper karena malam ini menginap di ${nightHotel?.name}. Titip koper di mobil / lobi hotel baru.`
              : 'Pastikan air minum, topi/payung lipat, dan obat pribadi anak sudah di tas.',
        zone: currentZone,
      });
    }

    // ------- Filter & order stops for this day (skip redundant check-in custom items) -------
    const rawStops = itinerary
      .filter(
        (i) =>
          i.dayNumber === dayNum &&
          !(i.itemType === 'custom' && /tiba di stasiun|check-in|gocar ke stasiun/i.test(i.title)),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || parseClock(a.startTime) - parseClock(b.startTime));

    const zoneCount = new Map<string, number>();
    for (const s of rawStops) {
      if (s.zone) zoneCount.set(s.zone, (zoneCount.get(s.zone) || 0) + 1);
    }
    const primaryZone =
      Array.from(zoneCount.entries())
        .filter(([z]) => z !== 'pusat')
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'pusat';

    let checkoutInserted = false;
    const insertReturnCheckoutNode = () => {
      if (!morningHotel || checkoutInserted) return;
      checkoutInserted = true;
      const backToHotelMin = computeLegMinutes(
        currentGeoId,
        currentZone,
        morningHotel.id,
        morningHotel.zone,
        isJogja,
        morningHotel.id,
      );
      cursorMin += backToHotelMin;
      totalTransitMin += backToHotelMin;
      const finishCheckoutMin = cursorMin + checkoutStayMin;
      const isLateCheckout = finishCheckoutMin > checkoutDeadlineMin;
      const warnText = isLateCheckout
        ? `Perkiraan selesai check-out (${formatClock(finishCheckoutMin)} WIB) melewati batas ${checkoutDeadline} WIB — percepat wisata pagi, atur ulang urutan, atau pilih mode check-out pagi.`
        : undefined;
      if (warnText) {
        globalWarnings.push(`Hari ${dayNum} — Check-out ${morningHotel.name}: ${warnText}`);
      }
      entries.push({
        id: `d${dayNum}-hotel-checkout`,
        refHotelId: morningHotel.id,
        dayNumber: dayNum,
        kind: 'hotel',
        startClock: formatClock(cursorMin),
        endClock: formatClock(finishCheckoutMin),
        durationMin: checkoutStayMin,
        title: `Kembali ke ${morningHotel.name} & Check-out`,
        subtitle: switchingHotel
          ? `Ambil koper & bereskan kamar (batas ${checkoutDeadline} WIB), lalu lanjut menuju agenda/penginapan berikutnya (${nightHotel?.name}).`
          : `Ambil koper & selesai check-out (batas ${checkoutDeadline} WIB) sebelum melanjutkan perjalanan.`,
        transitBeforeMin: backToHotelMin,
        transitLabel: `Balik ke hotel untuk check-out ±${backToHotelMin} mnt`,
        zone: morningHotel.zone,
        warning: warnText,
      });
      cursorMin = finishCheckoutMin;
      currentZone = morningHotel.zone;
      currentGeoId = morningHotel.id;
    };

    for (let stopIdx = 0; stopIdx < rawStops.length; stopIdx++) {
      const s = rawStops[stopIdx];
      const destObj = s.itemType === 'destination' && s.refId ? destMap.get(s.refId) : undefined;
      const dineObj = s.itemType === 'dining' && s.refId ? dineMap.get(s.refId) : undefined;
      const stopGeoId = s.refId || s.id;
      const travelMin = computeLegMinutes(currentGeoId, currentZone, stopGeoId, s.zone, isJogja, s.refId);
      const dur = s.durationMin || destObj?.recommendedDurationMin || (s.itemType === 'dining' ? 60 : 75);

      // If "wisata pagi dulu -> balik check-out" is enabled and adding this stop (after >=1 morning stop)
      // would push returning to the hotel past checkout deadline, return & check out first!
      if (needsCheckoutChoice && checkoutMode === 'return' && !checkoutInserted && morningHotel && stopIdx > 0) {
        const backAfterStop = computeLegMinutes(stopGeoId, s.zone, morningHotel.id, morningHotel.zone, isJogja, morningHotel.id);
        if (cursorMin + travelMin + dur + backAfterStop + checkoutStayMin > checkoutDeadlineMin) {
          insertReturnCheckoutNode();
        }
      }

      const travelFromCur = computeLegMinutes(currentGeoId, currentZone, stopGeoId, s.zone, isJogja, s.refId);
      cursorMin += travelFromCur;
      totalTransitMin += travelFromCur;

      const startClock = formatClock(cursorMin);
      const endClock = formatClock(cursorMin + dur);

      let warning: string | undefined;
      const closingMin = parseClosingMinutes(destObj?.openHours);
      if (isLast && useTrainRet && cursorMin + dur > retLeaveHotelMin) {
        warning = `Melewati waktu aman menuju stasiun (${formatClock(retLeaveHotelMin)} WIB). Pertimbangkan pindahkan ke hari sebelumnya atau pilih kereta pulang sore/malam.`;
        globalWarnings.push(`Hari ${dayNum} — ${s.title}: jadwal berpotensi mepet kereta pulang (${selectedReturnTrain.departTime} WIB).`);
      } else if (closingMin !== null && cursorMin + 15 >= closingMin) {
        warning = `Perhatian jam buka: ${destObj?.name} biasanya tutup pukul ${formatClock(closingMin)} WIB (${destObj?.openHours}). Disarankan geser lebih pagi atau ke hari lain.`;
        globalWarnings.push(`Hari ${dayNum} — ${s.title}: waktu tiba (${startClock} WIB) mendekati/melewati jam tutup (${formatClock(closingMin)} WIB).`);
      } else if (cursorMin + dur > parseClock('21:45')) {
        warning = 'Jadwal terlalu malam untuk liburan keluarga bersama anak — pertimbangkan geser ke hari lain.';
        globalWarnings.push(`Hari ${dayNum} — ${s.title}: selesai melewati pukul 21:45 WIB.`);
      }

      entries.push({
        id: s.id,
        itineraryItemId: s.id,
        dayNumber: dayNum,
        kind: s.itemType === 'dining' ? 'dining' : s.itemType === 'destination' ? 'destination' : 'rest',
        startClock,
        endClock,
        durationMin: dur,
        title: s.title,
        subtitle:
          destObj?.shortDesc ||
          dineObj?.familyTips ||
          s.notes ||
          'Aktivitas wisata keluarga',
        transitBeforeMin: travelFromCur,
        transitLabel:
          currentZone === s.zone
            ? `Perjalanan dekat ±${travelFromCur} mnt`
            : `Perjalanan ${ZONE_LABELS[currentZone] || currentZone} → ${ZONE_LABELS[s.zone] || s.zone} ±${travelFromCur} mnt`,
        zone: s.zone,
        warning,
        imageUrl: destObj?.imageUrl || dineObj?.imageUrl,
      });

      cursorMin += dur;
      totalActivityMin += dur;
      currentZone = s.zone || currentZone;
      currentGeoId = stopGeoId;
    }

    // Ensure checkout node is still inserted if all morning stops fit before the deadline (or if day had 0 stops)
    if (needsCheckoutChoice && checkoutMode === 'return' && !checkoutInserted) {
      insertReturnCheckoutNode();
    }

    // ------- End of non-last day: return to THAT night's hotel -------
    if (!isLast) {
      const targetHotelName = nightHotel?.name || hotelName;
      const targetHotelZone = nightHotel?.zone || hotelZone;
      const backMin = computeLegMinutes(currentGeoId, currentZone, nightHotel?.id, targetHotelZone, isJogja, nightHotel?.id);
      cursorMin += backMin;
      totalTransitMin += backMin;
      entries.push({
        id: `d${dayNum}-hotel-return`,
        refHotelId: nightHotel?.id,
        kind: 'hotel',
        startClock: formatClock(cursorMin),
        endClock: formatClock(cursorMin),
        durationMin: 0,
        title: switchingHotel
          ? `Check-in Malam ${dayNum} di ${targetHotelName}`
          : `Kembali & Istirahat di ${targetHotelName}`,
        subtitle: switchingHotel
          ? `Check-in hotel baru untuk Malam ${dayNum}, rapikan barang & istirahat.`
          : 'Sampai di penginapan untuk bersih-bersih dan istirahat malam.',
        transitBeforeMin: backMin,
        transitLabel: switchingHotel
          ? `Menuju hotel baru ±${backMin} mnt`
          : `Kembali ke hotel ±${backMin} mnt`,
        zone: targetHotelZone,
      });
    } else {
      // ------- Last day: checkout -> station -> train -> home -------
      if (useTrainRet) {
        const toStationMin = Math.max(20, estimateZoneTravelMinutes(currentZone, 'pusat'));
        const safeDepartToStation = retLeaveHotelMin;
        const stationArr = retDepartMin - stationBufferMin;
        const isEarlyReturn = retDepartMin < parseClock('10:00');

        const returnEntries: TimelineEntry[] = [
          {
            id: 'return-to-station',
            kind: 'station',
            startClock: formatClock(safeDepartToStation),
            endClock: formatClock(retDepartMin),
            durationMin: stationBufferMin + toStationMin,
            title: `Menuju ${selectedReturnTrain.destStation} (${selectedReturnTrain.destCode}) & Boarding`,
            subtitle: `Ambil koper, berangkat dari area wisata/hotel sekitar ${formatClock(safeDepartToStation)} WIB (±${toStationMin} mnt perjalanan), tiba stasiun ${formatClock(stationArr)} WIB.`,
            transitBeforeMin: isEarlyReturn ? undefined : toStationMin,
            transitLabel: isEarlyReturn ? undefined : `GoCar ke Stasiun ±${toStationMin} mnt`,
          },
          {
            id: 'train-return',
            kind: 'train',
            startClock: selectedReturnTrain.departTime,
            endClock: selectedReturnTrain.arriveTime,
            durationMin: selectedReturnTrain.durationMin,
            title: `Pulang: ${selectedReturnTrain.trainName} (${selectedReturnTrain.trainClass})`,
            subtitle: `${selectedReturnTrain.destCode} → ${selectedReturnTrain.originCode} · Estimasi tiba ${formatClock(retArriveRaw)} WIB${retArriveRaw >= 1440 ? ' (keesokan harinya)' : ''}.`,
            dayOffsetLabel: retArriveRaw >= 1440 ? 'Kereta malam (tiba H+1)' : undefined,
          },
        ];
        totalTransitMin += toStationMin;

        if (trip.useGocarStation) {
          returnEntries.push({
            id: 'home-return',
            kind: 'home',
            startClock: formatClock(retArriveRaw + 15),
            endClock: formatClock(homeArriveRaw),
            durationMin: homeToStationMin,
            title: `Tiba Kembali di ${homeLabel}`,
            subtitle: `Turun di ${selectedReturnTrain.originStation}, pesan GoCar ±${homeToStationMin} mnt menuju rumah. Estimasi sampai rumah pukul ${formatClock(homeArriveRaw)} WIB.`,
            dayOffsetLabel: homeArriveRaw >= 1440 ? 'Esok hari (H+1)' : undefined,
            transitLabel: `GoCar Stasiun → Rumah ±${homeToStationMin} mnt`,
          });
          totalTransitMin += homeToStationMin;
        }

        // If return train leaves early morning, show it before daytime items so timeline reads chronologically!
        if (isEarlyReturn) {
          entries.splice(0, 1, ...returnEntries);
        } else {
          entries.push(...returnEntries);
        }
      }
    }

    days.push({
      dayNumber: dayNum,
      dateLabel: getDayDateLabel(trip.startDate, dayNum),
      primaryZone,
      entries,
      totalActivityMin,
      totalTransitMin,
      needsCheckoutChoice,
      morningHotelName: morningHotel?.name,
      checkoutMode,
      checkoutDeadline,
    });
  }

  // Plain-text summary ready to copy & send to family WhatsApp group!
  const waLines: string[] = [
    `*${trip.title.toUpperCase()}*`,
    `${trip.originCity} -> ${trip.cityId === 'yogyakarta' ? 'Yogyakarta' : trip.cityId} (${trip.daysCount}H${trip.nightsCount}M)`,
    `Peserta: ${trip.adults} Dewasa, ${trip.children} Anak`,
    `Est. Budget: Rp${tripDetail.budgetSummary.total.toLocaleString('id-ID')}`,
    `Berangkat dari rumah: ${homeDepartureLabel}`,
    `Tiba kembali di rumah: ${homeArrivalLabel}`,
    '',
  ];
  for (const d of days) {
    waLines.push(`*HARI ${d.dayNumber} — ${d.dateLabel} (${ZONE_LABELS[d.primaryZone] || d.primaryZone})*`);
    for (const e of d.entries) {
      if (e.transitLabel) {
        waLines.push(`  _> ${e.transitLabel}_`);
      }
      const clock = e.endClock && e.endClock !== e.startClock ? `${e.startClock}-${e.endClock}` : e.startClock;
      waLines.push(`• ${clock} WIB — ${e.title}`);
    }
    waLines.push('');
  }

  return {
    days,
    homeDepartureLabel,
    homeArrivalLabel,
    totalActiveDays: days.length,
    warnings: globalWarnings,
    whatsappText: waLines.join('\n'),
  };
}
