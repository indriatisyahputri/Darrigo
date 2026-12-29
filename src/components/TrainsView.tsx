import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, ExternalLink, Pencil, TrainFront } from 'lucide-react';
import type { TrainTicket, Trip } from '../lib/types';
import { formatDateId, formatDuration, formatRp } from '../lib/format';

interface TrainsViewProps {
  trains: TrainTicket[];
  trip: Trip;
  onSelectOutbound: (trainId: string) => Promise<void>;
  onSelectReturn: (trainId: string) => Promise<void>;
  onUpdateTrainPrice: (trainId: string, newPrice: number) => Promise<void>;
}

export function TrainsView({
  trains,
  trip,
  onSelectOutbound,
  onSelectReturn,
  onUpdateTrainPrice,
}: TrainsViewProps) {
  const [originFilter, setOriginFilter] = useState(trip.originCity || 'Jakarta');
  const [classFilter, setClassFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState(0);
  const [saving, setSaving] = useState(false);

  const origins = useMemo(() => Array.from(new Set(trains.map((t) => t.originCity))).sort(), [trains]);
  const classes = useMemo(() => Array.from(new Set(trains.map((t) => t.trainClass))).sort(), [trains]);

  const filtered = useMemo(() => {
    return trains.filter((t) => {
      if (originFilter !== 'all' && t.originCity !== originFilter) return false;
      if (classFilter !== 'all' && t.trainClass !== classFilter) return false;
      return true;
    });
  }, [trains, originFilter, classFilter]);

  const totalPeople = Math.max(1, trip.adults + trip.children);

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      await onUpdateTrainPrice(id, draftPrice);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">Pilihan Harga Tiket Kereta Api (KAI)</h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Bandingkan kelas Ekonomi, Ekonomi Premium, Eksekutif, hingga Luxury. Pilihan Anda langsung menghitung ulang budget keluarga ({totalPeople} kursi).
          </p>
        </div>
        <a
          href="https://booking.kai.id/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 border border-[#dce1dd] bg-white px-3 py-1.5 text-xs font-medium text-[#0e5a50] hover:bg-[#e7f1ef]"
        >
          Cek Kursi Real-Time KAI <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 border border-[#dce1dd] bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[#435551]">Kota Asal:</span>
          <button
            type="button"
            onClick={() => setOriginFilter('all')}
            className={`cursor-pointer px-3 py-1.5 text-xs font-medium ${
              originFilter === 'all'
                ? 'bg-[#132623] text-white'
                : 'border border-[#dce1dd] bg-white text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            Semua
          </button>
          {origins.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOriginFilter(o)}
              className={`cursor-pointer px-3 py-1.5 text-xs font-medium ${
                originFilter === o
                  ? 'bg-[#0e5a50] text-white'
                  : 'border border-[#dce1dd] bg-white text-[#435551] hover:bg-[#f5f6f4]'
              }`}
            >
              {o}
            </button>
          ))}
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="ml-auto cursor-pointer border border-[#dce1dd] bg-white px-3 py-1.5 text-xs font-medium text-[#132623]"
          aria-label="Filter kelas kereta"
        >
          <option value="all">Semua Kelas</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Notice */}
      <div className="border border-[#e9c99b] bg-[#fef4e6] px-4 py-2.5 text-xs text-[#8f4707]">
        Harga KAI bersifat dinamis (sub-kelas weekday vs weekend/libur). Angka di bawah menampilkan kisaran referensi 2025–2026 terbaru — Anda bisa klik ikon edit untuk menyesuaikan dengan harga promo atau tanggal keberangkatan persis Anda.
      </div>

      {/* Ticket list */}
      {filtered.length === 0 ? (
        <div className="border border-[#dce1dd] bg-white p-8 text-center text-sm text-[#5a6c68]">
          Belum ada data kereta untuk filter rute ini. Coba pilih &quot;Semua&quot; kota asal.
        </div>
      ) : (
        <div className="divide-y divide-[#dce1dd] border border-[#dce1dd] bg-white">
          {filtered.map((t) => {
            const isOut = trip.outboundTrainId === t.id;
            const isRet = trip.returnTrainId === t.id;
            const isEditing = editingId === t.id;

            return (
              <div
                key={t.id}
                className={`p-4 transition-colors ${isOut || isRet ? 'bg-[#f7fbfa]' : 'hover:bg-[#fafbfa]'}`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left: Train name + wayfinding strip */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TrainFront className="h-4 w-4 text-[#0e5a50]" />
                      <h3 className="text-base font-bold text-[#132623]">{t.trainName}</h3>
                      <span className="bg-[#ecefec] px-2 py-0.5 text-[11px] font-semibold text-[#132623]">
                        {t.trainClass}
                      </span>
                      {isOut && (
                        <span className="inline-flex items-center gap-1 bg-[#0e5a50] px-2 py-0.5 text-[11px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Berangkat Dipilih
                        </span>
                      )}
                      {isRet && (
                        <span className="inline-flex items-center gap-1 bg-[#8f4707] px-2 py-0.5 text-[11px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Pulang Dipilih
                        </span>
                      )}
                      {t.priceStatus === 'override' && (
                        <span className="bg-[#eef4fa] px-2 py-0.5 text-[11px] font-medium text-[#1e4d7b]">
                          Diedit Manual
                        </span>
                      )}
                    </div>

                    {/* Station codes transit strip */}
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                      <div>
                        <span className="num-tabular text-base font-bold text-[#132623]">{t.departTime}</span>
                        <span className="ml-1.5 bg-[#132623] px-1.5 py-0.5 text-[11px] font-bold text-white">
                          {t.originCode}
                        </span>
                        <span className="ml-1.5 text-xs text-[#5a6c68]">{t.originStation}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[#5a6c68]">
                        <span className="h-px w-8 bg-[#c2cbc5]" />
                        <Clock className="h-3 w-3" />
                        <span className="num-tabular">{formatDuration(t.durationMin)}</span>
                        <ArrowRight className="h-3 w-3" />
                      </div>

                      <div>
                        <span className="num-tabular text-base font-bold text-[#132623]">{t.arriveTime}</span>
                        <span className="ml-1.5 bg-[#0e5a50] px-1.5 py-0.5 text-[11px] font-bold text-white">
                          {t.destCode}
                        </span>
                        <span className="ml-1.5 text-xs text-[#5a6c68]">{t.destStation}</span>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-[#435551]">{t.notes}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {t.facilities.map((f) => (
                        <span key={f} className="bg-[#f5f6f4] px-2 py-0.5 text-[11px] text-[#435551]">
                          {f}
                        </span>
                      ))}
                      <span className="text-[11px] text-[#5a6c68]">
                        · Dicek {formatDateId(t.lastVerifiedAt)}
                      </span>
                    </div>
                  </div>

                  {/* Right: Price & action buttons */}
                  <div className="flex flex-col items-start gap-2.5 border-t border-[#ecefec] pt-3 lg:w-72 lg:shrink-0 lg:items-end lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    {!isEditing ? (
                      <div className="w-full lg:text-right">
                        <div className="flex items-center gap-2 lg:justify-end">
                          <span className="num-tabular text-xl font-bold text-[#132623]">
                            {formatRp(t.defaultPrice)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(t.id);
                              setDraftPrice(t.defaultPrice);
                            }}
                            className="cursor-pointer p-1 text-[#5a6c68] hover:text-[#0e5a50]"
                            aria-label={`Ubah harga ${t.trainName}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="num-tabular text-[11px] text-[#5a6c68]">
                          Rentang: {formatRp(t.priceMin)} – {formatRp(t.priceMax)} / kursi
                        </p>
                        <p className="num-tabular mt-0.5 text-xs font-semibold text-[#0e5a50]">
                          Untuk {totalPeople} org sekali jalan: {formatRp(t.defaultPrice * totalPeople)}
                        </p>
                      </div>
                    ) : (
                      <div className="flex w-full items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={draftPrice}
                          onChange={(e) => setDraftPrice(Math.max(0, Number(e.target.value) || 0))}
                          className="num-tabular w-full border border-[#0e5a50] px-2.5 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => saveEdit(t.id)}
                          disabled={saving}
                          className="cursor-pointer bg-[#0e5a50] px-2.5 py-1.5 text-xs font-medium text-white"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="cursor-pointer border border-[#dce1dd] px-2 py-1.5 text-xs"
                        >
                          Batal
                        </button>
                      </div>
                    )}

                    <div className="flex w-full gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectOutbound(t.id)}
                        className={`flex-1 cursor-pointer px-3 py-2 text-xs font-semibold transition-colors ${
                          isOut
                            ? 'bg-[#0e5a50] text-white'
                            : 'border border-[#0e5a50] bg-white text-[#0e5a50] hover:bg-[#e7f1ef]'
                        }`}
                      >
                        {isOut ? 'Terpilih Berangkat' : 'Pilih Berangkat'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectReturn(t.id)}
                        className={`flex-1 cursor-pointer px-3 py-2 text-xs font-semibold transition-colors ${
                          isRet
                            ? 'bg-[#8f4707] text-white'
                            : 'border border-[#dce1dd] bg-white text-[#132623] hover:bg-[#f5f6f4]'
                        }`}
                      >
                        {isRet ? 'Terpilih Pulang' : 'Pilih Pulang'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
