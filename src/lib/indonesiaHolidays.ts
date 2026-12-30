/**
 * Indonesian National Holidays & Cuti Bersama calendar helper.
 * - 2026: Official SKB 3 Menteri (No. 1497/2025, No. 2/2025, No. 5/2025)
 * - 2027: Official SKB 3 Menteri (No. 1205/2026, No. 3/2026, No. 2/2026)
 * - Other years (2025, 2028+): exact fixed national holidays + Gregorian Computus for
 *   Wafat Yesus Kristus, Paskah, and Kenaikan Yesus Kristus.
 */

export type HolidayKind = 'nasional' | 'cuti';

export interface HolidayEntry {
  date: string; // YYYY-MM-DD
  name: string;
  kind: HolidayKind;
}

const OFFICIAL_HOLIDAYS: Record<string, { name: string; kind: HolidayKind }> = {
  // ===== 2026 — Libur Nasional =====
  '2026-01-01': { name: 'Tahun Baru 2026 Masehi', kind: 'nasional' },
  '2026-01-16': { name: 'Isra Mikraj Nabi Muhammad SAW', kind: 'nasional' },
  '2026-02-17': { name: 'Tahun Baru Imlek 2577 Kongzili', kind: 'nasional' },
  '2026-03-19': { name: 'Hari Suci Nyepi (Saka 1948)', kind: 'nasional' },
  '2026-03-21': { name: 'Hari Raya Idulfitri 1447 H', kind: 'nasional' },
  '2026-03-22': { name: 'Hari Raya Idulfitri 1447 H (Hari ke-2)', kind: 'nasional' },
  '2026-04-03': { name: 'Wafat Yesus Kristus', kind: 'nasional' },
  '2026-04-05': { name: 'Kebangkitan Yesus Kristus (Paskah)', kind: 'nasional' },
  '2026-05-01': { name: 'Hari Buruh Internasional', kind: 'nasional' },
  '2026-05-14': { name: 'Kenaikan Yesus Kristus', kind: 'nasional' },
  '2026-05-27': { name: 'Hari Raya Iduladha 1447 H', kind: 'nasional' },
  '2026-05-31': { name: 'Hari Raya Waisak 2570 BE', kind: 'nasional' },
  '2026-06-01': { name: 'Hari Lahir Pancasila', kind: 'nasional' },
  '2026-06-16': { name: 'Tahun Baru Islam 1448 H', kind: 'nasional' },
  '2026-08-17': { name: 'Proklamasi Kemerdekaan RI', kind: 'nasional' },
  '2026-08-25': { name: 'Maulid Nabi Muhammad SAW', kind: 'nasional' },
  '2026-12-25': { name: 'Hari Raya Natal', kind: 'nasional' },
  // 2026 — Cuti Bersama
  '2026-02-16': { name: 'Cuti Bersama Tahun Baru Imlek', kind: 'cuti' },
  '2026-03-18': { name: 'Cuti Bersama Hari Suci Nyepi', kind: 'cuti' },
  '2026-03-23': { name: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti' },
  '2026-03-24': { name: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti' },
  '2026-03-25': { name: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti' },
  '2026-03-30': { name: 'Cuti Bersama Idulfitri 1447 H', kind: 'cuti' },
  '2026-05-15': { name: 'Cuti Bersama Kenaikan Yesus Kristus', kind: 'cuti' },
  '2026-05-26': { name: 'Cuti Bersama Iduladha 1447 H', kind: 'cuti' },
  '2026-12-24': { name: 'Cuti Bersama Hari Raya Natal', kind: 'cuti' },

  // ===== 2027 — Libur Nasional =====
  '2027-01-01': { name: 'Tahun Baru 2027 Masehi', kind: 'nasional' },
  '2027-01-05': { name: 'Isra Mikraj Nabi Muhammad SAW 1448 H', kind: 'nasional' },
  '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', kind: 'nasional' },
  '2027-03-08': { name: 'Hari Suci Nyepi (Saka 1949)', kind: 'nasional' },
  '2027-03-10': { name: 'Hari Raya Idulfitri 1448 H', kind: 'nasional' },
  '2027-03-11': { name: 'Hari Raya Idulfitri 1448 H (Hari ke-2)', kind: 'nasional' },
  '2027-03-26': { name: 'Wafat Yesus Kristus', kind: 'nasional' },
  '2027-03-28': { name: 'Kebangkitan Yesus Kristus (Paskah)', kind: 'nasional' },
  '2027-05-01': { name: 'Hari Buruh Internasional', kind: 'nasional' },
  '2027-05-06': { name: 'Kenaikan Yesus Kristus', kind: 'nasional' },
  '2027-05-17': { name: 'Hari Raya Iduladha 1448 H', kind: 'nasional' },
  '2027-05-20': { name: 'Hari Raya Waisak 2571 BE', kind: 'nasional' },
  '2027-06-01': { name: 'Hari Lahir Pancasila', kind: 'nasional' },
  '2027-06-06': { name: 'Tahun Baru Islam 1449 H', kind: 'nasional' },
  '2027-08-15': { name: 'Maulid Nabi Muhammad SAW', kind: 'nasional' },
  '2027-08-17': { name: 'Proklamasi Kemerdekaan RI', kind: 'nasional' },
  '2027-12-25': { name: 'Hari Raya Natal', kind: 'nasional' },
  '2027-12-26': { name: 'Isra Mikraj Nabi Muhammad SAW 1449 H', kind: 'nasional' },
  // 2027 — Cuti Bersama
  '2027-02-05': { name: 'Cuti Bersama Tahun Baru Imlek', kind: 'cuti' },
  '2027-03-09': { name: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti' },
  '2027-03-12': { name: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti' },
  '2027-03-15': { name: 'Cuti Bersama Idulfitri 1448 H', kind: 'cuti' },
  '2027-03-25': { name: 'Cuti Bersama Wafat Yesus Kristus', kind: 'cuti' },
  '2027-05-18': { name: 'Cuti Bersama Iduladha 1448 H', kind: 'cuti' },
  '2027-05-19': { name: 'Cuti Bersama Hari Raya Waisak', kind: 'cuti' },
  '2027-12-24': { name: 'Cuti Bersama Hari Raya Natal', kind: 'cuti' },
};

const OFFICIAL_YEARS = new Set([2026, 2027]);

const FIXED_HOLIDAYS: Array<[string, string]> = [
  ['01-01', 'Tahun Baru Masehi'],
  ['05-01', 'Hari Buruh Internasional'],
  ['06-01', 'Hari Lahir Pancasila'],
  ['08-17', 'Proklamasi Kemerdekaan RI'],
  ['12-25', 'Hari Raya Natal'],
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** Anonymous Gregorian Computus — exact Easter Sunday for any Gregorian year. */
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Mar, 4=Apr
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const yearCache = new Map<number, Map<string, HolidayEntry>>();

export function getHolidaysForYear(year: number): Map<string, HolidayEntry> {
  const cached = yearCache.get(year);
  if (cached) return cached;

  const map = new Map<string, HolidayEntry>();
  if (OFFICIAL_YEARS.has(year)) {
    for (const [date, info] of Object.entries(OFFICIAL_HOLIDAYS)) {
      if (date.startsWith(`${year}-`)) {
        map.set(date, { date, name: info.name, kind: info.kind });
      }
    }
  } else {
    // Fixed national holidays
    for (const [mmdd, name] of FIXED_HOLIDAYS) {
      const date = `${year}-${mmdd}`;
      map.set(date, { date, name, kind: 'nasional' });
    }
    // Christian movable holidays (exact astronomical Computus)
    const easter = getEasterSunday(year);
    const goodFriday = new Date(easter);
    goodFriday.setDate(easter.getDate() - 2);
    const ascension = new Date(easter);
    ascension.setDate(easter.getDate() + 39);
    map.set(toIsoDate(goodFriday), {
      date: toIsoDate(goodFriday),
      name: 'Wafat Yesus Kristus',
      kind: 'nasional',
    });
    map.set(toIsoDate(easter), {
      date: toIsoDate(easter),
      name: 'Kebangkitan Yesus Kristus (Paskah)',
      kind: 'nasional',
    });
    map.set(toIsoDate(ascension), {
      date: toIsoDate(ascension),
      name: 'Kenaikan Yesus Kristus',
      kind: 'nasional',
    });
  }

  yearCache.set(year, map);
  return map;
}

export function isOfficialSkbYear(year: number): boolean {
  return OFFICIAL_YEARS.has(year);
}

export function getHolidayInfo(isoDate: string): HolidayEntry | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const year = Number(isoDate.slice(0, 4));
  return getHolidaysForYear(year).get(isoDate) || null;
}

export function getHolidaysForMonth(year: number, monthIndex0: number): HolidayEntry[] {
  const prefix = `${year}-${pad2(monthIndex0 + 1)}-`;
  return Array.from(getHolidaysForYear(year).values())
    .filter((h) => h.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date));
}
