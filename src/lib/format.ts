import type { BudgetCategory } from './types';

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

export const ZONE_LABELS: Record<string, string> = {
  pusat: 'Pusat & Keraton',
  timur: 'Timur & Prambanan',
  utara: 'Utara & Merapi',
  barat: 'Barat & Borobudur',
  selatan: 'Selatan & Pesisir',
  ubud: 'Ubud & Tengah',
  kota: 'Kota Malang',
  batu: 'Kota Batu',
  bromo: 'Bromo',
};
