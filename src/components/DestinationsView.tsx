import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Search, ShieldCheck, Ticket } from 'lucide-react';
import type { City, Destination, ItineraryItem, Trip } from '../lib/types';
import { formatDuration, formatRp, ZONE_LABELS } from '../lib/format';

interface DestinationsViewProps {
  city: City;
  destinations: Destination[];
  trip: Trip;
  itinerary: ItineraryItem[];
  onOpenDestination: (dest: Destination) => void;
}

export function DestinationsView({
  city,
  destinations,
  trip,
  itinerary,
  onOpenDestination,
}: DestinationsViewProps) {
  const [zone, setZone] = useState('all');
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [onlyScheduled, setOnlyScheduled] = useState(false);

  const scheduledMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of itinerary) {
      if (i.itemType === 'destination' && i.refId) {
        m.set(i.refId, i.dayNumber);
      }
    }
    return m;
  }, [itinerary]);

  const categories = useMemo(
    () => Array.from(new Set(destinations.map((d) => d.category))).sort(),
    [destinations],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return destinations.filter((d) => {
      if (zone !== 'all' && d.zone !== zone) return false;
      if (category !== 'all' && d.category !== category) return false;
      if (onlyScheduled && !scheduledMap.has(d.id)) return false;
      if (q && !`${d.name} ${d.shortDesc} ${d.address} ${d.facilities.join(' ')}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [destinations, zone, category, search, onlyScheduled, scheduledMap]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">
            Katalog Destinasi {city.name}
          </h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Klik kartu destinasi mana saja untuk melihat foto lengkap, rincian HTM weekday/weekend, fasilitas, tips keluarga, dan langsung masukkan ke jadwal hari.
          </p>
        </div>
        <div className="num-tabular text-xs font-medium text-[#435551]">
          Menampilkan <strong className="text-[#132623]">{filtered.length}</strong> dari {destinations.length} destinasi ·{' '}
          <strong className="text-[#0e5a50]">{scheduledMap.size}</strong> sudah terjadwal
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 border border-[#dce1dd] bg-white p-3">
        <label className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5a6c68]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari candi, pantai, museum, atau fasilitas..."
            className="w-full border border-[#dce1dd] bg-[#f5f6f4] py-2 pl-9 pr-3 text-sm text-[#132623] focus:bg-white"
          />
        </label>

        <select
          value={zone}
          onChange={(e) => setZone(e.target.value)}
          className="cursor-pointer border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
          aria-label="Filter zona"
        >
          <option value="all">Semua Zona</option>
          {city.zones.map((z) => (
            <option key={z.id} value={z.id}>
              {z.label}
            </option>
          ))}
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="cursor-pointer border border-[#dce1dd] bg-white px-3 py-2 text-sm text-[#132623]"
          aria-label="Filter kategori"
        >
          <option value="all">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 border border-[#dce1dd] px-3 py-2 text-xs font-medium text-[#132623]">
          <input
            type="checkbox"
            checked={onlyScheduled}
            onChange={(e) => setOnlyScheduled(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#0e5a50]"
          />
          Sudah di Jadwal
        </label>
      </div>

      {/* Results grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#dce1dd] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#132623]">Tidak ada destinasi yang cocok dengan filter ini.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setZone('all');
              setCategory('all');
              setOnlyScheduled(false);
            }}
            className="mt-3 cursor-pointer border border-[#dce1dd] px-3.5 py-1.5 text-xs font-medium text-[#0e5a50] hover:bg-[#e7f1ef]"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => {
            const scheduledDay = scheduledMap.get(d.id);
            const activeHtm = trip.isWeekendPricing ? d.htmWeekend : d.htmWeekday;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onOpenDestination(d)}
                className="group flex cursor-pointer flex-col overflow-hidden border border-[#dce1dd] bg-white text-left transition-colors hover:border-[#0e5a50]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ecefec]">
                  <img
                    src={d.imageUrl}
                    alt={d.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                    <span className="bg-[#132623]/85 px-2 py-0.5 text-[11px] font-medium text-white">
                      {d.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium ${
                        d.priceStatus === 'override'
                          ? 'bg-[#eef4fa] text-[#1e4d7b]'
                          : d.priceStatus === 'verified'
                            ? 'bg-[#eaf5ef] text-[#156b45]'
                            : 'bg-[#fef4e6] text-[#8f4707]'
                      }`}
                    >
                      {d.priceStatus === 'override'
                        ? 'Custom'
                        : d.priceStatus === 'verified'
                          ? 'HTM Terkini'
                          : 'Estimasi'}
                    </span>
                  </div>
                  {scheduledDay !== undefined && (
                    <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-[#0e5a50] px-2 py-0.5 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" /> Hari {scheduledDay}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#132623] group-hover:text-[#0e5a50]">{d.name}</h3>
                  </div>

                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5a6c68]">{d.shortDesc}</p>

                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#435551]">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#0e5a50]" />
                      {ZONE_LABELS[d.zone] || d.zone}
                    </span>
                    <span className="num-tabular flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#0e5a50]" />
                      {formatDuration(d.recommendedDurationMin)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {d.facilities.slice(0, 3).map((f) => (
                      <span
                        key={f}
                        className="bg-[#f5f6f4] px-2 py-0.5 text-[10px] font-medium text-[#435551]"
                      >
                        {f}
                      </span>
                    ))}
                    {d.facilities.length > 3 && (
                      <span className="bg-[#f5f6f4] px-2 py-0.5 text-[10px] text-[#5a6c68]">
                        +{d.facilities.length - 3}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-[#ecefec] pt-3 text-xs mt-4">
                    <div>
                      <span className="flex items-center gap-1 text-[11px] text-[#5a6c68]">
                        <Ticket className="h-3 w-3" /> HTM ({trip.isWeekendPricing ? 'Weekend' : 'Weekday'})
                      </span>
                      <p className="num-tabular mt-0.5 text-sm font-bold text-[#132623]">
                        {d.pricingUnit === 'free'
                          ? 'Gratis'
                          : d.pricingUnit === 'per_jeep_4'
                            ? `${formatRp(activeHtm)} / jeep`
                            : `${formatRp(activeHtm)} / org`}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0e5a50] group-hover:underline">
                      <ShieldCheck className="h-3.5 w-3.5" /> Detail
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
