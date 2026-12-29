import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, Users, X } from 'lucide-react';
import type { City } from '../lib/types';

interface CreateTripModalProps {
  open: boolean;
  cities: City[];
  nextNumber: number;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    cityId: string;
    originCity: string;
    startDate: string;
    daysCount: number;
    nightsCount: number;
    adults: number;
    children: number;
    isWeekendPricing: boolean;
    budgetCap: number;
    notes?: string;
    seedStarterItinerary: boolean;
  }) => Promise<void>;
}

const ORIGIN_OPTIONS = ['Jakarta', 'Bandung', 'Surabaya', 'Semarang', 'Solo'];

export function CreateTripModal({ open, cities, nextNumber, onClose, onCreate }: CreateTripModalProps) {
  const [cityId, setCityId] = useState('bandung');
  const [title, setTitle] = useState(`Rencana ${nextNumber} — Liburan Bandung Keluarga`);
  const [originCity, setOriginCity] = useState('Jakarta');
  const [startDate, setStartDate] = useState('2027-03-20');
  const [daysCount, setDaysCount] = useState(3);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(2);
  const [budgetCap, setBudgetCap] = useState(10000000);
  const [isWeekendPricing, setIsWeekendPricing] = useState(false);
  const [seedStarter, setSeedStarter] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleCitySelect = (nextCityId: string) => {
    setCityId(nextCityId);
    const found = cities.find((c) => c.id === nextCityId);
    if (found) {
      setTitle(`Rencana ${nextNumber} — Liburan ${found.name} Keluarga`);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Nama rencana wajib diisi.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onCreate({
        title: title.trim(),
        cityId,
        originCity,
        startDate,
        daysCount,
        nightsCount: Math.max(0, daysCount - 1),
        adults,
        children,
        isWeekendPricing,
        budgetCap,
        seedStarterItinerary: seedStarter,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat rencana baru.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132623]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-trip-heading"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-lg border-2 border-[#bca483] bg-[#fffcf7]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#dce1dd] px-6 py-4">
          <div>
            <h2 id="create-trip-heading" className="text-lg font-semibold text-[#132623]">
              Buat Rencana Liburan Baru
            </h2>
            <p className="mt-0.5 text-sm text-[#5a6c68]">
              Pilih kota tujuan — katalog destinasi, hotel, dan budget otomatis siap dipakai.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer p-1.5 text-[#5a6c68] hover:bg-[#f5f6f4] hover:text-[#132623]"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#435551]">
              Pilih Kota Tujuan
            </span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {cities.map((c) => {
                const active = c.id === cityId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCitySelect(c.id)}
                    className={`cursor-pointer overflow-hidden border text-left transition-colors ${
                      active ? 'border-[#563522] bg-[#f0e4d4]' : 'border-[#d8c7ae] bg-white hover:border-[#9a5a2a]'
                    }`}
                  >
                    <div className="h-16 w-full overflow-hidden bg-[#ecefec]">
                      <img src={c.coverImage} alt={c.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="px-2.5 py-2">
                      <p className="text-xs font-semibold text-[#132623]">{c.name}</p>
                      <p className="text-[11px] text-[#5a6c68]">{c.code}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-[#132623]">Nama Rencana</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Rencana 2 — Liburan Akhir Tahun Bandung"
                className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623] focus:border-[#0e5a50]"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#132623]">
                <MapPin className="h-3.5 w-3.5 text-[#9a5a2a]" /> Kota Asal
              </span>
              <select
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
              >
                {ORIGIN_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#132623]">
                <Calendar className="h-3.5 w-3.5 text-[#9a5a2a]" /> Tanggal Berangkat
              </span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[#132623]">Lama Liburan (Hari)</span>
              <input
                type="number"
                min={1}
                max={14}
                value={daysCount}
                onChange={(e) => setDaysCount(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[#132623]">Target Batas Budget (Rp)</span>
              <input
                type="number"
                min={0}
                step={500000}
                value={budgetCap}
                onChange={(e) => setBudgetCap(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#132623]">
                <Users className="h-3.5 w-3.5 text-[#9a5a2a]" /> Peserta Dewasa
              </span>
              <input
                type="number"
                min={1}
                max={30}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-[#132623]">Peserta Anak</span>
              <input
                type="number"
                min={0}
                max={20}
                value={children}
                onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
              />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#dce1dd] pt-4 text-sm text-[#435551]">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={isWeekendPricing}
                onChange={(e) => setIsWeekendPricing(e.target.checked)}
                className="h-4 w-4 accent-[#563522]"
              />
              Gunakan tarif HTM Weekend / Libur Nasional
            </label>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={seedStarter}
                onChange={(e) => setSeedStarter(e.target.checked)}
                className="h-4 w-4 accent-[#563522]"
              />
              Isi otomatis contoh jadwal awal dari destinasi populer kota ini
            </label>
          </div>

          {error && (
            <p className="border border-[#f1b5b0] bg-[#fef3f2] px-3 py-2 text-sm text-[#b42318]">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#dce1dd] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-[#dce1dd] bg-white px-4 py-2 text-sm font-medium text-[#132623] hover:bg-[#f5f6f4]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded bg-[#563522] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#3f2617] disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Buat Rencana'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
