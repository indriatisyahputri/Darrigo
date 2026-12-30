import type { BudgetCategory, City, TripDetail } from './types';

export interface TripOriginAnchor {
  label: string;
  shortLabel: string;
  category: string;
  legendLabel: string;
  subtitle: string;
  artKind: 'station' | 'car' | 'home' | 'plane';
  isTrain: boolean;
}

export function resolveTripOriginAnchor(tripDetail: TripDetail, city?: City): TripOriginAnchor {
  const { trip, budgetLines, selectedOutboundTrain } = tripDetail;
  const isJogja = (city?.name || '').toLowerCase().includes('yogya');
  const rawOrigin = trip.gocarOriginLabel || '';
  const [homePart, hubPart] = rawOrigin.includes('||')
    ? rawOrigin.split('||').map((s) => s.trim())
    : [rawOrigin.trim() || 'Rumah', ''];
  const homeLabel = homePart && homePart.toLowerCase() !== 'rumah'
    ? homePart
    : `Rumah (${trip.originCity})`;
  const cityName = city?.name || 'Tujuan';
  const cityCode = city?.code || 'KTA';

  const hasFlight = budgetLines.some((l) => l.isCustom && (l.notes || '').includes('[mode:flight]'));
  const hasFerry = budgetLines.some((l) => l.isCustom && (l.notes || '').includes('[mode:ferry]'));
  const hasShuttle = budgetLines.some((l) => l.isCustom && (l.notes || '').includes('[mode:shuttle]'));
  const hasHomeRental = budgetLines.some((l) => l.isCustom && (l.notes || '').includes('[mode:home_rental]'));
  const hasRoadtrip = budgetLines.some((l) => l.isCustom && (l.notes || '').includes('[mode:roadtrip]'));

  if (trip.useTrain) {
    const stName = city?.stationName || 'Stasiun Tujuan';
    return {
      label: stName,
      shortLabel: isJogja ? 'Stasiun Tugu (YK)' : stName,
      category: 'Titik Awal Kereta',
      legendLabel: 'Stasiun (Titik Awal)',
      subtitle: selectedOutboundTrain
        ? `${selectedOutboundTrain.trainName} (${selectedOutboundTrain.originCode} → ${selectedOutboundTrain.destCode})`
        : 'Titik awal perjalanan saat tiba dengan kereta di kota tujuan.',
      artKind: 'station',
      isTrain: true,
    };
  }

  if (hasFlight || hubPart === 'Bandara') {
    return {
      label: `Bandara Tujuan (${cityName})`,
      shortLabel: `Bandara (${cityCode})`,
      category: 'Titik Awal Pesawat',
      legendLabel: 'Bandara (Titik Awal)',
      subtitle: `Berangkat dari ${homeLabel} menuju bandara tujuan ${cityName}.`,
      artKind: 'plane',
      isTrain: false,
    };
  }

  if (hasFerry || hubPart === 'Pelabuhan') {
    return {
      label: `Pelabuhan Tujuan (${cityName})`,
      shortLabel: `Pelabuhan (${cityCode})`,
      category: 'Titik Awal Kapal / Ferry',
      legendLabel: 'Pelabuhan (Titik Awal)',
      subtitle: `Berangkat dari ${homeLabel} menuju pelabuhan ${cityName}.`,
      artKind: 'station',
      isTrain: false,
    };
  }

  if (hasShuttle || hubPart === 'Pool Travel') {
    return {
      label: `Pool Travel / Bus (${cityName})`,
      shortLabel: `Pool Travel (${cityCode})`,
      category: 'Titik Awal Travel / Bus',
      legendLabel: 'Pool Travel (Titik Awal)',
      subtitle: `Berangkat dari ${homeLabel} dengan Whoosh / Travel / Bus ke ${cityName}.`,
      artKind: 'car',
      isTrain: false,
    };
  }

  if (hasHomeRental || trip.useCarRental || hasRoadtrip) {
    const modeLabel = hasHomeRental
      ? 'Rental dari Rumah'
      : trip.useCarRental
        ? 'Mobil Rental'
        : 'Mobil Pribadi';
    return {
      label: `${homeLabel} → ${cityName} (${modeLabel})`,
      shortLabel: `Berangkat: ${homeLabel}`,
      category: `Titik Awal ${modeLabel}`,
      legendLabel: `${modeLabel} (Titik Awal)`,
      subtitle: `Langsung berangkat dari ${homeLabel} menuju ${cityName} menggunakan ${modeLabel.toLowerCase()}.`,
      artKind: 'car',
      isTrain: false,
    };
  }

  return {
    label: `${homeLabel} → ${cityName}`,
    shortLabel: `Titik Awal · ${homeLabel}`,
    category: 'Titik Awal Perjalanan',
    legendLabel: 'Titik Awal',
    subtitle: `Perjalanan dimulai dari ${homeLabel} menuju ${cityName}.`,
    artKind: 'home',
    isTrain: false,
  };
}

export function formatRp(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return 'Rp' + rounded.toLocaleString('id-ID');
}

export function formatRpShort(value: number): string {
  const n = Math.round(value);
  if (n >= 1_000_000) {
    const jt = n / 1_000_000;
    return `Rp${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')} jt`;
  }
  if (n >= 1_000) {
    return `Rp${Math.round(n / 1_000)} rb`;
  }
  return `Rp${n}`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} mnt`;
  if (m === 0) return `${h} jam`;
  return `${h}j ${m}m`;
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getDayDateLabel(startDate: string, dayNumber: number): string {
  const d = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return `Hari ${dayNumber}`;
  d.setDate(d.getDate() + (dayNumber - 1));
  return d.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  kereta: 'Tiket Kereta API',
  transport: 'GoCar, GrabCar & Rental',
  hotel: 'Hotel & Akomodasi',
  htm: 'Tiket Masuk Wisata (HTM)',
  kuliner: 'Kuliner & Makan Keluarga',
  lainnya: 'Parkir, Oleh-oleh & Lainnya',
};

export const CATEGORY_COLORS: Record<BudgetCategory, string> = {
  kereta: '#563522',
  hotel: '#9a5a2a',
  transport: '#b88628',
  htm: '#3e6247',
  kuliner: '#7d451b',
  lainnya: '#8d7968',
};

export const SLOT_LABELS: Record<string, string> = {
  pagi: 'Pagi',
  siang: 'Siang',
  sore: 'Sore',
  malam: 'Malam',
};

export type LodgingType = 'hotel' | 'glamping' | 'resort' | 'villa' | 'homestay';

export const LODGING_TYPE_LABELS: Record<LodgingType, string> = {
  hotel: 'Hotel',
  glamping: 'Glamping & Cabin',
  resort: 'Resort & Lodge',
  villa: 'Villa & Cottage',
  homestay: 'Homestay / Guesthouse',
};

export function getLodgingType(stay: { name: string; familyHighlights?: string[] }): LodgingType {
  const hay = `${stay.name} ${(stay.familyHighlights || []).join(' ')}`.toLowerCase();
  if (/(glamping|bobocabin|cabin|kabin|bubble|camp|yurt)/.test(hay)) return 'glamping';
  if (/(villa|cottage|bungalow)/.test(hay)) return 'villa';
  if (/(homestay|guesthouse|guest house|rumah joglo)/.test(hay)) return 'homestay';
  if (/(resort|lodge)/.test(hay)) return 'resort';
  return 'hotel';
}

export const ZONE_LABELS: Record<string, string> = {
  pusat: 'Pusat & Keraton',
  timur: 'Timur & Prambanan',
  utara: 'Utara & Merapi',
  barat: 'Barat & Borobudur',
  selatan: 'Selatan & Pesisir',
  ubud: 'Ubud & Tengah',
  kota: 'Kota Malang / Bogor',
  batu: 'Kota Batu',
  bromo: 'Bromo',
  puncak: 'Cisarua & Puncak',
  sentul: 'Sentul & Madang',
  alam: 'Gunung Salak & Ciapus',
};
