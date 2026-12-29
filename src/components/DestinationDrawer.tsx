import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type { Destination, Trip } from '../lib/types';
import { formatDateId, formatDuration, formatRp, SLOT_LABELS, ZONE_LABELS } from '../lib/format';

interface DestinationDrawerProps {
  destination: Destination | null;
  trip: Trip;
  isAlreadyScheduled: boolean;
  onClose: () => void;
  onAddToItinerary: (payload: {
    destination: Destination;
    dayNumber: number;
    slot: 'pagi' | 'siang' | 'sore' | 'malam';
    transportEstimate: number;
  }) => Promise<void>;
  onUpdatePrice: (
    id: string,
    payload: { htmWeekday: number; htmWeekend: number; htmChildWeekday: number; note: string },
  ) => Promise<void>;
}

export function DestinationDrawer({
  destination,
  trip,
  isAlreadyScheduled,
  onClose,
  onAddToItinerary,
  onUpdatePrice,
}: DestinationDrawerProps) {
  const [dayNumber, setDayNumber] = useState(1);
  const [slot, setSlot] = useState<'pagi' | 'siang' | 'sore' | 'malam'>('pagi');
  const [transportEst, setTransportEst] = useState(30000);
  const [adding, setAdding] = useState(false);

  const [editingPrice, setEditingPrice] = useState(false);
  const [htmW, setHtmW] = useState(0);
  const [htmWe, setHtmWe] = useState(0);
  const [htmC, setHtmC] = useState(0);
  const [priceNote, setPriceNote] = useState('');
  const [savingPrice, setSavingPrice] = useState(false);

  useEffect(() => {
    if (destination) {
      setHtmW(destination.htmWeekday);
      setHtmWe(destination.htmWeekend);
      setHtmC(destination.htmChildWeekday);
      setPriceNote('');
      setEditingPrice(false);
      setTransportEst(destination.zone === 'pusat' ? 25000 : 0);
    }
  }, [destination]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (destination) {
      window.addEventListener('keydown', onKey);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [destination, onClose]);

  if (!destination) return null;

  const totalPeople = trip.adults + trip.children;
  const estTotalFamily =
    destination.pricingUnit === 'free'
      ? 0
      : destination.pricingUnit === 'per_jeep_4'
        ? Math.max(1, Math.ceil(totalPeople / 4)) *
          (trip.isWeekendPricing ? destination.htmWeekend : destination.htmWeekday)
        : trip.adults * (trip.isWeekendPricing ? destination.htmWeekend : destination.htmWeekday) +
          trip.children * (trip.isWeekendPricing ? destination.htmChildWeekend : destination.htmChildWeekday);

  const handleAdd = async () => {
    setAdding(true);
    try {
      await onAddToItinerary({
        destination,
        dayNumber,
        slot,
        transportEstimate: transportEst,
      });
      onClose();
    } finally {
      setAdding(false);
    }
  };

  const handleSavePrice = async () => {
    setSavingPrice(true);
    try {
      await onUpdatePrice(destination.id, {
        htmWeekday: htmW,
        htmWeekend: htmWe,
        htmChildWeekday: htmC,
        note: priceNote || 'Koreksi HTM manual oleh keluarga',
      });
      setEditingPrice(false);
    } finally {
      setSavingPrice(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#132623]/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dest-drawer-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-in flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-[#dce1dd] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top image header */}
        <div className="relative h-60 shrink-0 bg-[#ecefec]">
          <img
            src={destination.imageUrl}
            alt={destination.name}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-white/95 text-[#132623] transition-colors hover:bg-white"
            aria-label="Tutup detail destinasi"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            <span className="bg-[#132623]/90 px-2.5 py-1 text-xs font-medium text-white">
              {destination.category}
            </span>
            <span className="bg-white/95 px-2.5 py-1 text-xs font-medium text-[#132623]">
              {ZONE_LABELS[destination.zone] || destination.zone}
            </span>
            {isAlreadyScheduled && (
              <span className="flex items-center gap-1 bg-[#0e5a50] px-2.5 py-1 text-xs font-medium text-white">
                <CheckCircle2 className="h-3.5 w-3.5" /> Sudah di jadwal
              </span>
            )}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="dest-drawer-title" className="text-xl font-bold tracking-tight text-[#132623]">
                {destination.name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-[#435551]">
                <MapPin className="h-4 w-4 shrink-0 text-[#0e5a50]" />
                {destination.address}
              </p>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#435551]">{destination.description}</p>

          {/* Meta row */}
          <div className="mt-4 grid grid-cols-3 divide-x divide-[#dce1dd] border border-[#dce1dd] bg-[#f5f6f4]">
            <div className="p-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#5a6c68]">
                <Clock className="h-3.5 w-3.5" /> Jam Buka
              </div>
              <p className="mt-1 text-xs font-semibold text-[#132623]">{destination.openHours}</p>
            </div>
            <div className="p-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#5a6c68]">
                <Ticket className="h-3.5 w-3.5" /> Rekom. Durasi
              </div>
              <p className="num-tabular mt-1 text-xs font-semibold text-[#132623]">
                {formatDuration(destination.recommendedDurationMin)}
              </p>
            </div>
            <div className="p-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#5a6c68]">
                <Users className="h-3.5 w-3.5" /> Ramah Keluarga
              </div>
              <p className="num-tabular mt-1 text-xs font-semibold text-[#132623]">
                {destination.familyScore} / 5
              </p>
            </div>
          </div>

          {/* HTM Pricing Section */}
          <section className="mt-6 border border-[#dce1dd]">
            <div className="flex items-center justify-between border-b border-[#dce1dd] bg-[#f5f6f4] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#132623]">Harga Tiket Masuk (HTM)</h3>
                <span
                  className={`px-2 py-0.5 text-[11px] font-medium ${
                    destination.priceStatus === 'override'
                      ? 'bg-[#eef4fa] text-[#1e4d7b]'
                      : destination.priceStatus === 'verified'
                        ? 'bg-[#eaf5ef] text-[#156b45]'
                        : 'bg-[#fef4e6] text-[#8f4707]'
                  }`}
                >
                  {destination.priceStatus === 'override'
                    ? 'Diedit Manual'
                    : destination.priceStatus === 'verified'
                      ? 'Terverifikasi'
                      : 'Estimasi'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingPrice((v) => !v)}
                className="cursor-pointer flex items-center gap-1 text-xs font-medium text-[#0e5a50] hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" /> {editingPrice ? 'Tutup Edit' : 'Update Harga'}
              </button>
            </div>

            {!editingPrice ? (
              <div className="p-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-[#5a6c68]">
                      {destination.pricingUnit === 'per_jeep_4' ? 'Weekday / Jeep' : 'Dewasa Weekday'}
                    </p>
                    <p className="num-tabular mt-0.5 text-base font-bold text-[#132623]">
                      {destination.pricingUnit === 'free' ? 'Gratis' : formatRp(destination.htmWeekday)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5a6c68]">
                      {destination.pricingUnit === 'per_jeep_4' ? 'Weekend / Jeep' : 'Dewasa Weekend'}
                    </p>
                    <p className="num-tabular mt-0.5 text-base font-bold text-[#132623]">
                      {destination.pricingUnit === 'free' ? 'Gratis' : formatRp(destination.htmWeekend)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5a6c68]">
                      {destination.pricingUnit === 'per_jeep_4' ? 'Kapasitas' : 'Tarif Anak'}
                    </p>
                    <p className="num-tabular mt-0.5 text-base font-bold text-[#132623]">
                      {destination.pricingUnit === 'per_jeep_4'
                        ? 'Maks 4 org'
                        : destination.pricingUnit === 'free'
                          ? 'Gratis'
                          : formatRp(trip.isWeekendPricing ? destination.htmChildWeekend : destination.htmChildWeekday)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#dce1dd] pt-3 text-xs">
                  <span className="text-[#435551]">
                    Estimasi untuk keluarga Anda ({trip.adults} dewasa + {trip.children} anak)
                  </span>
                  <span className="num-tabular text-sm font-bold text-[#0e5a50]">
                    {estTotalFamily === 0 ? 'Gratis' : formatRp(estTotalFamily)}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#5a6c68]">{destination.priceNotes}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6c68]">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#156b45]" />
                    Parkir mobil ±{formatRp(destination.parkingCar)} · Dicek {formatDateId(destination.lastVerifiedAt)}
                  </span>
                  <a
                    href={destination.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 font-medium text-[#0e5a50] hover:underline"
                  >
                    {destination.sourceName} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4">
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#435551]">Weekday (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={htmW}
                      onChange={(e) => setHtmW(Math.max(0, Number(e.target.value) || 0))}
                      className="num-tabular w-full border border-[#dce1dd] px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#435551]">Weekend (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={htmWe}
                      onChange={(e) => setHtmWe(Math.max(0, Number(e.target.value) || 0))}
                      className="num-tabular w-full border border-[#dce1dd] px-2.5 py-1.5 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs text-[#435551]">Anak (Rp)</span>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={htmC}
                      onChange={(e) => setHtmC(Math.max(0, Number(e.target.value) || 0))}
                      className="num-tabular w-full border border-[#dce1dd] px-2.5 py-1.5 text-sm"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1 block text-xs text-[#435551]">Catatan Perubahan (opsional)</span>
                  <input
                    type="text"
                    value={priceNote}
                    onChange={(e) => setPriceNote(e.target.value)}
                    placeholder="Misal: harga naik libur sekolah / pakai tiket naik candi"
                    className="w-full border border-[#dce1dd] px-2.5 py-1.5 text-sm"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPrice(false)}
                    className="cursor-pointer border border-[#dce1dd] px-3 py-1.5 text-xs font-medium text-[#435551]"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSavePrice}
                    disabled={savingPrice}
                    className="cursor-pointer bg-[#0e5a50] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0a463e] disabled:opacity-60"
                  >
                    {savingPrice ? 'Menyimpan...' : 'Simpan Harga Baru'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Facilities */}
          <section className="mt-6">
            <h3 className="text-sm font-semibold text-[#132623]">Fasilitas Tersedia</h3>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {destination.facilities.map((f) => (
                <div
                  key={f}
                  className="flex items-center gap-2 border border-[#dce1dd] bg-[#f5f6f4] px-3 py-2 text-xs text-[#132623]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0e5a50]" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Tips */}
          <section className="mt-6">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#132623]">
              <Sparkles className="h-4 w-4 text-[#8f4707]" /> Tips Liburan Keluarga
            </h3>
            <ul className="mt-2.5 space-y-2">
              {destination.tips.map((t) => (
                <li
                  key={t}
                  className="border-b border-[#ecefec] pb-2 text-sm leading-relaxed text-[#435551] last:border-b-0"
                >
                  {t}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sticky footer: add directly to schedule */}
        <div className="shrink-0 border-t border-[#dce1dd] bg-[#f5f6f4] p-4">
          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#435551]">Hari</span>
              <select
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value))}
                className="w-full border border-[#dce1dd] bg-white px-2.5 py-2 text-xs font-medium"
              >
                {Array.from({ length: trip.daysCount }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Hari {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#435551]">Waktu</span>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as 'pagi' | 'siang' | 'sore' | 'malam')}
                className="w-full border border-[#dce1dd] bg-white px-2.5 py-2 text-xs font-medium"
              >
                {Object.entries(SLOT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[#435551]">
                <Car className="h-3 w-3" /> GoCar (Rp)
              </span>
              <input
                type="number"
                min={0}
                step={5000}
                value={transportEst}
                onChange={(e) => setTransportEst(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-2.5 py-2 text-xs"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 bg-[#0e5a50] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0a463e] disabled:opacity-60"
          >
            <CalendarPlus className="h-4 w-4" />
            {adding ? 'Menambahkan...' : `Tambah ke Jadwal Hari ${dayNumber} (${SLOT_LABELS[slot]})`}
          </button>
        </div>
      </div>
    </div>
  );
}
