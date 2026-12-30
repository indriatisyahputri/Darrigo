import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  getHolidayInfo,
  getHolidaysForMonth,
  getHolidaysForYear,
  isOfficialSkbYear,
} from '../lib/indonesiaHolidays';
import { formatDateId } from '../lib/format';

interface HolidayDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  daysCount?: number;
  className?: string;
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIso(y: number, m0: number, d: number): string {
  return `${y}-${pad2(m0 + 1)}-${pad2(d)}`;
}

function parseIsoDate(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date();
}

export function HolidayDatePicker({
  value,
  onChange,
  daysCount = 1,
  className = '',
}: HolidayDatePickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDateObj = useMemo(() => parseIsoDate(value), [value]);
  const [viewYear, setViewYear] = useState(selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDateObj.getMonth());

  useEffect(() => {
    if (open) {
      const d = parseIsoDate(value);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [open, value]);

  const holidayMap = useMemo(() => getHolidaysForYear(viewYear), [viewYear]);
  const monthHolidays = useMemo(() => getHolidaysForMonth(viewYear, viewMonth), [viewYear, viewMonth]);
  const selectedHoliday = useMemo(() => getHolidayInfo(value), [value]);

  const tripRangeSet = useMemo(() => {
    const set = new Set<string>();
    const start = parseIsoDate(value);
    const total = Math.max(1, daysCount);
    for (let i = 0; i < total; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      set.add(toIso(d.getFullYear(), d.getMonth(), d.getDate()));
    }
    return set;
  }, [value, daysCount]);

  // Build calendar cells (6 rows max, Sunday start)
  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const out: Array<{ iso: string; day: number; inMonth: boolean; dow: number }> = [];
    for (let i = 0; i < firstDay; i++) {
      const d = prevMonthDays - firstDay + 1 + i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      out.push({ iso: toIso(py, pm, d), day: d, inMonth: false, dow: i });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({
        iso: toIso(viewYear, viewMonth, d),
        day: d,
        inMonth: true,
        dow: (firstDay + d - 1) % 7,
      });
    }
    const rem = out.length % 7 === 0 ? 0 : 7 - (out.length % 7);
    for (let d = 1; d <= rem; d++) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      out.push({ iso: toIso(ny, nm, d), day: d, inMonth: false, dow: (firstDay + daysInMonth + d - 1) % 7 });
    }
    return out;
  }, [viewYear, viewMonth]);

  const yearOptions = useMemo(() => {
    const base = new Set<number>();
    for (let y = 2025; y <= 2035; y++) base.add(y);
    base.add(viewYear);
    return Array.from(base).sort((a, b) => a - b);
  }, [viewYear]);

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIso(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const tripHasHolidayOrWeekend = useMemo(() => {
    let foundHoliday: string | null = null;
    let foundWeekend = false;
    tripRangeSet.forEach((iso) => {
      const h = getHolidayInfo(iso);
      if (h && !foundHoliday) foundHoliday = h.name;
      const dow = parseIsoDate(iso).getDay();
      if (dow === 0 || dow === 6) foundWeekend = true;
    });
    return { foundHoliday, foundWeekend };
  }, [tripRangeSet]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border bg-white px-3 py-2 text-left text-sm text-[#172620] transition-colors hover:border-[#1f4739] ${
          selectedHoliday?.kind === 'nasional'
            ? 'border-[#d67a72]'
            : selectedHoliday?.kind === 'cuti'
              ? 'border-[#d9a24c]'
              : 'border-[#ccd3cb]'
        } ${className}`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="num-tabular font-semibold">{formatDateId(value)}</span>
            {selectedHoliday && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  selectedHoliday.kind === 'nasional'
                    ? 'bg-[#fcecec] text-[#b42318]'
                    : 'bg-[#fdf1dc] text-[#9a5a0c]'
                }`}
              >
                {selectedHoliday.kind === 'nasional' ? 'Tanggal Merah' : 'Cuti Bersama'}
              </span>
            )}
          </div>
          {selectedHoliday && (
            <p className="truncate text-[10px] font-medium text-[#b42318]">{selectedHoliday.name}</p>
          )}
        </div>
        <Calendar className="h-4 w-4 shrink-0 text-[#c46b2f]" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[#172620]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pilih tanggal keberangkatan dengan kalender libur nasional"
        >
          <div
            className="ios-safe-bottom max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-t-[28px] border-2 border-[#b3bfb6] bg-[#fffdf8] p-4 shadow-2xl sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#172620]">Pilih Tanggal Berangkat</h3>
                <p className="text-[10px] text-[#5a6b63]">
                  Tanggal merah &amp; cuti bersama Indonesia ditandai
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-full p-1.5 text-[#5d6e66] hover:bg-[#e4ece7]"
                aria-label="Tutup kalender"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Month / Year Navigation */}
            <div className="flex items-center justify-between gap-1.5 pb-2.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#ccd3cb] bg-[#f6f4ec] text-[#1f4739] hover:bg-[#e4ece7]"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="cursor-pointer rounded-full border border-[#ccd3cb] bg-white px-2.5 py-1 text-xs font-bold text-[#172620]"
                  aria-label="Pilih bulan"
                >
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="num-tabular cursor-pointer rounded-full border border-[#ccd3cb] bg-white px-2.5 py-1 text-xs font-bold text-[#172620]"
                  aria-label="Pilih tahun"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#ccd3cb] bg-[#f6f4ec] text-[#1f4739] hover:bg-[#e4ece7]"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 text-center text-[11px] font-bold">
              {WEEKDAYS.map((w, i) => (
                <div
                  key={w}
                  className={`py-1 ${i === 0 ? 'text-[#c0392b]' : i === 6 ? 'text-[#b5632a]' : 'text-[#5a6b63]'}`}
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((cell) => {
                const isSelected = cell.iso === value;
                const inTripRange = tripRangeSet.has(cell.iso) && !isSelected;
                const isToday = cell.iso === todayIso;
                const holiday = holidayMap.get(cell.iso) || getHolidayInfo(cell.iso);
                const isNational = holiday?.kind === 'nasional';
                const isCuti = holiday?.kind === 'cuti';
                const isSunday = cell.dow === 0;
                const isSaturday = cell.dow === 6;

                let styleCls = 'text-[#172620] hover:bg-[#e4ece7]';
                if (!cell.inMonth) {
                  styleCls = 'text-[#a8b3aa] hover:bg-[#f0f2ee]';
                } else if (isSelected) {
                  styleCls = 'bg-[#1f4739] font-extrabold text-white shadow-sm';
                } else if (isNational) {
                  styleCls = 'bg-[#fce8e6] font-extrabold text-[#b42318] ring-1 ring-[#eab4ae] hover:bg-[#f9d7d4]';
                } else if (isCuti) {
                  styleCls = 'bg-[#fdf1dc] font-bold text-[#9a5a0c] ring-1 ring-[#e6cb99] hover:bg-[#fae5c1]';
                } else if (inTripRange) {
                  styleCls = 'bg-[#e3efe9] font-bold text-[#1f4739]';
                } else if (isSunday) {
                  styleCls = 'font-semibold text-[#c0392b] hover:bg-[#fceeee]';
                } else if (isSaturday) {
                  styleCls = 'font-semibold text-[#b5632a] hover:bg-[#faeee3]';
                }

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    title={holiday ? `${holiday.kind === 'nasional' ? 'Libur Nasional' : 'Cuti Bersama'}: ${holiday.name}` : cell.iso}
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                    className={`num-tabular relative flex h-10 cursor-pointer flex-col items-center justify-center rounded-xl text-xs transition-colors ${styleCls} ${
                      isToday && !isSelected ? 'ring-2 ring-[#1f4739]' : ''
                    }`}
                  >
                    <span>{cell.day}</span>
                    {holiday && (
                      <span
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          isSelected
                            ? 'bg-[#f4d5a6]'
                            : isNational
                              ? 'bg-[#c0392b]'
                              : 'bg-[#c97a1d]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Legend */}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#e2e7e1] pt-2.5 text-[10px] font-semibold text-[#4b5d55]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#c0392b]" /> Libur Nasional
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#c97a1d]" /> Cuti Bersama
              </span>
              {daysCount > 1 && (
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#a8cdb9]" /> Rentang {daysCount} Hari
                </span>
              )}
            </div>

            {/* Monthly Holiday List */}
            <div className="mt-2.5 rounded-2xl border border-[#e0e4de] bg-[#f6f4ec] p-2.5">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#5a6b63]">
                Tanggal Merah {MONTH_NAMES[viewMonth]} {viewYear}
              </p>
              {monthHolidays.length === 0 ? (
                <p className="mt-1 text-[11px] italic text-[#5d6e66]">
                  Tidak ada libur nasional tercatat pada bulan ini.
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {monthHolidays.map((h) => {
                    const dayNum = Number(h.date.slice(8, 10));
                    return (
                      <li key={h.date} className="flex items-start gap-2 text-[11px]">
                        <span
                          className={`num-tabular mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                            h.kind === 'nasional'
                              ? 'bg-[#fce8e6] text-[#b42318]'
                              : 'bg-[#fdf1dc] text-[#9a5a0c]'
                          }`}
                        >
                          {dayNum} {MONTH_NAMES[viewMonth].slice(0, 3)}
                        </span>
                        <span className="leading-snug text-[#172620]">
                          <strong>{h.name}</strong>
                          {h.kind === 'cuti' && (
                            <span className="ml-1 text-[10px] text-[#9a5a0c]">(Cuti Bersama)</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!isOfficialSkbYear(viewYear) && (
                <p className="mt-2 border-t border-[#dde3dc] pt-1.5 text-[10px] leading-snug text-[#6a7a72]">
                  * Tahun {viewYear}: menampilkan libur nasional tetap &amp; Paskah/Wafat/Kenaikan. Hari raya Hijriah, Imlek, Nyepi &amp; Waisak menunggu SKB 3 Menteri.
                </p>
              )}
            </div>

            {tripHasHolidayOrWeekend.foundHoliday && (
              <p className="mt-2 rounded-xl bg-[#faeee3] px-2.5 py-1.5 text-[10px] font-semibold text-[#9a4f1c]">
                Liburan Anda menyentuh <strong>{tripHasHolidayOrWeekend.foundHoliday}</strong> — pertimbangkan opsi tarif HTM Weekend.
              </p>
            )}

            {/* Footer actions */}
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                }}
                className="cursor-pointer rounded-full border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-full bg-[#1f4739] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#16342a]"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
