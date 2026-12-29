import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Compass,
  MapPin,
  RefreshCw,
  TrainFront,
  Wallet,
} from 'lucide-react';
import type { City, Destination, NavTab, TripDetail } from '../lib/types';
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  formatDateId,
  formatDuration,
  formatRp,
  formatRpShort,
  getDayDateLabel,
  ZONE_LABELS,
} from '../lib/format';
import { JogjaZoneMap } from './JogjaZoneMap';

interface OverviewViewProps {
  tripDetail: TripDetail;
  city: City;
  destinations: Destination[];
  onNavigate: (tab: NavTab) => void;
  onOpenDestination: (dest: Destination) => void;
  onRunLiveCheck: () => void;
}

export function OverviewView({
  tripDetail,
  city,
  destinations,
  onNavigate,
  onOpenDestination,
  onRunLiveCheck,
}: OverviewViewProps) {
  const { trip, budgetSummary, selectedOutboundTrain, selectedReturnTrain, selectedHotel, itinerary, daySummaries } =
    tripDetail;
  const [mapDay, setMapDay] = useState<number | 'all'>('all');

  const budgetPct = trip.budgetCap > 0 ? Math.min(100, Math.round((budgetSummary.total / trip.budgetCap) * 100)) : 0;
  const isOverBudget = budgetSummary.overBudgetAmount > 0;
  const categories = (Object.keys(budgetSummary.byCategory) as (keyof typeof budgetSummary.byCategory)[]).filter(
    (k) => budgetSummary.byCategory[k] > 0 || k === 'kereta' || k === 'hotel' || k === 'htm',
  );

  const featuredDestinations = destinations.slice(0, 6);
  const scheduledIds = new Set(itinerary.filter((i) => i.itemType === 'destination' && i.refId).map((i) => i.refId!));

  return (
    <div className="space-y-6">
      {/* Compact top summary strip */}
      <div className="grid grid-cols-1 divide-y divide-[#dce1dd] border border-[#dce1dd] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5a6c68]">
            <span>Estimasi Total Keluarga</span>
            <Wallet className="h-4 w-4 text-[#0e5a50]" />
          </div>
          <p className="num-tabular mt-1.5 text-2xl font-bold tracking-tight text-[#132623]">
            {formatRp(budgetSummary.total)}
          </p>
          <p className="num-tabular mt-1 text-xs text-[#435551]">
            {formatRp(budgetSummary.perPerson)} / orang · {trip.adults + trip.children} peserta
          </p>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5a6c68]">
            <span>Batas Budget Rencana</span>
            {isOverBudget ? (
              <AlertTriangle className="h-4 w-4 text-[#b42318]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#156b45]" />
            )}
          </div>
          <p
            className={`num-tabular mt-1.5 text-2xl font-bold tracking-tight ${
              isOverBudget ? 'text-[#b42318]' : 'text-[#156b45]'
            }`}
          >
            {isOverBudget ? `-${formatRpShort(budgetSummary.overBudgetAmount)}` : formatRpShort(budgetSummary.remainingBudget)}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#ecefec]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${budgetPct}%`,
                backgroundColor: isOverBudget ? '#b42318' : '#0e5a50',
              }}
            />
          </div>
          <p className="num-tabular mt-1 text-xs text-[#5a6c68]">
            {budgetPct}% dari target {formatRpShort(trip.budgetCap)}
          </p>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5a6c68]">
            <span>Kereta &amp; Hotel Terpilih</span>
            <TrainFront className="h-4 w-4 text-[#0e5a50]" />
          </div>
          <p className="mt-1.5 truncate text-sm font-semibold text-[#132623]">
            {selectedOutboundTrain ? selectedOutboundTrain.trainName : 'Belum pilih kereta'}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#435551]">
            {selectedHotel ? `${selectedHotel.name} (${trip.nightsCount} mlm)` : 'Belum pilih hotel'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('trains')}
            className="mt-2 cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-[#0e5a50] hover:underline"
          >
            Ganti tiket kereta <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5a6c68]">
            <span>Kesiapan Jadwal &amp; Harga</span>
            <CalendarClock className="h-4 w-4 text-[#8f4707]" />
          </div>
          <p className="num-tabular mt-1.5 text-2xl font-bold tracking-tight text-[#132623]">
            {itinerary.length}{' '}
            <span className="text-sm font-medium text-[#5a6c68]">titik / {trip.daysCount} hari</span>
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#435551]">{budgetSummary.editedCount} harga disesuaikan</span>
            <button
              type="button"
              onClick={onRunLiveCheck}
              className="cursor-pointer inline-flex items-center gap-1 font-medium text-[#8f4707] hover:underline"
            >
              <RefreshCw className="h-3 w-3" /> Cek harga
            </button>
          </div>
        </div>
      </div>

      {/* Main split: Cartographic zone map + Budget allocation ledger */}
      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <JogjaZoneMap
          cityName={city.name}
          stationCode={city.stationCode}
          zones={city.zones}
          destinations={destinations}
          itinerary={itinerary}
          activeDay={mapDay}
          onSelectDay={setMapDay}
          onSelectDestination={onOpenDestination}
          daysCount={trip.daysCount}
        />

        {/* Right column: Budget breakdown + Selected train strip */}
        <div className="flex flex-col gap-6">
          <section className="flex-1 border border-[#dce1dd] bg-white">
            <div className="flex items-center justify-between border-b border-[#dce1dd] px-4 py-3">
              <h3 className="text-sm font-semibold text-[#132623]">Alokasi Budget Liburan</h3>
              <button
                type="button"
                onClick={() => onNavigate('budget')}
                className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-[#0e5a50] hover:underline"
              >
                Edit semua <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="divide-y divide-[#ecefec] px-4">
              {categories.map((cat) => {
                const amount = budgetSummary.byCategory[cat];
                const pct = budgetSummary.total > 0 ? Math.round((amount / budgetSummary.total) * 100) : 0;
                return (
                  <div key={cat} className="py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#132623]">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                        />
                        {CATEGORY_LABELS[cat]}
                      </span>
                      <span className="num-tabular font-semibold text-[#132623]">
                        {formatRp(amount)}{' '}
                        <span className="font-normal text-[#5a6c68]">({pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#ecefec]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: CATEGORY_COLORS[cat],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Compact Train & Stay pair */}
          <section className="border border-[#dce1dd] bg-white">
            <div className="flex items-center justify-between border-b border-[#dce1dd] px-4 py-2.5">
              <h3 className="text-sm font-semibold text-[#132623]">Ringkasan Tiket &amp; Menginap</h3>
              <button
                type="button"
                onClick={() => onNavigate('stay')}
                className="cursor-pointer inline-flex items-center gap-1 text-xs font-medium text-[#0e5a50] hover:underline"
              >
                Ganti hotel <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="divide-y divide-[#ecefec] text-xs">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#132623]">
                    {selectedOutboundTrain
                      ? `${selectedOutboundTrain.originCode} → ${selectedOutboundTrain.destCode} · ${selectedOutboundTrain.trainName}`
                      : 'Tiket berangkat belum dipilih'}
                  </p>
                  {selectedOutboundTrain && (
                    <p className="num-tabular mt-0.5 text-[#5a6c68]">
                      Berangkat {selectedOutboundTrain.departTime} · {selectedOutboundTrain.trainClass} ·{' '}
                      {formatRp(selectedOutboundTrain.defaultPrice)}/org
                    </p>
                  )}
                </div>
                <TrainFront className="h-4 w-4 shrink-0 text-[#0e5a50]" />
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#132623]">
                    {selectedReturnTrain
                      ? `${selectedReturnTrain.destCode} → ${selectedReturnTrain.originCode} · ${selectedReturnTrain.trainName}`
                      : 'Tiket pulang belum dipilih'}
                  </p>
                  {selectedReturnTrain && (
                    <p className="num-tabular mt-0.5 text-[#5a6c68]">
                      {selectedReturnTrain.trainClass} · {formatRp(selectedReturnTrain.defaultPrice)}/org
                    </p>
                  )}
                </div>
                <TrainFront className="h-4 w-4 shrink-0 text-[#8f4707]" />
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#132623]">
                    {selectedHotel ? selectedHotel.name : 'Hotel belum dipilih'}
                  </p>
                  {selectedHotel && (
                    <p className="num-tabular mt-0.5 text-[#5a6c68]">
                      ★{selectedHotel.stars} · {trip.hotelRooms} kamar × {trip.nightsCount} malam ·{' '}
                      {formatRp(selectedHotel.pricePerNight)}/mlm
                    </p>
                  )}
                </div>
                <BedDouble className="h-4 w-4 shrink-0 text-[#1e4d7b]" />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Day-by-day route structure strip */}
      <section className="border border-[#dce1dd] bg-white">
        <div className="flex items-center justify-between border-b border-[#dce1dd] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[#132623]">Struktur Jadwal Rute Harian</h3>
            <p className="text-xs text-[#5a6c68]">
              Mulai {formatDateId(trip.startDate)} · klik untuk atur urutan atau tambah tempat makan &amp; wisata.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('itinerary')}
            className="cursor-pointer inline-flex items-center gap-1 bg-[#0e5a50] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0a463e]"
          >
            Atur Jadwal &amp; Rute <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid divide-y divide-[#dce1dd] md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4">
          {daySummaries.map((ds) => {
            const stops = itinerary.filter((i) => i.dayNumber === ds.dayNumber);
            return (
              <div key={ds.dayNumber} className="flex flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#132623]">Hari {ds.dayNumber}</span>
                  <span className="bg-[#f5f6f4] px-2 py-0.5 text-[11px] font-medium text-[#435551]">
                    {ZONE_LABELS[ds.primaryZone] || ds.primaryZone}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#5a6c68]">
                  {getDayDateLabel(trip.startDate, ds.dayNumber)} · {formatDuration(ds.totalDurationMin)}
                </p>

                <ul className="mt-3 space-y-2 border-t border-[#ecefec] pt-3">
                  {stops.length === 0 ? (
                    <li className="text-xs italic text-[#5a6c68]">Belum ada agenda di hari ini.</li>
                  ) : (
                    stops.slice(0, 5).map((s) => (
                      <li key={s.id} className="flex items-start gap-2 text-xs">
                        <span className="num-tabular shrink-0 font-semibold text-[#0e5a50]">{s.startTime}</span>
                        <span className="truncate text-[#132623]">{s.title}</span>
                      </li>
                    ))
                  )}
                  {stops.length > 5 && (
                    <li className="text-[11px] text-[#5a6c68]">+{stops.length - 5} agenda lainnya</li>
                  )}
                </ul>

                {ds.warnings.length > 0 && (
                  <p className="mt-3 flex items-start gap-1.5 bg-[#fef4e6] px-2.5 py-1.5 text-[11px] text-[#8f4707]">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                    <span>{ds.warnings[0]}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured destinations quick browse */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#132623]">Pilihan Destinasi Populer {city.name}</h3>
            <p className="text-xs text-[#5a6c68]">
              Klik salah satu kartu untuk melihat HTM terbaru, fasilitas lengkap, tips keluarga, dan fotonya.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('destinations')}
            className="cursor-pointer inline-flex items-center gap-1 text-sm font-medium text-[#0e5a50] hover:underline"
          >
            Lihat semua ({destinations.length}) <Compass className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredDestinations.map((d) => {
            const added = scheduledIds.has(d.id);
            const htm = trip.isWeekendPricing ? d.htmWeekend : d.htmWeekday;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onOpenDestination(d)}
                className="group cursor-pointer overflow-hidden border border-[#dce1dd] bg-white text-left transition-colors hover:border-[#0e5a50]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ecefec]">
                  <img
                    src={d.imageUrl}
                    alt={d.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  <div className="absolute bottom-2 left-2 flex gap-1.5">
                    <span className="bg-[#132623]/85 px-2 py-0.5 text-[11px] font-medium text-white">
                      {d.category}
                    </span>
                    {added && (
                      <span className="bg-[#0e5a50] px-2 py-0.5 text-[11px] font-medium text-white">
                        Terjadwal
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#132623] group-hover:text-[#0e5a50]">{d.name}</h4>
                    <span className="num-tabular shrink-0 text-xs font-bold text-[#0e5a50]">
                      {d.pricingUnit === 'free'
                        ? 'Gratis'
                        : d.pricingUnit === 'per_jeep_4'
                          ? `${formatRpShort(htm)}/jeep`
                          : formatRpShort(htm)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5a6c68]">{d.shortDesc}</p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#5a6c68]">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {ZONE_LABELS[d.zone] || d.zone}
                    </span>
                    <span>{d.facilities.length} fasilitas</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
