import { useState, type FormEvent } from 'react';
import {
  Bike,
  Bus,
  Car,
  CheckCircle2,
  ExternalLink,
  Fuel,
  Navigation,
  Pencil,
  Plane,
  Plus,
  Ship,
  TrainFront,
  Trash2,
} from 'lucide-react';
import type { BudgetCategory, TrainTicket, TransportOption, TripDetail } from '../lib/types';
import { formatDuration, formatRp } from '../lib/format';

export function parseOriginHub(raw: string | undefined): { home: string; hub: string } {
  if (!raw) return { home: 'Rumah', hub: 'Stasiun' };
  if (!raw.includes('||')) return { home: raw.trim() || 'Rumah', hub: 'Stasiun' };
  const [home, hub] = raw.split('||').map((s) => s.trim());
  return { home: home || 'Rumah', hub: hub || 'Stasiun' };
}

const HUB_OPTIONS = ['Stasiun', 'Bandara', 'Pool Travel', 'Pelabuhan'] as const;

interface CustomModeDef {
  tag: string;
  label: string;
  title: string;
  desc: string;
  icon: typeof Plane;
  defaultTitle: (originCity: string) => string;
  defaultQty: (totalPeople: number, daysCount: number) => number;
  defaultUnit: string;
  defaultPrice: number;
  placeholder: string;
  hint: string;
}

const CHAPTER_2_MODES: CustomModeDef[] = [
  {
    tag: '[mode:flight]',
    label: 'Pesawat',
    title: 'Tiket Pesawat (Berangkat / PP)',
    desc: 'Cocok untuk Bali, Lombok, Labuan Bajo, Medan, atau luar pulau',
    icon: Plane,
    defaultTitle: (origin) => `Tiket Pesawat ${origin} ↔ Tujuan`,
    defaultQty: (ppl) => ppl * 2,
    defaultUnit: 'tiket',
    defaultPrice: 850000,
    placeholder: 'Misal: Citilink / Garuda / Lion Air',
    hint: 'Untuk PP isi jumlah ×2 (mis. 2 orang PP = 4 tiket). Bayi <2 thn cukup atur sesuai harga infant.',
  },
  {
    tag: '[mode:shuttle]',
    label: 'Whoosh / Travel / Bus',
    title: 'Whoosh / Travel / Shuttle / Bus',
    desc: 'Untuk Bandung, Semarang, Solo, Malang, atau kota terdekat',
    icon: Bus,
    defaultTitle: (origin) => `Travel / Whoosh ${origin} ↔ Tujuan`,
    defaultQty: (ppl) => ppl * 2,
    defaultUnit: 'kursi',
    defaultPrice: 180000,
    placeholder: 'Misal: Whoosh / Cititrans / Rosalia Indah',
    hint: 'Kurangi jumlah kursi jika anak balita dipangku gratis.',
  },
  {
    tag: '[mode:home_rental]',
    label: 'Rental dari Rumah',
    title: 'Sewa Mobil dari Rumah (PP + Keliling Kota)',
    desc: 'Sewa mobil di kota asal dan dipakai langsung sampai lokasi liburan & pulang',
    icon: Car,
    defaultTitle: (origin) => `Rental Mobil dari Rumah (${origin} ↔ Tujuan)`,
    defaultQty: (_ppl, days) => Math.max(1, days),
    defaultUnit: 'hari',
    defaultPrice: 350000,
    placeholder: 'Misal: Avanza / Xpander lepas kunci 24 jam',
    hint: 'Sudah mencakup mobil keliling di kota tujuan (tidak perlu sewa lagi di Babak 3).',
  },
  {
    tag: '[mode:roadtrip]',
    label: 'Mobil Pribadi (BBM & Tol)',
    title: 'Bensin + Tol + E-Toll (Road Trip)',
    desc: 'Tambahkan untuk perjalanan darat memakai mobil pribadi atau rental lepas kunci',
    icon: Fuel,
    defaultTitle: (origin) => `BBM & Tol Perjalanan (${origin} ↔ Tujuan)`,
    defaultQty: () => 2,
    defaultUnit: 'arah',
    defaultPrice: 350000,
    placeholder: 'Misal: Pertamax + Tol / E-Toll PP',
    hint: 'Set 2 arah untuk estimasi pergi & pulang (PP), atau 1 untuk total keseluruhan.',
  },
  {
    tag: '[mode:ferry]',
    label: 'Kapal / Ferry',
    title: 'Kapal / Ferry / Fast Boat',
    desc: 'Penyeberangan pulau (Gilimanuk, Nusa Penida, Gili, dll.)',
    icon: Ship,
    defaultTitle: () => 'Tiket Kapal / Ferry / Fast Boat',
    defaultQty: (ppl) => ppl,
    defaultUnit: 'tiket',
    defaultPrice: 175000,
    placeholder: 'Misal: Fast Boat Sanur–Penida / ASDP',
    hint: 'Bisa ubah harga satuan & jumlah tiket sesuai rute.',
  },
];

const CHAPTER_3_MODES: CustomModeDef[] = [
  {
    tag: '[mode:bike]',
    label: 'Sewa Motor',
    title: 'Sewa Motor di Kota Tujuan',
    desc: 'Hemat & santai untuk keliling kota atau pantai',
    icon: Bike,
    defaultTitle: () => 'Sewa Motor (unit × hari)',
    defaultQty: (_ppl, days) => Math.max(1, days),
    defaultUnit: 'hari',
    defaultPrice: 85000,
    placeholder: 'Misal: Vario / Scoopy (incl. helm)',
    hint: 'Set jumlah = hari × unit motor yang disewa.',
  },
  {
    tag: '[mode:dailycar]',
    label: 'GoCar / Grab Harian',
    title: 'Estimasi GoCar / GrabCar Selama Liburan',
    desc: 'Untuk rencana yang tidak sewa mobil seharian',
    icon: Navigation,
    defaultTitle: () => 'GoCar / GrabCar Keliling Kota',
    defaultQty: (_ppl, days) => Math.max(2, days * 2),
    defaultUnit: 'trip',
    defaultPrice: 35000,
    placeholder: 'Misal: Estimasi per kali naik GoCar',
    hint: 'Misalnya 3 hari × 2–3 kali pindah tempat = 6–9 trip.',
  },
  {
    tag: '[mode:transfer]',
    label: 'Transfer Bandara / Stasiun',
    title: 'Antar-Jemput Bandara / Stasiun ↔ Hotel',
    desc: 'Drop-off & pick-up kedatangan/kepulangan ke penginapan',
    icon: Car,
    defaultTitle: () => 'Transfer Bandara / Stasiun ↔ Hotel',
    defaultQty: () => 2,
    defaultUnit: 'trip',
    defaultPrice: 120000,
    placeholder: 'Misal: Grab / Taksi Bandara → Hotel',
    hint: 'Set 2 trip untuk antar tiba & jemput pulang (PP).',
  },
];

export function StepTransport({
  tripDetail,
  trains,
  transportOptions,
  onUpdateTrip,
  onUpdateTrainPrice,
  onSaveTicketQty,
  onAddCustom,
  onUpdateCustom,
  onDeleteCustom,
}: {
  tripDetail: TripDetail;
  trains: TrainTicket[];
  transportOptions: TransportOption[];
  onUpdateTrip: (patch: Record<string, unknown>, msg?: string) => Promise<void>;
  onUpdateTrainPrice: (trainId: string, newPrice: number) => Promise<void>;
  onSaveTicketQty: (lineKey: string, qty: number, unitPrice: number) => Promise<void>;
  onAddCustom: (payload: {
    category: BudgetCategory;
    title: string;
    qty: number;
    unitLabel: string;
    unitPrice: number;
    notes?: string;
  }) => Promise<void>;
  onUpdateCustom: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onDeleteCustom: (id: string) => Promise<void>;
}) {
  const { trip, budgetLines } = tripDetail;
  const totalPeople = Math.max(1, trip.adults + trip.children);
  const { home: homeLabel, hub: hubLabel } = parseOriginHub(trip.gocarOriginLabel);

  const outLine = trip.outboundTrainId ? budgetLines.find((l) => l.lineKey === `train-out:${trip.outboundTrainId}`) : undefined;
  const retLine = trip.returnTrainId ? budgetLines.find((l) => l.lineKey === `train-ret:${trip.returnTrainId}`) : undefined;
  const outQty = outLine ? outLine.qty : totalPeople;
  const retQty = retLine ? retLine.qty : totalPeople;

  const [originFilter, setOriginFilter] = useState(trip.originCity || 'Jakarta');
  const [editingTrainId, setEditingTrainId] = useState<string | null>(null);
  const [draftTrainPrice, setDraftTrainPrice] = useState(0);

  const [showAddExtra, setShowAddExtra] = useState(false);
  const [extraTitle, setExtraTitle] = useState('');
  const [extraPrice, setExtraPrice] = useState(150000);
  const [extraQty, setExtraQty] = useState(1);
  const [extraUnit, setExtraUnit] = useState('trip');

  const filteredTrains = trains.filter((t) => originFilter === 'all' || t.originCity === originFilter);
  const trainOrigins = Array.from(new Set(trains.map((t) => t.originCity)));

  const selectedTransport = transportOptions.find((x) => x.id === trip.transportOptionId);
  const unitWord = !selectedTransport
    ? 'hari'
    : selectedTransport.unitType === 'per_trip'
      ? 'trip'
      : selectedTransport.unitType === 'per_4h' || selectedTransport.unitType === 'per_8h'
        ? 'sesi'
        : 'hari';
  const effectiveRentalQty = trip.transportDays && trip.transportDays > 0 ? trip.transportDays : Math.max(1, trip.daysCount);
  const quickCounts = Array.from({ length: Math.min(7, Math.max(trip.daysCount, 4)) }, (_, i) => i + 1);

  const findModeLine = (tag: string) =>
    budgetLines.find((l) => l.isCustom && l.customItemId && (l.notes || '').includes(tag));

  const extraCustomTransport = budgetLines.filter(
    (l) => l.isCustom && l.customItemId && (l.notes || '').includes('[mode:extra]'),
  );

  const chapter1Total = trip.useGocarStation ? trip.gocarStationPrice * (trip.gocarStationRoundtrip ? 2 : 1) : 0;
  const chapter2Total =
    (trip.useTrain ? (outLine?.subtotal || 0) + (retLine?.subtotal || 0) : 0) +
    CHAPTER_2_MODES.reduce((s, m) => s + (findModeLine(m.tag)?.subtotal || 0), 0);
  const chapter3Total =
    (trip.useCarRental && selectedTransport ? selectedTransport.defaultPrice * effectiveRentalQty : 0) +
    CHAPTER_3_MODES.reduce((s, m) => s + (findModeLine(m.tag)?.subtotal || 0), 0) +
    extraCustomTransport.reduce((s, l) => s + l.subtotal, 0);

  const toggleCustomMode = async (mode: CustomModeDef) => {
    const existing = findModeLine(mode.tag);
    if (existing?.customItemId) {
      await onDeleteCustom(existing.customItemId);
    } else {
      await onAddCustom({
        category: 'transport',
        title: mode.defaultTitle(trip.originCity),
        qty: mode.defaultQty(totalPeople, trip.daysCount),
        unitLabel: mode.defaultUnit,
        unitPrice: mode.defaultPrice,
        notes: `${mode.tag} ${mode.placeholder}`,
      });
      // Avoid double-counting car rental when taking a rental car straight from home
      if (mode.tag === '[mode:home_rental]') {
        const patch: Record<string, unknown> = {};
        if (trip.useCarRental) patch.useCarRental = false;
        if (trip.useGocarStation) patch.useGocarStation = false;
        if (Object.keys(patch).length > 0) {
          await onUpdateTrip(patch, 'Sewa lokal di Babak 3 & GoCar dimatikan agar tidak dobel hitung.');
        }
      }
    }
  };

  const handleAddExtra = async (e: FormEvent) => {
    e.preventDefault();
    if (!extraTitle.trim()) return;
    await onAddCustom({
      category: 'transport',
      title: extraTitle.trim(),
      qty: Math.max(0, extraQty),
      unitLabel: extraUnit.trim() || 'trip',
      unitPrice: Math.max(0, extraPrice),
      notes: '[mode:extra] Transport tambahan',
    });
    setExtraTitle('');
    setExtraQty(1);
    setExtraPrice(150000);
    setShowAddExtra(false);
  };

  const renderCustomModeCard = (mode: CustomModeDef) => {
    const existing = findModeLine(mode.tag);
    if (!existing || !existing.customItemId) return null;
    const Icon = mode.icon;
    return (
      <div key={mode.tag} className="rounded-md border border-[#b3bfb6] bg-[#f6f4ec] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1f4739] text-white">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-extrabold text-[#172620]">{mode.title}</span>
          </div>
          <button
            type="button"
            onClick={() => onDeleteCustom(existing.customItemId!)}
            className="cursor-pointer rounded-full border border-[#e7c2c2] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
          >
            Hapus
          </button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-[#3c4e46]">Nama / Rute / Maskapai</span>
            <input
              type="text"
              defaultValue={existing.title}
              key={`t-${existing.customItemId}`}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== existing.title) void onUpdateCustom(existing.customItemId!, { title: v });
              }}
              placeholder={mode.placeholder}
              className="w-full rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#172620]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-[#3c4e46]">
              Tarif / {existing.unitLabel} (Rp)
            </span>
            <input
              type="number"
              min={0}
              step={10000}
              defaultValue={existing.unitPrice}
              key={`p-${existing.customItemId}-${existing.unitPrice}`}
              onBlur={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                if (v !== existing.unitPrice) void onUpdateCustom(existing.customItemId!, { unitPrice: v });
              }}
              className="num-tabular w-full rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-bold text-[#172620]"
            />
          </label>
          <div>
            <span className="mb-1 block text-[11px] font-bold text-[#3c4e46]">Jumlah ({existing.unitLabel})</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateCustom(existing.customItemId!, { qty: Math.max(0, existing.qty - 1) })}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#b3bfb6] bg-white text-sm font-extrabold text-[#1f4739]"
                aria-label={`Kurangi ${mode.title}`}
              >
                −
              </button>
              <span className="num-tabular min-w-[3.2rem] text-center text-xs font-extrabold text-[#172620]">
                {existing.qty === 0 ? 'Gratis' : `${existing.qty} ${existing.unitLabel}`}
              </span>
              <button
                type="button"
                onClick={() => onUpdateCustom(existing.customItemId!, { qty: existing.qty + 1 })}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#1f4739] text-sm font-extrabold text-white"
                aria-label={`Tambah ${mode.title}`}
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#2b6e52]">{mode.hint}</span>
          <span className="num-tabular rounded-full bg-[#1f4739] px-2.5 py-0.5 font-bold text-white">
            {existing.subtotal === 0 ? 'Rp0 (Gratis)' : formatRp(existing.subtotal)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#172620] sm:text-xl">
            Atur Transportasi (3 Babak Perjalanan)
          </h2>
          <p className="mt-0.5 text-xs text-[#5a6b63] sm:text-sm">
            Pilih moda sesuai rencana kota ini — yang tidak dipakai tetap tersembunyi supaya simpel &amp; rapi.
          </p>
        </div>
        <span className="num-tabular rounded-full bg-[#1f4739] px-3.5 py-1.5 text-xs font-extrabold text-white">
          Subtotal Transport: {formatRp(chapter1Total + chapter2Total + chapter3Total)}
        </span>
      </div>

      {/* ================= BABAK 1: RUMAH -> TITIK KEBERANGKATAN ================= */}
      <section className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1f4739] text-xs font-extrabold text-white">
              1
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#172620] sm:text-base">
                Dari Rumah ke Titik Keberangkatan
              </h3>
              <p className="text-[11px] text-[#5a6b63]">GoCar / GrabCar / Taksi — pilih tujuan atau &quot;Tidak Perlu&quot;</p>
            </div>
          </div>
          {trip.useGocarStation && (
            <span className="num-tabular rounded-full bg-[#faeee3] px-3 py-1 text-xs font-extrabold text-[#9a4f1c]">
              {formatRp(chapter1Total)}
            </span>
          )}
        </div>

        {/* Flexible Hub Pills */}
        <div className="flex flex-wrap gap-1.5">
          {HUB_OPTIONS.map((hub) => {
            const active = trip.useGocarStation && hubLabel === hub;
            return (
              <button
                key={hub}
                type="button"
                onClick={() =>
                  onUpdateTrip(
                    { useGocarStation: true, gocarOriginLabel: `${homeLabel}||${hub}` },
                    `Titik keberangkatan diset ke ${hub}.`,
                  )
                }
                className={`bubble-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  active
                    ? 'bg-[#1f4739] text-white'
                    : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e4ece7]'
                }`}
              >
                Ke {hub}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onUpdateTrip({ useGocarStation: false }, 'Antar-jemput awal dinonaktifkan.')}
            className={`bubble-pill cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold ${
              !trip.useGocarStation
                ? 'bg-[#9a4f1c] text-white'
                : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#faeee3]'
            }`}
          >
            Tidak Perlu
          </button>
        </div>

        {trip.useGocarStation && (
          <div className="grid gap-3 rounded-md border border-[#dde3dc] bg-[#f6f4ec] p-3.5 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Titik A (Area Rumah)</span>
              <input
                type="text"
                defaultValue={homeLabel}
                key={`gocar-home-${trip.id}-${homeLabel}`}
                onBlur={(e) => {
                  const v = e.target.value.trim() || 'Rumah';
                  if (v !== homeLabel) onUpdateTrip({ gocarOriginLabel: `${v}||${hubLabel}` });
                }}
                placeholder="Misal: Rumah Bekasi"
                className="w-full rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-semibold text-[#172620]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Estimasi 1× Jalan (Rp)</span>
              <input
                type="number"
                min={0}
                step={10000}
                defaultValue={trip.gocarStationPrice}
                key={`gocar-p-${trip.id}-${trip.gocarStationPrice}`}
                onBlur={(e) => {
                  const v = Math.max(0, Number(e.target.value) || 0);
                  if (v !== trip.gocarStationPrice) onUpdateTrip({ gocarStationPrice: v }, 'Tarif GoCar diperbarui.');
                }}
                className="num-tabular w-full rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-bold text-[#172620]"
              />
            </label>
            <div className="flex flex-col justify-end">
              <label className="flex cursor-pointer items-center gap-2 rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs font-bold text-[#172620]">
                <input
                  type="checkbox"
                  checked={trip.gocarStationRoundtrip}
                  onChange={(e) => onUpdateTrip({ gocarStationRoundtrip: e.target.checked })}
                  className="h-4 w-4 accent-[#1f4739]"
                />
                Pergi &amp; Pulang (×2)
              </label>
            </div>
          </div>
        )}
      </section>

      {/* ================= BABAK 2: PERJALANAN UTAMA ANTAR KOTA ================= */}
      <section className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#c46b2f] text-xs font-extrabold text-white">
              2
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#172620] sm:text-base">
                Perjalanan Utama Antar Kota
              </h3>
              <p className="text-[11px] text-[#5a6b63]">Pilih 1 atau kombinasi (yang tidak dipilih tetap tersembunyi)</p>
            </div>
          </div>
          {chapter2Total > 0 && (
            <span className="num-tabular rounded-full bg-[#faeee3] px-3 py-1 text-xs font-extrabold text-[#9a4f1c]">
              {formatRp(chapter2Total)}
            </span>
          )}
        </div>

        {/* Toggle Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateTrip({ useTrain: !trip.useTrain }, 'Pilihan kereta diperbarui.')}
            className={`bubble-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              trip.useTrain
                ? 'bg-[#1f4739] text-white'
                : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e4ece7]'
            }`}
          >
            <TrainFront className="h-3.5 w-3.5" /> Kereta Api
          </button>

          {CHAPTER_2_MODES.map((m) => {
            const Icon = m.icon;
            const active = Boolean(findModeLine(m.tag));
            return (
              <button
                key={m.tag}
                type="button"
                onClick={() => void toggleCustomMode(m)}
                className={`bubble-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  active
                    ? 'bg-[#c46b2f] text-white'
                    : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#faeee3]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {m.label}
              </button>
            );
          })}
        </div>

        {/* Expanded Train Picker */}
        {trip.useTrain && (
          <div className="space-y-3 rounded-md border border-[#b3bfb6] bg-[#f6f4ec] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrainFront className="h-4 w-4 text-[#1f4739]" />
                <span className="text-xs font-extrabold text-[#172620]">Tiket Kereta Api</span>
              </div>
              <a
                href="https://booking.kai.id/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#ccd3cb] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1f4739]"
              >
                Cek KAI <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* Ticket Qty Steppers */}
            {(outLine || retLine) && (
              <div className="grid gap-2.5 rounded-md border border-[#ccd3cb] bg-[#fffdf8] p-3 sm:grid-cols-2">
                {outLine && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#172620]">Berangkat</p>
                      <p className="num-tabular truncate text-[11px] text-[#5a6b63]">
                        {outQty === 0 ? 'Gratis / 0 kursi' : `${outQty} kursi · ${formatRp(outLine.subtotal)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSaveTicketQty(outLine.lineKey, Math.max(0, outQty - 1), outLine.unitPrice)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#b3bfb6] bg-[#f6f4ec] text-sm font-extrabold text-[#1f4739]"
                      >
                        −
                      </button>
                      <span className="num-tabular w-6 text-center text-sm font-extrabold">{outQty}</span>
                      <button
                        type="button"
                        onClick={() => onSaveTicketQty(outLine.lineKey, outQty + 1, outLine.unitPrice)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#1f4739] text-sm font-extrabold text-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
                {retLine && (
                  <div className="flex items-center justify-between gap-2 sm:border-l sm:border-[#dde3dc] sm:pl-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#172620]">Pulang</p>
                      <p className="num-tabular truncate text-[11px] text-[#5a6b63]">
                        {retQty === 0 ? 'Gratis / 0 kursi' : `${retQty} kursi · ${formatRp(retLine.subtotal)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSaveTicketQty(retLine.lineKey, Math.max(0, retQty - 1), retLine.unitPrice)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#b3bfb6] bg-[#f6f4ec] text-sm font-extrabold text-[#c46b2f]"
                      >
                        −
                      </button>
                      <span className="num-tabular w-6 text-center text-sm font-extrabold">{retQty}</span>
                      <button
                        type="button"
                        onClick={() => onSaveTicketQty(retLine.lineKey, retQty + 1, retLine.unitPrice)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#c46b2f] text-sm font-extrabold text-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-[#2b6e52] sm:col-span-2">
                  Tips: anak usia &lt;3 tahun di KAI gratis (pangku, tanpa kursi sendiri) — cukup klik <strong>−</strong>!
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {trainOrigins.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOriginFilter(o)}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                    originFilter === o ? 'bg-[#1f4739] text-white' : 'border border-[#ccd3cb] bg-white text-[#3c4e46]'
                  }`}
                >
                  Dari {o}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setOriginFilter('all')}
                className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold ${
                  originFilter === 'all' ? 'bg-[#1f4739] text-white' : 'border border-[#ccd3cb] bg-white text-[#3c4e46]'
                }`}
              >
                Semua
              </button>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2">
              {filteredTrains.map((t) => {
                const isOut = trip.outboundTrainId === t.id;
                const isRet = trip.returnTrainId === t.id;
                const isEditing = editingTrainId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-md border p-3 ${
                      isOut || isRet ? 'border-[#1f4739] bg-[#fffdf8]' : 'border-[#ccd3cb] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#172620]">{t.trainName}</p>
                        <p className="text-[11px] font-semibold text-[#9a4f1c]">
                          {t.trainClass} · {t.originCode} {t.departTime} → {t.destCode} {t.arriveTime} ({formatDuration(t.durationMin)})
                        </p>
                      </div>
                      {!isEditing ? (
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <span className="num-tabular text-sm font-extrabold text-[#172620]">
                              {formatRp(t.defaultPrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrainId(t.id);
                                setDraftTrainPrice(t.defaultPrice);
                              }}
                              className="cursor-pointer p-0.5 text-[#5d6e66] hover:text-[#1f4739]"
                              aria-label={`Edit harga ${t.trainName}`}
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-[10px] text-[#5d6e66]">/kursi</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={draftTrainPrice}
                            onChange={(e) => setDraftTrainPrice(Math.max(0, Number(e.target.value) || 0))}
                            className="num-tabular w-24 rounded border border-[#1f4739] px-1.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateTrainPrice(t.id, draftTrainPrice);
                              setEditingTrainId(null);
                            }}
                            className="cursor-pointer rounded-full bg-[#1f4739] px-2.5 py-1 text-[10px] font-bold text-white"
                          >
                            OK
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ outboundTrainId: t.id }, `Berangkat: ${t.trainName} dipilih.`)}
                        className={`flex-1 cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-bold ${
                          isOut ? 'bg-[#2b6e52] text-white' : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46]'
                        }`}
                      >
                        {isOut ? '✓ Berangkat' : 'Pilih Berangkat'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ returnTrainId: t.id }, `Pulang: ${t.trainName} dipilih.`)}
                        className={`flex-1 cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-bold ${
                          isRet ? 'bg-[#c46b2f] text-white' : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46]'
                        }`}
                      >
                        {isRet ? '✓ Pulang' : 'Pilih Pulang'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {CHAPTER_2_MODES.map((m) => renderCustomModeCard(m))}

        {findModeLine('[mode:home_rental]') && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#b9d4c4] bg-[#e3efe9]/70 px-3.5 py-2.5 text-xs text-[#1f4739]">
            <span className="font-semibold">
              ✓ Mobil rental dipakai langsung dari <strong>{trip.originCity}</strong> sampai pulang — tidak perlu sewa mobil lagi di Babak 3.
            </span>
            {!findModeLine('[mode:roadtrip]') && (
              <button
                type="button"
                onClick={() => {
                  const roadtrip = CHAPTER_2_MODES.find((x) => x.tag === '[mode:roadtrip]');
                  if (roadtrip) void toggleCustomMode(roadtrip);
                }}
                className="bubble-pill shrink-0 cursor-pointer rounded-full bg-[#c46b2f] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#9a4f1c]"
              >
                + Tambah BBM &amp; Tol (PP)
              </button>
            )}
          </div>
        )}

        {!trip.useTrain && CHAPTER_2_MODES.every((m) => !findModeLine(m.tag)) && (
          <p className="text-xs italic text-[#5d6e66]">
            Belum ada moda dipilih — klik salah satu pil bubble di atas.
          </p>
        )}
      </section>

      {/* ================= BABAK 3: KELILING DI KOTA TUJUAN ================= */}
      <section className="rounded-lg border border-[#ccd3cb] bg-[#fffdf8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2b6e52] text-xs font-extrabold text-white">
              3
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#172620] sm:text-base">
                Keliling di Kota Tujuan
              </h3>
              <p className="text-[11px] text-[#5a6b63]">
                {findModeLine('[mode:home_rental]')
                  ? 'Opsional — Anda sudah memakai Rental dari Rumah di Babak 2 (isi di sini hanya jika butuh kendaraan tambahan)'
                  : 'Sewa mobil, motor, GoCar harian, atau transportasi unik lainnya'}
              </p>
            </div>
          </div>
          {chapter3Total > 0 && (
            <span className="num-tabular rounded-full bg-[#e3efe9] px-3 py-1 text-xs font-extrabold text-[#1f533d]">
              {formatRp(chapter3Total)}
            </span>
          )}
        </div>

        {/* Toggle Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() =>
              onUpdateTrip(
                !trip.useCarRental && !trip.transportDays
                  ? { useCarRental: true, transportDays: Math.max(1, trip.daysCount) }
                  : { useCarRental: !trip.useCarRental },
                'Pilihan sewa mobil diperbarui.',
              )
            }
            className={`bubble-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              trip.useCarRental
                ? 'bg-[#2b6e52] text-white'
                : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e3efe9]'
            }`}
          >
            <Car className="h-3.5 w-3.5" /> Sewa Mobil
          </button>

          {CHAPTER_3_MODES.map((m) => {
            const Icon = m.icon;
            const active = Boolean(findModeLine(m.tag));
            return (
              <button
                key={m.tag}
                type="button"
                onClick={() => void toggleCustomMode(m)}
                className={`bubble-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  active
                    ? 'bg-[#2b6e52] text-white'
                    : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e3efe9]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {m.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowAddExtra((s) => !s)}
            className="bubble-pill inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-[#1f4739] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1f4739] hover:bg-[#e4ece7]"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Lainnya
          </button>
        </div>

        {/* Expanded Car Rental Selector */}
        {trip.useCarRental && (
          <div className="space-y-3 rounded-md border border-[#b3bfb6] bg-[#f6f4ec] p-3.5">
            <div className="flex flex-col gap-2.5 rounded-md border border-[#ccd3cb] bg-[#fffdf8] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold text-[#172620]">
                  Berapa {unitWord} butuh {selectedTransport ? selectedTransport.name : 'sewa mobil'}?
                </p>
                <p className="text-[11px] text-[#5a6b63]">
                  {selectedTransport
                    ? `${formatRp(selectedTransport.defaultPrice)} ${selectedTransport.unitLabel} · total ${formatRp(selectedTransport.defaultPrice * effectiveRentalQty)}`
                    : 'Pilih salah satu paket mobil di bawah.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {quickCounts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => onUpdateTrip({ transportDays: n }, `Durasi sewa ${n} ${unitWord}.`)}
                    className={`num-tabular cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      effectiveRentalQty === n
                        ? 'bg-[#1f4739] text-white'
                        : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46]'
                    }`}
                  >
                    {n} {unitWord}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {transportOptions.map((tr) => {
                const active = trip.transportOptionId === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() =>
                      onUpdateTrip(
                        {
                          transportOptionId: tr.id,
                          transportDays: trip.transportDays && trip.transportDays > 0 ? trip.transportDays : Math.max(1, trip.daysCount),
                        },
                        `${tr.name} dipilih.`,
                      )
                    }
                    className={`flex cursor-pointer flex-col rounded-md border p-3 text-left ${
                      active ? 'border-2 border-[#2b6e52] bg-[#e3efe9]/55' : 'border-[#ccd3cb] bg-white hover:border-[#c46b2f]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#172620]">{tr.name}</span>
                      {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2b6e52]" />}
                    </div>
                    <p className="num-tabular mt-1 text-sm font-extrabold text-[#9a4f1c]">
                      {formatRp(tr.defaultPrice)}
                      <span className="text-[10px] font-medium text-[#5d6e66]"> {tr.unitLabel}</span>
                    </p>
                    <p className="mt-1 text-[10px] text-[#5a6b63]">{tr.recommendedFor}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {CHAPTER_3_MODES.map((m) => renderCustomModeCard(m))}

        {/* Custom extra transport list (e.g. Jeep Bromo, Parkir Inap, MRT) */}
        {extraCustomTransport.map((item) => (
          <div
            key={item.customItemId}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#b3bfb6] bg-[#f6f4ec] px-3.5 py-2.5 text-xs"
          >
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[#172620]">{item.title}</p>
              <p className="num-tabular text-[11px] text-[#5a6b63]">
                {item.qty} {item.unitLabel} × {formatRp(item.unitPrice)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="num-tabular font-extrabold text-[#1f4739]">{formatRp(item.subtotal)}</span>
              <button
                type="button"
                onClick={() => onDeleteCustom(item.customItemId!)}
                className="cursor-pointer rounded-full p-1 text-[#9e2a2b] hover:bg-[#fcecec]"
                aria-label={`Hapus ${item.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {/* Inline add extra transport form */}
        {showAddExtra && (
          <form onSubmit={handleAddExtra} className="grid gap-2.5 rounded-md border border-dashed border-[#1f4739] bg-[#f6f4ec] p-3 sm:grid-cols-5">
            <input
              type="text"
              value={extraTitle}
              onChange={(e) => setExtraTitle(e.target.value)}
              placeholder="Misal: Jeep Bromo / Parkir Inap"
              className="rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs sm:col-span-2"
              required
            />
            <input
              type="number"
              min={0}
              step={10000}
              value={extraPrice}
              onChange={(e) => setExtraPrice(Math.max(0, Number(e.target.value) || 0))}
              placeholder="Tarif"
              className="num-tabular rounded border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                min={0}
                value={extraQty}
                onChange={(e) => setExtraQty(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-14 rounded border border-[#ccd3cb] bg-white px-2 py-1.5 text-xs"
              />
              <input
                type="text"
                value={extraUnit}
                onChange={(e) => setExtraUnit(e.target.value)}
                placeholder="trip"
                className="w-full rounded border border-[#ccd3cb] bg-white px-2 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[#1f4739] px-3 py-1.5 text-xs font-bold text-white"
            >
              Simpan
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
