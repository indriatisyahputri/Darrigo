import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Bike,
  Bus,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Fuel,
  MapPin,
  Pencil,
  Plane,
  Plus,
  RotateCcw,
  Ship,
  TrainFront,
  Trash2,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import type {
  BudgetCategory,
  BudgetLine,
  City,
  Destination,
  DiningSpot,
  Hotel,
  TrainTicket,
  TransportOption,
  TripDetail,
  TripSummary,
} from '../lib/types';
import { RealizationPanel } from './RealizationPanel';
import { HolidayDatePicker } from './HolidayDatePicker';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatDateId,
  formatDuration,
  formatRp,
  getDayDateLabel,
  ZONE_LABELS,
} from '../lib/format';

// ===================== STEP 1: PENGATURAN AWAL =====================
export function StepSetup({
  trips,
  cities,
  tripDetail,
  onSelectTrip,
  onOpenNewTrip,
  onDeleteTrip,
  onRequestReset,
  onUpdateTrip,
}: {
  trips: TripSummary[];
  cities: City[];
  tripDetail: TripDetail;
  onSelectTrip: (id: string) => void;
  onOpenNewTrip: () => void;
  onDeleteTrip: (t: TripSummary) => void;
  onRequestReset: () => void;
  onUpdateTrip: (patch: Record<string, unknown>, msg?: string) => Promise<void>;
}) {
  const { trip } = tripDetail;
  const activeCity = cities.find((c) => c.id === trip.cityId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#172620]">Pilih atau Buat Rencana Tour</h2>
        <p className="mt-1 text-sm text-[#5a6b63]">
          Diurutkan otomatis dari tanggal liburan terdekat. Pilih rencana yang ingin diatur, tentukan durasi &amp; peserta.
        </p>
      </div>

      {/* Trip Selector Cards (chronological by departure date) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...trips]
          .sort((a, b) => {
            const da = a.startDate || '9999-12-31';
            const db = b.startDate || '9999-12-31';
            if (da !== db) return da.localeCompare(db);
            return (a.createdAt || '').localeCompare(b.createdAt || '');
          })
          .map((t) => {
          const active = t.id === trip.id;
          return (
            <div
              key={t.id}
              className={`group relative overflow-hidden rounded-lg border transition-colors ${
                active
                  ? 'border-2 border-[#1f4739] bg-[#fffdf8]'
                  : 'border-[#ccd3cb] bg-[#fffdf8] hover:border-[#c46b2f]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTrip(t.id)}
                className="flex w-full cursor-pointer items-center gap-3 p-3 text-left"
              >
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-[#e3e8e2]">
                  <img src={t.cityCover} alt={t.cityName} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#172620]">{t.title}</p>
                  <p className="mt-0.5 text-xs text-[#5a6b63]">
                    {t.originCity} → {t.cityName} · {t.daysCount}H{t.nightsCount}M
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="num-tabular inline-flex items-center gap-1 rounded-full bg-[#e3efe9] px-2 py-0.5 text-[10px] font-bold text-[#1f4739]">
                      <Calendar className="h-2.5 w-2.5" /> {formatDateId(t.startDate)}
                    </span>
                    <span className="num-tabular text-xs font-bold text-[#9a4f1c]">
                      Est. {formatRp(t.totalBudget)}
                    </span>
                  </div>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2b6e52] text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
              {trips.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteTrip(t)}
                  className="cursor-pointer absolute right-2 top-2 rounded bg-[#fffdf8]/90 p-1 text-[#9e2a2b] opacity-0 transition-opacity hover:bg-[#fcecec] group-hover:opacity-100"
                  aria-label={`Hapus ${t.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onOpenNewTrip}
          className="flex min-h-[88px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#9fb0a5] bg-[#f5f2e8] p-4 text-sm font-bold text-[#1f4739] transition-colors hover:border-[#1f4739] hover:bg-[#e4ece7]"
        >
          <Plus className="h-5 w-5" />
          Buat Rencana Kota Lain
        </button>
      </div>

      {/* Simple Trip Settings Form */}
      <div className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#dde3dc] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#172620]">Detail Dasar: {trip.title}</h3>
            <p className="text-xs text-[#5d6e66]">
              Tujuan: {activeCity?.name || trip.cityId} — setiap perubahan langsung memperbarui hitungan otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestReset}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#e7c2c2] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Pilihan (Mulai dari Nol)
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">Nama Rencana Tour</span>
            <input
              type="text"
              defaultValue={trip.title}
              key={`title-${trip.id}`}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== trip.title) onUpdateTrip({ title: v }, 'Nama rencana disimpan.');
              }}
              className="w-full rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-sm text-[#172620]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#3c4e46]">
              <MapPin className="h-3.5 w-3.5 text-[#c46b2f]" /> Kota Asal
            </span>
            <select
              value={trip.originCity}
              onChange={(e) => onUpdateTrip({ originCity: e.target.value }, `Kota asal diubah ke ${e.target.value}.`)}
              className="w-full cursor-pointer rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-sm text-[#172620]"
            >
              {['Jakarta', 'Bandung', 'Surabaya', 'Semarang', 'Solo'].map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#3c4e46]">
              <Calendar className="h-3.5 w-3.5 text-[#c46b2f]" /> Tanggal Berangkat
            </span>
            <HolidayDatePicker
              value={trip.startDate}
              onChange={(nextDate) =>
                onUpdateTrip({ startDate: nextDate }, 'Tanggal keberangkatan diperbarui.')
              }
              daysCount={trip.daysCount}
            />
          </div>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">Jumlah Hari / Malam</span>
            <div className="flex items-center gap-2">
              <select
                value={trip.daysCount}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  onUpdateTrip({ daysCount: d, nightsCount: Math.max(0, d - 1) }, `Durasi diubah menjadi ${d} hari.`);
                }}
                className="num-tabular w-full cursor-pointer rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-sm text-[#172620]"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>
                    {d} Hari {Math.max(0, d - 1)} Malam
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#3c4e46]">
              <Users className="h-3.5 w-3.5 text-[#c46b2f]" /> Jumlah Peserta
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded border border-[#ccd3cb] bg-[#fefdf9] px-2.5 py-1.5">
                <span className="text-xs text-[#5a6b63]">Dewasa</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={trip.adults}
                  onChange={(e) => onUpdateTrip({ adults: Math.max(1, Number(e.target.value) || 1) })}
                  className="num-tabular w-11 bg-transparent text-right text-sm font-bold text-[#172620]"
                />
              </div>
              <div className="flex items-center justify-between rounded border border-[#ccd3cb] bg-[#fefdf9] px-2.5 py-1.5">
                <span className="text-xs text-[#5a6b63]">Anak</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={trip.children}
                  onChange={(e) => onUpdateTrip({ children: Math.max(0, Number(e.target.value) || 0) })}
                  className="num-tabular w-11 bg-transparent text-right text-sm font-bold text-[#172620]"
                />
              </div>
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">Jenis Tarif Wisata (HTM)</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateTrip({ isWeekendPricing: false }, 'Tarif HTM diset Weekday.')}
                className={`cursor-pointer rounded border px-3 py-2 text-xs font-bold transition-colors ${
                  !trip.isWeekendPricing
                    ? 'border-[#1f4739] bg-[#1f4739] text-white'
                    : 'border-[#ccd3cb] bg-white text-[#3c4e46] hover:bg-[#f3f1e9]'
                }`}
              >
                Hari Biasa
              </button>
              <button
                type="button"
                onClick={() => onUpdateTrip({ isWeekendPricing: true }, 'Tarif HTM diset Weekend/Libur.')}
                className={`cursor-pointer rounded border px-3 py-2 text-xs font-bold transition-colors ${
                  trip.isWeekendPricing
                    ? 'border-[#c46b2f] bg-[#c46b2f] text-white'
                    : 'border-[#ccd3cb] bg-white text-[#3c4e46] hover:bg-[#f3f1e9]'
                }`}
              >
                Weekend / Libur
              </button>
            </div>
          </label>

          <label className="block sm:col-span-2 lg:col-span-2">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#3c4e46]">
              <Wallet className="h-3.5 w-3.5 text-[#c46b2f]" /> Target Batas Budget Keluarga (Rp)
            </span>
            <input
              type="number"
              min={0}
              step={500000}
              defaultValue={trip.budgetCap}
              key={`cap-${trip.id}-${trip.budgetCap}`}
              onBlur={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                if (v !== trip.budgetCap) onUpdateTrip({ budgetCap: v }, 'Target budget diperbarui.');
              }}
              className="num-tabular w-full max-w-xs rounded border border-[#ccd3cb] bg-[#fefdf9] px-3 py-2 text-sm font-bold text-[#172620]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

export { StepTransport } from './StepTransport';

// ===================== STEP 6: ESTIMASI BUDGET & JADWAL OTOMATIS =====================
export function StepBudgetSummary({
  tripDetail,
  destinations,
  diningSpots,
  onJumpStep,
  onRequestReset,
  onSaveOverride,
  onResetOverride,
  onAddCustom,
  onUpdateCustom,
  onDeleteCustom,
  onCancelLinkedItem,
  defaultPaidBy,
  onAddExpense,
  onDeleteExpense,
}: {
  tripDetail: TripDetail;
  destinations: Destination[];
  diningSpots: DiningSpot[];
  onJumpStep: (step: number) => void;
  onRequestReset: () => void;
  onSaveOverride: (lineKey: string, unitPrice: number, qty: number) => Promise<void>;
  onResetOverride: (lineKey: string) => Promise<void>;
  onAddCustom: (payload: {
    category: BudgetCategory;
    title: string;
    qty: number;
    unitLabel: string;
    unitPrice: number;
    notes?: string;
  }) => Promise<void>;
  onUpdateCustom: (id: string, patch: { qty?: number; unitPrice?: number }) => Promise<void>;
  onDeleteCustom: (id: string) => Promise<void>;
  onCancelLinkedItem: (line: BudgetLine) => Promise<void>;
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
}) {
  const { trip, budgetLines, budgetSummary, daySummaries, itinerary } = tripDetail;
  const [subTab, setSubTab] = useState<'estimate' | 'realization'>('estimate');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState(0);
  const [draftQty, setDraftQty] = useState(1);

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<BudgetCategory>('lainnya');
  const [newQty, setNewQty] = useState(1);
  const [newPrice, setNewPrice] = useState(100000);

  const groups: { id: string; title: string; icon: typeof Car; cats: BudgetCategory[]; jumpStep: number; jumpLabel: string }[] = [
    { id: 'transport', title: 'Transportasi & Tiket Kereta', icon: TrainFront, cats: ['kereta', 'transport'], jumpStep: 2, jumpLabel: 'Ganti Transport' },
    { id: 'htm', title: 'Destinasi Wisata (HTM)', icon: MapPin, cats: ['htm'], jumpStep: 3, jumpLabel: 'Ubah di Peta Pilihan' },
    { id: 'hotel', title: 'Hotel Keluarga', icon: BedDouble, cats: ['hotel'], jumpStep: 3, jumpLabel: 'Ganti di Peta Pilihan' },
    { id: 'kuliner', title: 'Tempat Makan / Kuliner', icon: Utensils, cats: ['kuliner'], jumpStep: 3, jumpLabel: 'Ubah di Peta Pilihan' },
    { id: 'lainnya', title: 'Parkir, Oleh-oleh & Tambahan', icon: Wallet, cats: ['lainnya'], jumpStep: 4, jumpLabel: 'Tambah Biaya' },
  ];

  const isOver = budgetSummary.overBudgetAmount > 0;
  const budgetPct = trip.budgetCap > 0 ? Math.min(100, Math.round((budgetSummary.total / trip.budgetCap) * 100)) : 0;

  const exportCsv = () => {
    const rows = [
      ['Kategori', 'Item', 'Qty', 'Satuan', 'Harga Satuan', 'Subtotal'].join(','),
      ...budgetLines.map((l) =>
        [CATEGORY_LABELS[l.category], `"${l.title.replace(/"/g, '""')}"`, l.qty, l.unitLabel, l.unitPrice, l.subtotal].join(','),
      ),
      ['TOTAL', `"${trip.title}"`, '', '', '', budgetSummary.total].join(','),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estimasi-budget-${trip.cityId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddCustom({
      category: newCat,
      title: newTitle.trim(),
      qty: newQty,
      unitLabel: 'paket',
      unitPrice: newPrice,
    });
    setNewTitle('');
    setShowAdd(false);
  };

  const actualTotal = (tripDetail.actualExpenses || []).reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-5">
      {/* Compact 2-Tab Bubble Switcher: Estimasi Budget vs Realisasi */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#ccd3cb] bg-[#e9e7de] p-1">
          <button
            type="button"
            onClick={() => setSubTab('estimate')}
            className={`bubble-pill cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold ${
              subTab === 'estimate' ? 'bg-[#1f4739] text-white' : 'text-[#3c4e46] hover:bg-white/70'
            }`}
          >
            Estimasi Budget
          </button>
          <button
            type="button"
            onClick={() => setSubTab('realization')}
            className={`bubble-pill num-tabular cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold ${
              subTab === 'realization' ? 'bg-[#c46b2f] text-white' : 'text-[#3c4e46] hover:bg-white/70'
            }`}
          >
            Realisasi vs Estimasi {actualTotal > 0 ? `(${formatRp(actualTotal)})` : ''}
          </button>
        </div>
      </div>

      {subTab === 'realization' ? (
        <RealizationPanel
          tripDetail={tripDetail}
          defaultPaidBy={defaultPaidBy}
          onAddExpense={onAddExpense}
          onDeleteExpense={onDeleteExpense}
        />
      ) : (
      <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#172620]">Estimasi Pengeluaran Otomatis</h2>
          <p className="mt-1 text-sm text-[#5a6b63]">
            Semua yang Anda pilih sudah dihitung otomatis. Klik <strong>Ganti</strong> untuk memilih ulang di peta, <strong>Edit</strong> untuk ubah harga sendiri, atau <strong>Batal</strong> untuk menghapus dari rencana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRequestReset}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#e7c2c2] bg-[#fffdf8] px-3 py-2 text-xs font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Semua Pilihan
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#ccd3cb] bg-[#fffdf8] px-3.5 py-2 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
          >
            <Download className="h-3.5 w-3.5" /> Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#1f4739] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#16342a]"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Pengeluaran Lain
          </button>
        </div>
      </div>

      {/* Hero Total Strip */}
      <div className="grid gap-4 rounded-lg border-2 border-[#9fb0a5] bg-[#1f4739] p-5 text-[#fffdf8] sm:grid-cols-3">
        <div>
          <span className="text-xs font-medium text-[#cfe0d8]">Total Estimasi Keluarga</span>
          <p className="num-tabular mt-1 text-3xl font-extrabold tracking-tight">
            {formatRp(budgetSummary.total)}
          </p>
          <p className="num-tabular mt-1 text-xs text-[#cfe0d8]">
            {formatRp(budgetSummary.perPerson)} / orang · {trip.adults} dws + {trip.children} anak
          </p>
        </div>
        <div className="sm:border-l sm:border-[#336552] sm:pl-5">
          <span className="text-xs font-medium text-[#cfe0d8]">Target Budget Anda</span>
          <p className="num-tabular mt-1 text-xl font-bold">{formatRp(trip.budgetCap)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#16342a]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${budgetPct}%`,
                backgroundColor: isOver ? '#f08b7d' : '#b7d4a5',
              }}
            />
          </div>
          <p className="num-tabular mt-1 text-xs text-[#cfe0d8]">{budgetPct}% terpakai</p>
        </div>
        <div className="flex flex-col justify-center sm:border-l sm:border-[#336552] sm:pl-5">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${isOver ? 'text-[#f8b4ac]' : 'text-[#cde3be]'}`}>
            {isOver ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {isOver ? 'Melebihi Target' : 'Aman di Bawah Target'}
          </span>
          <p className="num-tabular mt-1 text-2xl font-extrabold">
            {formatRp(isOver ? budgetSummary.overBudgetAmount : budgetSummary.remainingBudget)}
          </p>
          <span className="mt-0.5 text-[11px] text-[#cfe0d8]">
            {isOver ? 'Pertimbangkan ganti hotel/kereta' : 'Sisa cadangan aman'}
          </span>
        </div>
      </div>

      {/* Add custom expense form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="grid gap-3 rounded-lg border border-[#c46b2f] bg-[#fffdf8] p-4 sm:grid-cols-5">
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as BudgetCategory)}
            className="rounded border border-[#ccd3cb] bg-white px-2.5 py-2 text-xs"
          >
            <option value="lainnya">Oleh-oleh / Lainnya</option>
            <option value="transport">Transport</option>
            <option value="kuliner">Makan / Jajan</option>
            <option value="htm">Tiket Wahana</option>
          </select>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Misal: Beli Bakpia / Tol / Obat"
            className="rounded border border-[#ccd3cb] bg-white px-3 py-2 text-xs sm:col-span-2"
            required
          />
          <input
            type="number"
            min={0}
            step={10000}
            value={newPrice}
            onChange={(e) => setNewPrice(Math.max(0, Number(e.target.value) || 0))}
            className="num-tabular rounded border border-[#ccd3cb] bg-white px-3 py-2 text-xs"
            placeholder="Harga"
          />
          <button
            type="submit"
            className="cursor-pointer rounded bg-[#2b6e52] px-3 py-2 text-xs font-bold text-white hover:bg-[#1f533d]"
          >
            + Tambahkan
          </button>
        </form>
      )}

      {/* Breakdown Category Bar */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(CATEGORY_LABELS) as BudgetCategory[]).map((cat) => (
          <div key={cat} className="rounded-md border border-[#ccd3cb] bg-[#fffdf8] p-3">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#5a6b63]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
              {cat.toUpperCase()}
            </span>
            <p className="num-tabular mt-1 text-sm font-extrabold text-[#172620]">
              {formatRp(budgetSummary.byCategory[cat])}
            </p>
          </div>
        ))}
      </div>

      {/* Grouped Editable Lines with Ganti / Edit / Batal */}
      <div className="space-y-4">
        {groups.map((g) => {
          const rows = budgetLines.filter((l) => g.cats.includes(l.category));
          const Icon = g.icon;
          const sub = rows.reduce((s, r) => s + r.subtotal, 0);
          return (
            <section key={g.id} className="overflow-hidden rounded-lg border border-[#ccd3cb] bg-[#fffdf8]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde3dc] bg-[#e9e7de] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#1f4739]" />
                  <h3 className="text-sm font-bold text-[#172620]">{g.title}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num-tabular text-sm font-extrabold text-[#1f4739]">{formatRp(sub)}</span>
                  {g.jumpStep !== 4 && (
                    <button
                      type="button"
                      onClick={() => onJumpStep(g.jumpStep)}
                      className="cursor-pointer inline-flex items-center gap-1 rounded border border-[#9fb0a5] bg-[#fffdf8] px-2.5 py-1 text-[11px] font-bold text-[#1f4739] hover:bg-[#f3f1e9]"
                    >
                      {g.jumpLabel} <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {rows.length === 0 ? (
                <p className="px-4 py-4 text-xs italic text-[#5d6e66]">
                  Belum ada pilihan di bagian ini. Klik &quot;{g.jumpLabel}&quot; untuk menambahkan.
                </p>
              ) : (
                <div className="divide-y divide-[#efe5d6]">
                  {rows.map((l) => {
                    const isEditing = editingKey === l.lineKey;
                    return (
                      <div key={l.lineKey} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold text-[#172620]">{l.title}</span>
                            {l.isEdited && !l.isCustom && (
                              <span className="rounded bg-[#faeee3] px-1.5 py-0.5 text-[10px] font-bold text-[#9a4f1c]">
                                Diedit
                              </span>
                            )}
                          </div>
                          <p className="num-tabular text-xs text-[#5a6b63]">
                            {l.qty} {l.unitLabel} × {formatRp(l.unitPrice)} · {l.subtitle}
                          </p>
                        </div>

                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              step={0.5}
                              value={draftQty}
                              onChange={(e) => setDraftQty(Math.max(0, Number(e.target.value) || 0))}
                              className="num-tabular w-16 rounded border border-[#1f4739] bg-white px-2 py-1 text-xs"
                              aria-label="Ubah jumlah"
                            />
                            <span className="text-xs text-[#5a6b63]">×</span>
                            <input
                              type="number"
                              min={0}
                              step={5000}
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(Math.max(0, Number(e.target.value) || 0))}
                              className="num-tabular w-28 rounded border border-[#1f4739] bg-white px-2 py-1 text-xs"
                              aria-label="Ubah harga satuan"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                if (l.isCustom && l.customItemId) {
                                  await onUpdateCustom(l.customItemId, { qty: draftQty, unitPrice: draftPrice });
                                } else {
                                  await onSaveOverride(l.lineKey, draftPrice, draftQty);
                                }
                                setEditingKey(null);
                              }}
                              className="cursor-pointer rounded bg-[#2b6e52] px-2.5 py-1 text-xs font-bold text-white"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="cursor-pointer rounded border border-[#ccd3cb] px-2 py-1 text-xs"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-end gap-2 self-end sm:self-center">
                            {/* Quick inline -/+ ticket & portion qty bubble stepper (supports 0 = Gratis!) */}
                            {!l.isCustom && (l.category === 'kereta' || l.category === 'htm' || l.category === 'kuliner') && (
                              <div className="inline-flex items-center gap-1 rounded-full border border-[#ccd3cb] bg-[#f6f4ec] px-1.5 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => onSaveOverride(l.lineKey, l.unitPrice, Math.max(0, l.qty - 1))}
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#1f4739] shadow-sm hover:bg-[#e4ece7]"
                                  aria-label={`Kurangi jumlah ${l.title}`}
                                >
                                  −
                                </button>
                                <span className="num-tabular min-w-[2.25rem] text-center text-[11px] font-extrabold text-[#172620]">
                                  {l.qty === 0 ? 'Gratis' : l.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSaveOverride(l.lineKey, l.unitPrice, l.qty + 1)}
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#1f4739] text-xs font-extrabold text-white shadow-sm hover:bg-[#16342a]"
                                  aria-label={`Tambah jumlah ${l.title}`}
                                >
                                  +
                                </button>
                              </div>
                            )}
                            <span className={`num-tabular text-sm font-extrabold ${l.subtotal === 0 ? 'text-[#2b6e52]' : 'text-[#172620]'}`}>
                              {l.subtotal === 0 ? 'Rp0 (Gratis)' : formatRp(l.subtotal)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingKey(l.lineKey);
                                  setDraftPrice(l.unitPrice);
                                  setDraftQty(l.qty);
                                }}
                                className="cursor-pointer rounded border border-[#ccd3cb] px-2 py-1 text-[11px] font-semibold text-[#3c4e46] hover:bg-[#f3f1e9]"
                                title="Edit harga/jumlah"
                              >
                                Edit
                              </button>
                              {!l.isCustom && l.isEdited && (
                                <button
                                  type="button"
                                  onClick={() => onResetOverride(l.lineKey)}
                                  className="cursor-pointer rounded border border-[#ccd3cb] p-1 text-[#9a4f1c] hover:bg-[#faeee3]"
                                  title="Reset ke estimasi awal"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => (l.isCustom && l.customItemId ? onDeleteCustom(l.customItemId) : onCancelLinkedItem(l))}
                                className="cursor-pointer rounded border border-[#e7c2c2] px-2 py-1 text-[11px] font-semibold text-[#9e2a2b] hover:bg-[#fcecec]"
                                title="Batalkan pilihan ini"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* CTA straight to full Door-to-Door Route Schedule (Step 7) */}
      <section className="flex flex-col gap-4 rounded-lg border-2 border-[#2b6e52] bg-[#e3efe9] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-extrabold text-[#172620]">
            Lanjut ke Rute Jadwal Lengkap (Dari Rumah → Pulang)
          </h3>
          <p className="mt-1 text-xs text-[#425344]">
            Lihat jam berangkat dari rumah, estimasi macet ke stasiun, jam tiba kereta, durasi antar destinasi per zona, sampai jam tiba kembali di rumah — lengkap dengan tombol Salin ke WhatsApp &amp; Cetak PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onJumpStep(5)}
          className="cursor-pointer inline-flex shrink-0 items-center justify-center gap-2 rounded bg-[#2b6e52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1f533d]"
        >
          Buka Jadwal Rute Lengkap <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Compact Automatic Daily Route Preview */}
      <section className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#dde3dc] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#172620]">Ringkasan Cepat per Hari</h3>
            <p className="text-xs text-[#5a6b63]">
              Disusun per zona geografis ({formatDateId(trip.startDate)}) supaya perjalanan keluarga nyaman dan tidak sia-sia.
            </p>
          </div>
          <span className="num-tabular text-xs font-semibold text-[#9a4f1c]">
            {itinerary.length} titik / {trip.daysCount} hari
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {daySummaries.map((ds) => {
            const stops = itinerary.filter((i) => i.dayNumber === ds.dayNumber);
            return (
              <div key={ds.dayNumber} className="rounded-md border border-[#ccd3cb] bg-[#f6f4ec] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#1f4739]">Hari {ds.dayNumber}</span>
                  <span className="rounded bg-[#e3efe9] px-2 py-0.5 text-[10px] font-bold text-[#2b6e52]">
                    {ZONE_LABELS[ds.primaryZone] || ds.primaryZone}
                  </span>
                </div>
                <p className="num-tabular mt-0.5 flex items-center gap-1 text-[11px] text-[#5d6e66]">
                  <Clock className="h-3 w-3" /> {getDayDateLabel(trip.startDate, ds.dayNumber)} · ±{formatDuration(ds.totalDurationMin)}
                </p>

                <ul className="mt-3 space-y-1.5 border-t border-[#e5d6c0] pt-2.5">
                  {stops.length === 0 ? (
                    <li className="text-xs italic text-[#5d6e66]">Belum ada destinasi di hari ini.</li>
                  ) : (
                    stops.map((s) => {
                      const d = s.itemType === 'destination' ? destinations.find((x) => x.id === s.refId) : undefined;
                      const dn = s.itemType === 'dining' ? diningSpots.find((x) => x.id === s.refId) : undefined;
                      return (
                        <li key={s.id} className="flex items-start gap-2 text-xs">
                          <span className="num-tabular shrink-0 font-bold text-[#c46b2f]">{s.startTime}</span>
                          <span className="text-[#172620]">
                            {s.title}
                            {d && <span className="ml-1 text-[10px] text-[#5d6e66]">({d.category})</span>}
                            {dn && <span className="ml-1 text-[10px] text-[#9a4f1c]">(makan)</span>}
                          </span>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}
    </div>
  );
}
