import { useState } from 'react';
import {
  BedDouble,
  CalendarPlus,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  Utensils,
} from 'lucide-react';
import type { DiningSpot, Hotel, TransportOption, Trip } from '../lib/types';
import { formatRp, ZONE_LABELS } from '../lib/format';

interface StayDiningViewProps {
  trip: Trip;
  hotels: Hotel[];
  diningSpots: DiningSpot[];
  transportOptions: TransportOption[];
  onSelectHotel: (hotelId: string) => Promise<void>;
  onUpdateRooms: (rooms: number) => Promise<void>;
  onSelectTransport: (transportId: string) => Promise<void>;
  onAddDiningToDay: (dining: DiningSpot, dayNumber: number, slot: 'pagi' | 'siang' | 'sore' | 'malam') => Promise<void>;
}

export function StayDiningView({
  trip,
  hotels,
  diningSpots,
  transportOptions,
  onSelectHotel,
  onUpdateRooms,
  onSelectTransport,
  onAddDiningToDay,
}: StayDiningViewProps) {
  const [section, setSection] = useState<'hotel' | 'dining' | 'transport'>('hotel');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [targetDay, setTargetDay] = useState(1);
  const [targetSlot, setTargetSlot] = useState<'pagi' | 'siang' | 'sore' | 'malam'>('siang');
  const [addingDiningId, setAddingDiningId] = useState<string | null>(null);

  const filteredDining = diningSpots.filter((d) => zoneFilter === 'all' || d.zone === zoneFilter);
  const totalPeople = Math.max(1, trip.adults + trip.children);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">
            Hotel Keluarga, Tempat Makan &amp; Transportasi
          </h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Pilih penginapan utama, paket sewa mobil/GoCar, dan rekomendasi kuliner per zona. Semua langsung terhubung ke tabel budget.
          </p>
        </div>

        <div className="inline-flex border border-[#dce1dd] bg-white p-1">
          <button
            type="button"
            onClick={() => setSection('hotel')}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
              section === 'hotel' ? 'bg-[#0e5a50] text-white' : 'text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            <BedDouble className="h-3.5 w-3.5" /> Hotel ({hotels.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('dining')}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
              section === 'dining' ? 'bg-[#0e5a50] text-white' : 'text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            <Utensils className="h-3.5 w-3.5" /> Kuliner ({diningSpots.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('transport')}
            className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
              section === 'transport' ? 'bg-[#0e5a50] text-white' : 'text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            <Car className="h-3.5 w-3.5" /> GoCar &amp; Sewa ({transportOptions.length})
          </button>
        </div>
      </div>

      {/* HOTELS */}
      {section === 'hotel' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#dce1dd] bg-white px-4 py-3 text-xs">
            <span className="text-[#435551]">
              Durasi menginap: <strong className="num-tabular text-[#132623]">{trip.nightsCount} malam</strong> · ubah jumlah kamar di samping bila membawa orang tua atau anak besar.
            </span>
            <label className="flex items-center gap-2 font-medium text-[#132623]">
              Jumlah Kamar:
              <select
                value={trip.hotelRooms}
                onChange={(e) => onUpdateRooms(Number(e.target.value))}
                className="num-tabular cursor-pointer border border-[#dce1dd] bg-white px-2.5 py-1 text-xs"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} kamar
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {hotels.map((h) => {
              const selected = trip.hotelId === h.id;
              const estTotal = h.pricePerNight * trip.nightsCount * Math.max(1, trip.hotelRooms);
              return (
                <div
                  key={h.id}
                  className={`flex flex-col overflow-hidden border bg-white transition-colors ${
                    selected ? 'border-[#0e5a50] bg-[#f7fbfa]' : 'border-[#dce1dd]'
                  }`}
                >
                  <div className="relative h-44 bg-[#ecefec]">
                    <img src={h.imageUrl} alt={h.name} className="h-full w-full object-cover" loading="lazy" />
                    <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                      <span className="inline-flex items-center gap-1 bg-[#132623]/90 px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Star className="h-3 w-3 fill-[#e9b44c] text-[#e9b44c]" /> Bintang {h.stars}
                      </span>
                      {selected && (
                        <span className="inline-flex items-center gap-1 bg-[#0e5a50] px-2 py-0.5 text-[11px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Hotel Utama
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="text-base font-bold text-[#132623]">{h.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#435551]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0e5a50]" />
                      {h.area} · {h.distanceNote}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {h.familyHighlights.map((f) => (
                        <span key={f} className="bg-[#f5f6f4] px-2 py-0.5 text-[11px] text-[#435551]">
                          {f}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-3 border-t border-[#ecefec] pt-3 mt-4">
                      <div>
                        <p className="num-tabular text-lg font-bold text-[#132623]">
                          {formatRp(h.pricePerNight)}
                          <span className="text-xs font-normal text-[#5a6c68]"> / malam</span>
                        </p>
                        <p className="num-tabular text-[11px] text-[#5a6c68]">
                          Kisaran: {h.priceRangeLabel} · Total {trip.nightsCount}m × {trip.hotelRooms}k ={' '}
                          <strong className="text-[#0e5a50]">{formatRp(estTotal)}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectHotel(h.id)}
                        className={`cursor-pointer shrink-0 px-3.5 py-2 text-xs font-semibold transition-colors ${
                          selected
                            ? 'bg-[#0e5a50] text-white'
                            : 'border border-[#0e5a50] bg-white text-[#0e5a50] hover:bg-[#e7f1ef]'
                        }`}
                      >
                        {selected ? 'Dipilih' : 'Pilih Hotel'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DINING */}
      {section === 'dining' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#dce1dd] bg-white p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#435551]">Zona:</span>
              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value)}
                className="cursor-pointer border border-[#dce1dd] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="all">Semua Zona</option>
                <option value="pusat">Pusat &amp; Keraton</option>
                <option value="timur">Timur &amp; Prambanan</option>
                <option value="utara">Utara &amp; Merapi</option>
                <option value="selatan">Selatan &amp; Pesisir</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#435551]">Target tambah ke:</span>
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                className="cursor-pointer border border-[#dce1dd] bg-white px-2 py-1.5 text-xs"
              >
                {Array.from({ length: trip.daysCount }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Hari {d}
                  </option>
                ))}
              </select>
              <select
                value={targetSlot}
                onChange={(e) => setTargetSlot(e.target.value as 'pagi' | 'siang' | 'sore' | 'malam')}
                className="cursor-pointer border border-[#dce1dd] bg-white px-2 py-1.5 text-xs"
              >
                <option value="pagi">Pagi</option>
                <option value="siang">Siang</option>
                <option value="sore">Sore</option>
                <option value="malam">Malam</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredDining.map((d) => (
              <div key={d.id} className="flex overflow-hidden border border-[#dce1dd] bg-white">
                <div className="hidden w-32 shrink-0 bg-[#ecefec] sm:block">
                  <img src={d.imageUrl} alt={d.name} className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#132623]">{d.name}</h3>
                      <p className="text-xs text-[#5a6c68]">
                        {d.cuisine} · {ZONE_LABELS[d.zone] || d.zone}
                      </p>
                    </div>
                    <span className="num-tabular shrink-0 text-sm font-bold text-[#0e5a50]">
                      {formatRp(d.avgPricePerPerson)}
                      <span className="block text-right text-[10px] font-normal text-[#5a6c68]">/ orang</span>
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#435551]">{d.familyTips}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {d.signatureDishes.map((m) => (
                      <span key={m} className="bg-[#f5f6f4] px-2 py-0.5 text-[10px] text-[#435551]">
                        {m}
                      </span>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#ecefec] pt-3 text-xs mt-3">
                    <span className="flex items-center gap-1 text-[11px] text-[#5a6c68]">
                      <Clock className="h-3 w-3" /> {d.openHours} · Est. {totalPeople} org:{' '}
                      <strong className="num-tabular text-[#132623]">{formatRp(d.avgPricePerPerson * totalPeople)}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={addingDiningId === d.id}
                      onClick={async () => {
                        setAddingDiningId(d.id);
                        try {
                          await onAddDiningToDay(d, targetDay, targetSlot);
                        } finally {
                          setAddingDiningId(null);
                        }
                      }}
                      className="cursor-pointer inline-flex shrink-0 items-center gap-1 border border-[#0e5a50] px-2.5 py-1 text-[11px] font-semibold text-[#0e5a50] hover:bg-[#e7f1ef] disabled:opacity-60"
                    >
                      <CalendarPlus className="h-3 w-3" /> + Hari {targetDay}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TRANSPORT */}
      {section === 'transport' && (
        <div className="space-y-3">
          <div className="border border-[#dce1dd] bg-white px-4 py-3 text-xs text-[#435551]">
            Paket pilihan di bawah ini otomatis dihitung untuk hari-hari dengan rute luar pusat kota (Timur/Utara/Barat/Selatan). Untuk perpindahan pendek di dalam kota, gunakan kolom estimasi <strong className="text-[#132623]">GoCar</strong> langsung pada setiap titik di menu <strong className="text-[#132623]">Jadwal &amp; Rute</strong>.
          </div>
          <div className="divide-y divide-[#dce1dd] border border-[#dce1dd] bg-white">
            {transportOptions.map((tr) => {
              const selected = trip.transportOptionId === tr.id;
              return (
                <div
                  key={tr.id}
                  className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between ${
                    selected ? 'bg-[#f7fbfa]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Car className="h-4 w-4 text-[#8f4707]" />
                      <h3 className="text-sm font-bold text-[#132623]">{tr.name}</h3>
                      <span className="bg-[#ecefec] px-2 py-0.5 text-[11px] font-medium text-[#132623]">
                        {tr.provider}
                      </span>
                      {selected && (
                        <span className="inline-flex items-center gap-1 bg-[#0e5a50] px-2 py-0.5 text-[11px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Dipakai di Budget
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#435551]">{tr.recommendedFor}</p>
                    <p className="mt-1 text-[11px] text-[#5a6c68]">
                      Termasuk: {tr.includes.join(', ')} · Belum termasuk: {tr.excludes.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 sm:shrink-0">
                    <div className="text-right">
                      <p className="num-tabular text-base font-bold text-[#132623]">
                        {formatRp(tr.defaultPrice)}
                      </p>
                      <p className="num-tabular text-[11px] text-[#5a6c68]">
                        {tr.priceRangeLabel} · {tr.unitLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTransport(tr.id)}
                      className={`cursor-pointer px-3.5 py-2 text-xs font-semibold ${
                        selected
                          ? 'bg-[#0e5a50] text-white'
                          : 'border border-[#0e5a50] bg-white text-[#0e5a50] hover:bg-[#e7f1ef]'
                      }`}
                    >
                      {selected ? 'Dipilih' : 'Pilih Paket'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
