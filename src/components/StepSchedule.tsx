import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BedDouble,
  Car,
  Check,
  Clock,
  Coffee,
  Copy,
  Home,
  MapPin,
  Plus,
  Printer,
  Receipt,
  TrainFront,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { BudgetCategory, Destination, DiningSpot, TripDetail } from '../lib/types';
import {
  buildDoorToDoorSchedule,
  encodeCheckoutPrefs,
  getEntryCheckinKey,
  parseCheckoutPrefs,
  type CheckoutPref,
  type TimelineNodeKind,
} from '../lib/routeScheduler';
import { formatDuration, formatRp, ZONE_LABELS } from '../lib/format';

interface StepScheduleProps {
  tripDetail: TripDetail;
  destinations: Destination[];
  diningSpots: DiningSpot[];
  onJumpStep: (step: number) => void;
  onUpdateStop: (itemId: string, patch: { dayNumber?: number; durationMin?: number }) => Promise<void>;
  onMoveStop: (dayNumber: number, itemId: string, dir: -1 | 1) => Promise<void>;
  onDeleteStop: (itemId: string) => Promise<void>;
  onToggleCheckin: (stopKey: string, checked: boolean) => Promise<void>;
  defaultPaidBy: string;
  onAddExpense: (payload: {
    stopKey?: string | null;
    dayNumber: number;
    category: BudgetCategory;
    title: string;
    amount: number;
    notes?: string;
    paidBy?: string;
  }) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onUpdateTripNotes: (notes: string) => Promise<void>;
}

const NODE_STYLE: Record<TimelineNodeKind, { icon: typeof Home; bg: string; fg: string; ring: string }> = {
  home: { icon: Home, bg: '#1f4739', fg: '#fffdf8', ring: '#1f4739' },
  station: { icon: Clock, bg: '#e9e7de', fg: '#1f4739', ring: '#9fb0a5' },
  train: { icon: TrainFront, bg: '#c46b2f', fg: '#fffdf8', ring: '#c46b2f' },
  transit: { icon: Car, bg: '#f3f1e9', fg: '#5d6e66', ring: '#ccd3cb' },
  hotel: { icon: BedDouble, bg: '#b88b2a', fg: '#fffdf8', ring: '#b88b2a' },
  destination: { icon: MapPin, bg: '#2b6e52', fg: '#fffdf8', ring: '#2b6e52' },
  dining: { icon: Utensils, bg: '#9a4f1c', fg: '#fffdf8', ring: '#9a4f1c' },
  rest: { icon: Coffee, bg: '#e8d8c1', fg: '#3c4e46', ring: '#9fb0a5' },
};

export function StepSchedule({
  tripDetail,
  destinations,
  diningSpots,
  onJumpStep,
  onUpdateStop,
  onMoveStop,
  onDeleteStop,
  onToggleCheckin,
  defaultPaidBy,
  onAddExpense,
  onDeleteExpense,
  onUpdateTripNotes,
}: StepScheduleProps) {
  const [homeToStationMin, setHomeToStationMin] = useState(60);
  const [stationBufferMin, setStationBufferMin] = useState(45);
  const [dailyStartTime, setDailyStartTime] = useState('08:00');
  const [copied, setCopied] = useState(false);
  const [expenseFormKey, setExpenseFormKey] = useState<string | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState(0);
  const [expCat, setExpCat] = useState<BudgetCategory>('lainnya');
  const [expSaving, setExpSaving] = useState(false);

  const actualExpenses = tripDetail.actualExpenses || [];
  const totalActual = actualExpenses.reduce((s, e) => s + e.amount, 0);
  const openExpenseForm = (key: string, defaultCat: BudgetCategory, defaultTitle = '') => {
    if (expenseFormKey === key) {
      setExpenseFormKey(null);
      return;
    }
    setExpenseFormKey(key);
    setExpCat(defaultCat);
    setExpTitle(defaultTitle);
    setExpAmount(0);
  };
  const submitInlineExpense = async (stopKey: string | null, dayNumber: number) => {
    if (!expTitle.trim() || expAmount <= 0) return;
    setExpSaving(true);
    try {
      await onAddExpense({
        stopKey,
        dayNumber,
        category: expCat,
        title: expTitle.trim(),
        amount: expAmount,
        paidBy: defaultPaidBy,
      });
      setExpenseFormKey(null);
      setExpTitle('');
      setExpAmount(0);
    } finally {
      setExpSaving(false);
    }
  };

  const schedule = useMemo(
    () =>
      buildDoorToDoorSchedule({
        tripDetail,
        destinations,
        diningSpots,
        homeToStationMin,
        stationBufferMin,
        dailyStartTime,
      }),
    [tripDetail, destinations, diningSpots, homeToStationMin, stationBufferMin, dailyStartTime],
  );

  const checkoutPrefs = useMemo(() => parseCheckoutPrefs(tripDetail.trip.notes), [tripDetail.trip.notes]);
  const setDayCheckoutPref = async (dayNumber: number, next: CheckoutPref) => {
    const updatedPrefs = { ...checkoutPrefs, [dayNumber]: next };
    const nextNotes = encodeCheckoutPrefs(tripDetail.trip.notes || '', updatedPrefs);
    await onUpdateTripNotes(nextNotes);
  };

  const checkedSet = useMemo(() => new Set(tripDetail.checkedStopKeys || []), [tripDetail.checkedStopKeys]);
  const allEntries = useMemo(() => schedule.days.flatMap((d) => d.entries), [schedule.days]);
  const checkedCount = allEntries.filter((e) => checkedSet.has(getEntryCheckinKey(e))).length;
  const totalStops = allEntries.length;
  const progressPct = totalStops > 0 ? Math.round((checkedCount / totalStops) * 100) : 0;

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(schedule.whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = schedule.whatsappText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#172620]">Rute Jadwal Lengkap (Rumah → Wisata → Pulang)</h2>
          <p className="mt-1 text-sm text-[#5a6b63]">
            Dihitung otomatis dari jam kereta, lokasi hotel, dan jarak antar-zona destinasi yang Anda pilih. Semua jam bisa disesuaikan di bawah.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopyWa}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#2b6e52] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1f533d]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Tersalin!' : 'Salin untuk WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#ccd3cb] bg-[#fffdf8] px-3.5 py-2 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak PDF
          </button>
        </div>
      </div>

      {/* Door-to-door headline summary */}
      <div className="grid gap-3 rounded-lg border-2 border-[#9fb0a5] bg-[#1f4739] p-5 text-[#fffdf8] sm:grid-cols-3">
        <div>
          <span className="flex items-center gap-1.5 text-xs text-[#cfe0d8]">
            <Home className="h-3.5 w-3.5" /> Berangkat dari Rumah
          </span>
          <p className="num-tabular mt-1 text-xl font-extrabold">{schedule.homeDepartureLabel}</p>
          <p className="mt-0.5 text-[11px] text-[#cfe0d8]">
            {tripDetail.trip.gocarOriginLabel.includes('||')
              ? `${tripDetail.trip.gocarOriginLabel.split('||')[0]} → ${tripDetail.trip.gocarOriginLabel.split('||')[1]}`
              : `${tripDetail.trip.gocarOriginLabel} → Stasiun`}
          </p>
        </div>
        <div className="sm:border-l sm:border-[#336552] sm:pl-5">
          <span className="flex items-center gap-1.5 text-xs text-[#cfe0d8]">
            <Clock className="h-3.5 w-3.5" /> Estimasi Kembali di Rumah
          </span>
          <p className="num-tabular mt-1 text-xl font-extrabold">{schedule.homeArrivalLabel}</p>
          <p className="mt-0.5 text-[11px] text-[#cfe0d8]">
            Setelah turun kereta &amp; GoCar pulang
          </p>
        </div>
        <div className="sm:border-l sm:border-[#336552] sm:pl-5">
          <span className="text-xs text-[#cfe0d8]">Estimasi Total Budget</span>
          <p className="num-tabular mt-1 text-xl font-extrabold">
            {formatRp(tripDetail.budgetSummary.total)}
          </p>
          <button
            type="button"
            onClick={() => onJumpStep(4)}
            className="mt-0.5 cursor-pointer text-[11px] font-bold text-[#f4d5a6] underline hover:text-white print:hidden"
          >
            Kembali edit budget
          </button>
        </div>
      </div>

      {/* Adjustable realism parameters */}
      <div className="grid gap-3 rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4 sm:grid-cols-3 print:hidden">
        <label className="block">
          <span className="mb-1 block text-xs font-bold text-[#3c4e46]">
            Waktu GoCar Rumah → Stasiun
          </span>
          <select
            value={homeToStationMin}
            onChange={(e) => setHomeToStationMin(Number(e.target.value))}
            className="num-tabular w-full cursor-pointer rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-xs font-bold text-[#172620]"
          >
            <option value={30}>30 menit (dekat stasiun)</option>
            <option value={45}>45 menit (jarak sedang)</option>
            <option value={60}>60 menit (standar kota besar)</option>
            <option value={90}>90 menit (antisipasi macet)</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-[#3c4e46]">
            Waktu Tunggu &amp; Boarding Stasiun
          </span>
          <select
            value={stationBufferMin}
            onChange={(e) => setStationBufferMin(Number(e.target.value))}
            className="num-tabular w-full cursor-pointer rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-xs font-bold text-[#172620]"
          >
            <option value={30}>30 menit (cepat)</option>
            <option value={45}>45 menit (ideal keluarga &amp; anak)</option>
            <option value={60}>60 menit (sangat santai)</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-bold text-[#3c4e46]">
            Jam Mulai Jalan Pagi (Hari 2+)
          </span>
          <select
            value={dailyStartTime}
            onChange={(e) => setDailyStartTime(e.target.value)}
            className="num-tabular w-full cursor-pointer rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-xs font-bold text-[#172620]"
          >
            <option value="07:00">07:00 WIB (bangun pagi / kejar sepi)</option>
            <option value="07:30">07:30 WIB</option>
            <option value="08:00">08:00 WIB (ideal keluarga)</option>
            <option value="08:30">08:30 WIB</option>
            <option value="09:00">09:00 WIB (santai)</option>
          </select>
        </label>
      </div>

      {/* Warnings if any stop is too tight */}
      {schedule.warnings.length > 0 && (
        <div className="space-y-1.5 rounded-lg border border-[#dfb486] bg-[#faeee3] p-4 text-xs text-[#9a4f1c]">
          <p className="flex items-center gap-1.5 font-bold">
            <AlertTriangle className="h-4 w-4" /> Perlu Perhatian pada Jadwal Anda
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {schedule.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Check-in progress strip */}
      {totalStops > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#c3d3b8] bg-[#e7f1ec] px-4 py-3 print:hidden">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#2b4732]">
              <span>Progres Perjalanan — ceklis jika sudah sampai di tempat</span>
              <span className="num-tabular shrink-0">
                {checkedCount} / {totalStops} titik ({progressPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#d2e0ca]">
              <div
                className="h-full rounded-full bg-[#2b6e52] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => onJumpStep(4)}
            className="cursor-pointer inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1f4739] bg-white px-3 py-1.5 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
          >
            <Receipt className="h-3.5 w-3.5" /> Realisasi: {formatRp(totalActual)}
          </button>
          <button
            type="button"
            onClick={() => onJumpStep(6)}
            className="cursor-pointer inline-flex shrink-0 items-center gap-1.5 rounded bg-[#2b6e52] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1f533d]"
          >
            Lihat Peta Akhir <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Day-by-Day Visual Door-to-Door Timeline */}
      {tripDetail.itinerary.length === 0 && !tripDetail.trip.useTrain && (
        <div className="rounded-lg border border-dashed border-[#9fb0a5] bg-[#fffdf8] p-6 text-center">
          <p className="text-sm font-bold text-[#172620]">Jadwal masih kosong — siap diisi dari awal</p>
          <p className="mt-1 text-xs text-[#5a6b63]">
            Pilih transportasi, destinasi di peta wisata, hotel, dan tempat makan terlebih dahulu. Jadwal &amp; budget otomatis tersusun begitu Anda memilih.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => onJumpStep(2)}
              className="cursor-pointer rounded bg-[#1f4739] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#16342a]"
            >
              Pilih Transport
            </button>
            <button
              type="button"
              onClick={() => onJumpStep(3)}
              className="cursor-pointer rounded border border-[#1f4739] bg-white px-3.5 py-2 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
            >
              Buka Peta Wisata
            </button>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {schedule.days.map((day) => {
          const dayExpenses = actualExpenses.filter((e) => e.dayNumber === day.dayNumber);
          const dayEnRoute = dayExpenses.filter((e) => !e.stopKey);
          const dayTotalActual = dayExpenses.reduce((s, e) => s + e.amount, 0);
          const enRouteFormKey = `enroute:${day.dayNumber}`;
          return (
          <section
            key={day.dayNumber}
            className="overflow-hidden rounded-lg border border-[#ccd3cb] bg-[#fffdf8]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde3dc] bg-[#e9e7de] px-5 py-3">
              <div>
                <h3 className="text-base font-extrabold text-[#172620]">
                  Hari {day.dayNumber} — {day.dateLabel}
                </h3>
                <p className="text-xs text-[#5a6b63]">
                  Zona utama: <strong className="text-[#1f4739]">{ZONE_LABELS[day.primaryZone] || day.primaryZone}</strong>
                  {dayTotalActual > 0 && (
                    <span className="num-tabular ml-2 rounded-full bg-[#e3efe9] px-2 py-0.5 text-[10px] font-bold text-[#1f533d]">
                      Realisasi: {formatRp(dayTotalActual)}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="num-tabular hidden text-xs font-semibold text-[#3c4e46] sm:inline">
                  Aktivitas: {formatDuration(day.totalActivityMin)} · Jalan: {formatDuration(day.totalTransitMin)}
                </span>
                <button
                  type="button"
                  onClick={() => openExpenseForm(enRouteFormKey, 'lainnya', '')}
                  className="bubble-pill inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#c46b2f] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#9a4f1c] print:hidden"
                >
                  <Plus className="h-3 w-3" /> Belanja di Jalan
                </button>
              </div>
            </div>

            {/* Checkout Timing Switcher (for switching-hotel days & return day) */}
            {day.needsCheckoutChoice && day.morningHotelName && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde3dc] bg-[#f9f4e7] px-4 py-2.5 text-xs print:hidden">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-bold text-[#5a410b]">
                    <BedDouble className="h-3.5 w-3.5" />
                    Check-out <span className="max-w-[160px] truncate">{day.morningHotelName}</span>:
                  </span>
                  <div className="inline-flex rounded-full border border-[#cbb06c] bg-[#fffdf8] p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() =>
                        setDayCheckoutPref(day.dayNumber, {
                          mode: 'morning',
                          deadline: day.checkoutDeadline || '12:00',
                        })
                      }
                      className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                        day.checkoutMode !== 'return'
                          ? 'bg-[#1f4739] text-white'
                          : 'text-[#3c4e46] hover:bg-[#f3f1e9]'
                      }`}
                    >
                      Check-out pagi
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDayCheckoutPref(day.dayNumber, {
                          mode: 'return',
                          deadline: day.checkoutDeadline || '12:00',
                        })
                      }
                      className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                        day.checkoutMode === 'return'
                          ? 'bg-[#c46b2f] text-white'
                          : 'text-[#3c4e46] hover:bg-[#f3f1e9]'
                      }`}
                    >
                      Wisata pagi dulu → balik CO
                    </button>
                  </div>
                </div>

                {day.checkoutMode === 'return' && (
                  <label className="inline-flex items-center gap-1.5 font-bold text-[#5a410b]">
                    <span>Batas:</span>
                    <select
                      value={day.checkoutDeadline || '12:00'}
                      onChange={(e) =>
                        setDayCheckoutPref(day.dayNumber, {
                          mode: 'return',
                          deadline: e.target.value,
                        })
                      }
                      className="num-tabular cursor-pointer rounded-full border border-[#cbb06c] bg-[#fffdf8] px-2.5 py-1 text-[16px] font-bold text-[#172620] sm:text-xs"
                    >
                      <option value="11:00">11:00 WIB</option>
                      <option value="11:30">11:30 WIB</option>
                      <option value="12:00">12:00 WIB</option>
                      <option value="13:00">13:00 WIB</option>
                      <option value="14:00">14:00 WIB</option>
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Quick En-Route Expense Form for this Day */}
            {expenseFormKey === enRouteFormKey && (
              <div className="border-b border-[#dde3dc] bg-[#faeee3]/75 px-4 py-3 print:hidden">
                <p className="mb-2 text-[11px] font-bold text-[#9a4f1c]">
                  Catat belanja spontan / di perjalanan (Hari {day.dayNumber})
                </p>
                <div className="flex flex-wrap gap-1.5 pb-2">
                  {[
                    ['Jajan / Kopi', 'kuliner'],
                    ['Parkir / Tol', 'transport'],
                    ['Oleh-oleh', 'lainnya'],
                    ['Obat / Air', 'lainnya'],
                  ].map(([lbl, cat]) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => {
                        setExpTitle(lbl);
                        setExpCat(cat as BudgetCategory);
                      }}
                      className="cursor-pointer rounded-full border border-[#cbb06c] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#5a410b]"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-4">
                  <input
                    type="text"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    placeholder="Beli apa?"
                    className="rounded-2xl border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={expAmount || ''}
                    onChange={(e) => setExpAmount(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="Nominal Rp"
                    className="num-tabular rounded-2xl border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    disabled={expSaving || !expTitle.trim() || expAmount <= 0}
                    onClick={() => void submitInlineExpense(null, day.dayNumber)}
                    className="cursor-pointer rounded-full bg-[#1f4739] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {expSaving ? '...' : 'Simpan'}
                  </button>
                </div>
              </div>
            )}

            {/* Recorded en-route expenses for this day */}
            {dayEnRoute.length > 0 && (
              <div className="border-b border-[#dde3dc] bg-[#f9f1de]/55 px-4 py-2.5">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#5a410b]">
                  Belanja di Perjalanan Hari {day.dayNumber}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {dayEnRoute.map((exp) => (
                    <span
                      key={exp.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#cbb06c] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#172620]"
                    >
                      <Receipt className="h-3 w-3 text-[#c46b2f]" />
                      {exp.title}: <strong className="num-tabular">{formatRp(exp.amount)}</strong>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        className="cursor-pointer font-bold text-[#9e2a2b] print:hidden"
                        aria-label={`Hapus ${exp.title}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="p-5">
              <div className="relative space-y-1">
                {day.entries.map((entry, idx) => {
                  const st = NODE_STYLE[entry.kind];
                  const Icon = st.icon;
                  const isLast = idx === day.entries.length - 1;
                  const stopKey = getEntryCheckinKey(entry);
                  const isChecked = checkedSet.has(stopKey);
                  return (
                    <div key={entry.id}>
                      {/* Transit connector pill between stops */}
                      {entry.transitLabel && idx > 0 && (
                        <div
                          className={`mb-2 ml-4 flex items-center gap-2 border-l-2 py-1 pl-6 text-[11px] font-semibold ${
                            isChecked
                              ? 'border-[#2b6e52] text-[#2b6e52]'
                              : 'border-dashed border-[#ccd3cb] text-[#9a4f1c]'
                          }`}
                        >
                          <Car className="h-3.5 w-3.5 shrink-0" />
                          <span>{entry.transitLabel}</span>
                        </div>
                      )}

                      <div className="relative flex gap-4 pb-3">
                        {/* Vertical line */}
                        {!isLast && (
                          <span
                            className={`absolute left-4 top-8 bottom-0 w-0.5 ${isChecked ? 'bg-[#8fb084]' : 'bg-[#d8dfd8]'}`}
                            aria-hidden="true"
                          />
                        )}

                        {/* Icon circle */}
                        <div
                          className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-2"
                          style={{
                            backgroundColor: isChecked ? '#2b6e52' : st.bg,
                            color: isChecked ? '#fffdf8' : st.fg,
                            borderColor: isChecked ? '#2b6e52' : st.ring,
                          }}
                        >
                          {isChecked ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                        </div>

                        {/* Body */}
                        <div
                          className={`flex min-w-0 flex-1 flex-col gap-1.5 rounded-md border p-3 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                            isChecked
                              ? 'border-[#9fb592] bg-[#e7f1ec]'
                              : 'border-[#dfe4dd] bg-[#f6f4ec]'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`num-tabular rounded px-2 py-0.5 text-[11px] font-bold text-[#fffdf8] ${
                                  isChecked ? 'bg-[#2b6e52]' : 'bg-[#1f4739]'
                                }`}
                              >
                                {entry.endClock && entry.endClock !== entry.startClock
                                  ? `${entry.startClock} – ${entry.endClock} WIB`
                                  : `${entry.startClock} WIB`}
                              </span>
                              {entry.durationMin > 0 && (
                                <span className="num-tabular text-[11px] font-semibold text-[#5d6e66]">
                                  ({formatDuration(entry.durationMin)})
                                </span>
                              )}
                              {entry.dayOffsetLabel && (
                                <span className="rounded bg-[#faeee3] px-1.5 py-0.5 text-[10px] font-bold text-[#9a4f1c]">
                                  {entry.dayOffsetLabel}
                                </span>
                              )}
                              {isChecked && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#dce9d5] px-1.5 py-0.5 text-[10px] font-bold text-[#2b4732]">
                                  <Check className="h-3 w-3" /> Sudah sampai
                                </span>
                              )}
                            </div>

                            <div className="mt-1.5 flex items-start gap-2.5">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                aria-label={isChecked ? `Batalkan tanda sampai di ${entry.title}` : `Tandai sudah sampai di ${entry.title}`}
                                onClick={() => onToggleCheckin(stopKey, !isChecked)}
                                className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border-2 transition-colors print:hidden ${
                                  isChecked
                                    ? 'border-[#2b6e52] bg-[#2b6e52] text-white'
                                    : 'border-[#9a7e63] bg-white hover:border-[#2b6e52]'
                                }`}
                              >
                                {isChecked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                              </button>
                              <div className="min-w-0">
                                <h4
                                  className={`text-sm font-bold ${
                                    isChecked ? 'text-[#2b4732]' : 'text-[#172620]'
                                  }`}
                                >
                                  {entry.title}
                                </h4>
                                <p className="mt-0.5 text-xs leading-relaxed text-[#3c4e46]">{entry.subtitle}</p>
                              </div>
                            </div>

                            {entry.warning && (
                              <p className="mt-2 flex items-start gap-1.5 rounded bg-[#fcecec] px-2.5 py-1.5 text-[11px] font-medium text-[#9e2a2b]">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>{entry.warning}</span>
                              </p>
                            )}

                            {/* Actual Expenses ("Realisasi") at this exact stop */}
                            {(() => {
                              const stopExpenses = actualExpenses.filter((e) => e.stopKey === stopKey);
                              const stopSum = stopExpenses.reduce((s, e) => s + e.amount, 0);
                              const defaultStopCat: BudgetCategory =
                                entry.kind === 'destination'
                                  ? 'htm'
                                  : entry.kind === 'dining'
                                    ? 'kuliner'
                                    : entry.kind === 'hotel'
                                      ? 'hotel'
                                      : entry.kind === 'train'
                                        ? 'kereta'
                                        : 'transport';
                              return (
                                <div className="mt-2 space-y-1.5 print:hidden">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openExpenseForm(stopKey, defaultStopCat, '')}
                                      className={`bubble-pill inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                        stopSum > 0
                                          ? 'bg-[#e3efe9] text-[#1f533d] ring-1 ring-[#9fb592]'
                                          : 'border border-[#ccd3cb] bg-white text-[#3c4e46] hover:bg-[#e4ece7]'
                                      }`}
                                    >
                                      <Receipt className="h-3 w-3" />
                                      {stopSum > 0 ? `Realisasi: ${formatRp(stopSum)} (+)` : '+ Catat Belanja'}
                                    </button>
                                    {stopExpenses.map((exp) => (
                                      <span
                                        key={exp.id}
                                        className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#172620] ring-1 ring-[#dde3dc]"
                                      >
                                        {exp.title}: <strong className="num-tabular">{formatRp(exp.amount)}</strong>
                                        <button
                                          type="button"
                                          onClick={() => onDeleteExpense(exp.id)}
                                          className="cursor-pointer font-bold text-[#9e2a2b]"
                                          aria-label={`Hapus ${exp.title}`}
                                        >
                                          ×
                                        </button>
                                      </span>
                                    ))}
                                  </div>

                                  {expenseFormKey === stopKey && (
                                    <div className="rounded-2xl border border-[#b3bfb6] bg-white p-2.5 space-y-2">
                                      <div className="flex flex-wrap gap-1">
                                        {[
                                          ['Tiket / HTM', 'htm'],
                                          ['Makan / Jajan', 'kuliner'],
                                          ['Parkir', 'transport'],
                                          ['Oleh-oleh', 'lainnya'],
                                        ].map(([lbl, cat]) => (
                                          <button
                                            key={lbl}
                                            type="button"
                                            onClick={() => {
                                              setExpTitle(lbl);
                                              setExpCat(cat as BudgetCategory);
                                            }}
                                            className="cursor-pointer rounded-full bg-[#f6f4ec] px-2 py-0.5 text-[10px] font-bold text-[#3c4e46] hover:bg-[#e4ece7]"
                                          >
                                            {lbl}
                                          </button>
                                        ))}
                                      </div>
                                      <div className="grid gap-1.5 sm:grid-cols-4">
                                        <input
                                          type="text"
                                          value={expTitle}
                                          onChange={(e) => setExpTitle(e.target.value)}
                                          placeholder="Beli / bayar apa?"
                                          className="rounded-2xl border border-[#ccd3cb] px-2.5 py-1 text-xs sm:col-span-2"
                                        />
                                        <input
                                          type="number"
                                          min={0}
                                          step={5000}
                                          value={expAmount || ''}
                                          onChange={(e) => setExpAmount(Math.max(0, Number(e.target.value) || 0))}
                                          placeholder="Rp"
                                          className="num-tabular rounded-2xl border border-[#ccd3cb] px-2.5 py-1 text-xs font-bold"
                                        />
                                        <button
                                          type="button"
                                          disabled={expSaving || !expTitle.trim() || expAmount <= 0}
                                          onClick={() => void submitInlineExpense(stopKey, day.dayNumber)}
                                          className="cursor-pointer rounded-full bg-[#1f4739] px-2.5 py-1 text-xs font-bold text-white disabled:opacity-50"
                                        >
                                          {expSaving ? '...' : 'Simpan'}
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {/* Inline edit controls — changing schedule automatically updates budget! */}
                            {entry.itineraryItemId && entry.dayNumber !== undefined && (() => {
                              const editableInDay = day.entries.filter((x) => x.itineraryItemId);
                              const editIdx = editableInDay.findIndex((x) => x.itineraryItemId === entry.itineraryItemId);
                              return (
                                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#dde3dc] pt-2 print:hidden">
                                  <label className="flex items-center gap-1 text-[11px] text-[#5a6b63]">
                                    <span>Hari:</span>
                                    <select
                                      value={entry.dayNumber}
                                      onChange={(e) =>
                                        onUpdateStop(entry.itineraryItemId!, { dayNumber: Number(e.target.value) })
                                      }
                                      className="cursor-pointer rounded border border-[#ccd3cb] bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#172620]"
                                    >
                                      {Array.from({ length: tripDetail.trip.daysCount }, (_, i) => i + 1).map((d) => (
                                        <option key={d} value={d}>
                                          Hari {d}
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <label className="flex items-center gap-1 text-[11px] text-[#5a6b63]">
                                    <span>Durasi:</span>
                                    <select
                                      value={entry.durationMin}
                                      onChange={(e) =>
                                        onUpdateStop(entry.itineraryItemId!, { durationMin: Number(e.target.value) })
                                      }
                                      className="num-tabular cursor-pointer rounded border border-[#ccd3cb] bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#172620]"
                                    >
                                      {[30, 45, 60, 75, 90, 120, 150, 180, 240].map((m) => (
                                        <option key={m} value={m}>
                                          {formatDuration(m)}
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <div className="ml-auto flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={editIdx <= 0}
                                      onClick={() => onMoveStop(entry.dayNumber!, entry.itineraryItemId!, -1)}
                                      className="cursor-pointer rounded border border-[#ccd3cb] bg-white p-1 text-[#3c4e46] hover:bg-[#e4ece7] disabled:opacity-35"
                                      title="Geser lebih awal"
                                      aria-label={`Geser ${entry.title} ke atas`}
                                    >
                                      <ArrowUp className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={editIdx === -1 || editIdx >= editableInDay.length - 1}
                                      onClick={() => onMoveStop(entry.dayNumber!, entry.itineraryItemId!, 1)}
                                      className="cursor-pointer rounded border border-[#ccd3cb] bg-white p-1 text-[#3c4e46] hover:bg-[#e4ece7] disabled:opacity-35"
                                      title="Geser lebih akhir"
                                      aria-label={`Geser ${entry.title} ke bawah`}
                                    >
                                      <ArrowDown className="h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteStop(entry.itineraryItemId!)}
                                      className="ml-1 cursor-pointer inline-flex items-center gap-1 rounded border border-[#e7c2c2] bg-white px-2 py-0.5 text-[11px] font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
                                      title="Batalkan & hapus dari budget"
                                    >
                                      <Trash2 className="h-3 w-3" /> Hapus
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {entry.imageUrl && (
                            <div className="h-16 w-24 shrink-0 overflow-hidden rounded bg-[#e3e8e2]">
                              <img src={entry.imageUrl} alt={entry.title} className="h-full w-full object-cover" loading="lazy" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
          );
        })}
      </div>

      {/* Quick shortcut footer to tweak selections */}
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-lg border border-[#ccd3cb] bg-[#e9e7de] p-4 text-xs print:hidden">
        <span className="font-semibold text-[#3c4e46]">Ingin ubah jadwal?</span>
        <button
          type="button"
          onClick={() => onJumpStep(2)}
          className="cursor-pointer inline-flex items-center gap-1 rounded bg-[#fffdf8] px-3 py-1.5 font-bold text-[#1f4739] hover:bg-white"
        >
          Ganti Jam Kereta <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onJumpStep(3)}
          className="cursor-pointer inline-flex items-center gap-1 rounded bg-[#fffdf8] px-3 py-1.5 font-bold text-[#1f4739] hover:bg-white"
        >
          Ubah di Peta Pilihan <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onJumpStep(6)}
          className="cursor-pointer inline-flex items-center gap-1 rounded bg-[#2b6e52] px-3 py-1.5 font-bold text-white hover:bg-[#1f533d]"
        >
          Lihat Peta Akhir <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
