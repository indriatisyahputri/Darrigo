import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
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
        <h2 className="text-xl font-extrabold text-[#2b1b12]">Pilih atau Buat Rencana Tour</h2>
        <p className="mt-1 text-sm text-[#6b5847]">
          Mulai dari sini. Pilih rencana yang ingin diatur, tentukan berapa hari dan berapa anggota keluarga yang ikut.
        </p>
      </div>

      {/* Trip Selector Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((t) => {
          const active = t.id === trip.id;
          return (
            <div
              key={t.id}
              className={`group relative overflow-hidden rounded-lg border transition-colors ${
                active
                  ? 'border-2 border-[#563522] bg-[#fffcf7]'
                  : 'border-[#d8c7ae] bg-[#fffcf7] hover:border-[#9a5a2a]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectTrip(t.id)}
                className="flex w-full cursor-pointer items-center gap-3 p-3 text-left"
              >
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded bg-[#ebe0cf]">
                  <img src={t.cityCover} alt={t.cityName} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#2b1b12]">{t.title}</p>
                  <p className="mt-0.5 text-xs text-[#6b5847]">
                    {t.originCity} → {t.cityName} · {t.daysCount}H{t.nightsCount}M
                  </p>
                  <p className="num-tabular mt-1 text-xs font-bold text-[#7d451b]">
                    Est. {formatRp(t.totalBudget)}
                  </p>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3e6247] text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
              {trips.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteTrip(t)}
                  className="cursor-pointer absolute right-2 top-2 rounded bg-[#fffcf7]/90 p-1 text-[#9e2a2b] opacity-0 transition-opacity hover:bg-[#fcecec] group-hover:opacity-100"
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
          className="flex min-h-[88px] cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#bca483] bg-[#faf3e3] p-4 text-sm font-bold text-[#563522] transition-colors hover:border-[#563522] hover:bg-[#f0e4d4]"
        >
          <Plus className="h-5 w-5" />
          Buat Rencana Kota Lain
        </button>
      </div>

      {/* Simple Trip Settings Form */}
      <div className="rounded-lg border border-[#d8c7ae] bg-[#fffcf7] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8dac5] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#2b1b12]">Detail Dasar: {trip.title}</h3>
            <p className="text-xs text-[#725947]">
              Tujuan: {activeCity?.name || trip.cityId} — setiap perubahan langsung memperbarui hitungan otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestReset}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#e7c2c2] bg-[#fffcf7] px-3 py-1.5 text-xs font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Pilihan (Mulai dari Nol)
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-bold text-[#543d2d]">Nama Rencana Tour</span>
            <input
              type="text"
              defaultValue={trip.title}
              key={`title-${trip.id}`}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== trip.title) onUpdateTrip({ title: v }, 'Nama rencana disimpan.');
              }}
              className="w-full rounded border border-[#d8c7ae] bg-[#fffdf9] px-3 py-2 text-sm text-[#2b1b12]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#543d2d]">
              <MapPin className="h-3.5 w-3.5 text-[#9a5a2a]" /> Kota Asal
            </span>
            <select
              value={trip.originCity}
              onChange={(e) => onUpdateTrip({ originCity: e.target.value }, `Kota asal diubah ke ${e.target.value}.`)}
              className="w-full cursor-pointer rounded border border-[#d8c7ae] bg-[#fffdf9] px-3 py-2 text-sm text-[#2b1b12]"
            >
              {['Jakarta', 'Bandung', 'Surabaya', 'Semarang', 'Solo'].map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#543d2d]">
              <Calendar className="h-3.5 w-3.5 text-[#9a5a2a]" /> Tanggal Berangkat
            </span>
            <input
              type="date"
              value={trip.startDate}
              onChange={(e) => onUpdateTrip({ startDate: e.target.value }, 'Tanggal keberangkatan diperbarui.')}
              className="num-tabular w-full rounded border border-[#d8c7ae] bg-[#fffdf9] px-3 py-2 text-sm text-[#2b1b12]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#543d2d]">Jumlah Hari / Malam</span>
            <div className="flex items-center gap-2">
              <select
                value={trip.daysCount}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  onUpdateTrip({ daysCount: d, nightsCount: Math.max(0, d - 1) }, `Durasi diubah menjadi ${d} hari.`);
                }}
                className="num-tabular w-full cursor-pointer rounded border border-[#d8c7ae] bg-[#fffdf9] px-3 py-2 text-sm text-[#2b1b12]"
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
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#543d2d]">
              <Users className="h-3.5 w-3.5 text-[#9a5a2a]" /> Jumlah Peserta
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between rounded border border-[#d8c7ae] bg-[#fffdf9] px-2.5 py-1.5">
                <span className="text-xs text-[#6b5847]">Dewasa</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={trip.adults}
                  onChange={(e) => onUpdateTrip({ adults: Math.max(1, Number(e.target.value) || 1) })}
                  className="num-tabular w-11 bg-transparent text-right text-sm font-bold text-[#2b1b12]"
                />
              </div>
              <div className="flex items-center justify-between rounded border border-[#d8c7ae] bg-[#fffdf9] px-2.5 py-1.5">
                <span className="text-xs text-[#6b5847]">Anak</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={trip.children}
                  onChange={(e) => onUpdateTrip({ children: Math.max(0, Number(e.target.value) || 0) })}
                  className="num-tabular w-11 bg-transparent text-right text-sm font-bold text-[#2b1b12]"
                />
              </div>
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-[#543d2d]">Jenis Tarif Wisata (HTM)</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateTrip({ isWeekendPricing: false }, 'Tarif HTM diset Weekday.')}
                className={`cursor-pointer rounded border px-3 py-2 text-xs font-bold transition-colors ${
                  !trip.isWeekendPricing
                    ? 'border-[#563522] bg-[#563522] text-white'
                    : 'border-[#d8c7ae] bg-white text-[#543d2d] hover:bg-[#f4ece0]'
                }`}
              >
                Hari Biasa
              </button>
              <button
                type="button"
                onClick={() => onUpdateTrip({ isWeekendPricing: true }, 'Tarif HTM diset Weekend/Libur.')}
                className={`cursor-pointer rounded border px-3 py-2 text-xs font-bold transition-colors ${
                  trip.isWeekendPricing
                    ? 'border-[#9a5a2a] bg-[#9a5a2a] text-white'
                    : 'border-[#d8c7ae] bg-white text-[#543d2d] hover:bg-[#f4ece0]'
                }`}
              >
                Weekend / Libur
              </button>
            </div>
          </label>

          <label className="block sm:col-span-2 lg:col-span-2">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-bold text-[#543d2d]">
              <Wallet className="h-3.5 w-3.5 text-[#9a5a2a]" /> Target Batas Budget Keluarga (Rp)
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
              className="num-tabular w-full max-w-xs rounded border border-[#d8c7ae] bg-[#fffdf9] px-3 py-2 text-sm font-bold text-[#2b1b12]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}

// ===================== STEP 2: TRANSPORTASI =====================
export function StepTransport({
  tripDetail,
  trains,
  transportOptions,
  onUpdateTrip,
  onUpdateTrainPrice,
}: {
  tripDetail: TripDetail;
  trains: TrainTicket[];
  transportOptions: TransportOption[];
  onUpdateTrip: (patch: Record<string, unknown>, msg?: string) => Promise<void>;
  onUpdateTrainPrice: (trainId: string, newPrice: number) => Promise<void>;
}) {
  const { trip } = tripDetail;
  const totalPeople = Math.max(1, trip.adults + trip.children);
  const [originFilter, setOriginFilter] = useState(trip.originCity || 'Jakarta');
  const [editingTrainId, setEditingTrainId] = useState<string | null>(null);
  const [draftTrainPrice, setDraftTrainPrice] = useState(0);

  const filteredTrains = trains.filter((t) => originFilter === 'all' || t.originCity === originFilter);
  const trainOrigins = Array.from(new Set(trains.map((t) => t.originCity)));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#2b1b12]">Pilih Transportasi yang Dibutuhkan</h2>
        <p className="mt-1 text-sm text-[#6b5847]">
          Centang saja transportasi yang ingin Anda pakai. Pilihan tiket dan estimasi tarif akan langsung muncul di bawahnya.
        </p>
      </div>

      {/* 1. GoCar Titik A -> Stasiun */}
      <section className={`rounded-lg border bg-[#fffcf7] transition-colors ${trip.useGocarStation ? 'border-[#563522]' : 'border-[#d8c7ae]'}`}>
        <label className="flex cursor-pointer items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={trip.useGocarStation}
              onChange={(e) => onUpdateTrip({ useGocarStation: e.target.checked }, 'Pilihan GoCar stasiun diperbarui.')}
              className="h-5 w-5 rounded accent-[#563522]"
            />
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#f0e4d4] text-[#563522]">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#2b1b12]">GoCar / GrabCar dari Titik A ke Stasiun</h3>
              <p className="text-xs text-[#6b5847]">Estimasi ongkos antar-jemput rumah menuju stasiun keberangkatan</p>
            </div>
          </div>
          {trip.useGocarStation && (
            <span className="num-tabular hidden shrink-0 rounded bg-[#f9ecdf] px-2.5 py-1 text-sm font-bold text-[#7d451b] sm:inline-block">
              {formatRp(trip.gocarStationPrice * (trip.gocarStationRoundtrip ? 2 : 1))}
            </span>
          )}
        </label>

        {trip.useGocarStation && (
          <div className="grid gap-3 border-t border-[#e8dac5] bg-[#faf5ea] p-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#543d2d]">Titik A (Alamat / Area Rumah)</span>
              <input
                type="text"
                defaultValue={trip.gocarOriginLabel}
                key={`gocar-lbl-${trip.id}`}
                onBlur={(e) => {
                  const v = e.target.value.trim() || 'Titik Awal';
                  if (v !== trip.gocarOriginLabel) onUpdateTrip({ gocarOriginLabel: v });
                }}
                placeholder="Misal: Rumah Bekasi / Cibubur"
                className="w-full rounded border border-[#d8c7ae] bg-white px-3 py-2 text-sm text-[#2b1b12]"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#543d2d]">Estimasi Tarif per 1× Jalan (Rp)</span>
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
                className="num-tabular w-full rounded border border-[#d8c7ae] bg-white px-3 py-2 text-sm font-bold text-[#2b1b12]"
              />
            </label>

            <div className="flex flex-col justify-end">
              <label className="flex cursor-pointer items-center gap-2 rounded border border-[#d8c7ae] bg-white px-3 py-2 text-xs font-bold text-[#2b1b12]">
                <input
                  type="checkbox"
                  checked={trip.gocarStationRoundtrip}
                  onChange={(e) => onUpdateTrip({ gocarStationRoundtrip: e.target.checked })}
                  className="h-4 w-4 accent-[#563522]"
                />
                Hitung Pergi &amp; Pulang (×2 trip)
              </label>
            </div>
          </div>
        )}
      </section>

      {/* 2. Tiket Kereta Api */}
      <section className={`rounded-lg border bg-[#fffcf7] transition-colors ${trip.useTrain ? 'border-[#563522]' : 'border-[#d8c7ae]'}`}>
        <label className="flex cursor-pointer items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={trip.useTrain}
              onChange={(e) => onUpdateTrip({ useTrain: e.target.checked }, 'Pilihan tiket kereta diperbarui.')}
              className="h-5 w-5 rounded accent-[#563522]"
            />
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#f0e4d4] text-[#563522]">
              <TrainFront className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#2b1b12]">Tiket Kereta Api (Berangkat &amp; Pulang)</h3>
              <p className="text-xs text-[#6b5847]">
                Pilih kereta yang tersedia di bawah — otomatis dikalikan {totalPeople} kursi
              </p>
            </div>
          </div>
          <a
            href="https://booking.kai.id/"
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="hidden shrink-0 items-center gap-1 rounded border border-[#d8c7ae] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#563522] hover:bg-[#f4ece0] sm:inline-flex"
          >
            Cek KAI <ExternalLink className="h-3 w-3" />
          </a>
        </label>

        {trip.useTrain && (
          <div className="border-t border-[#e8dac5] bg-[#faf5ea] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {trainOrigins.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOriginFilter(o)}
                    className={`cursor-pointer rounded px-3 py-1 text-xs font-bold ${
                      originFilter === o
                        ? 'bg-[#563522] text-white'
                        : 'border border-[#d8c7ae] bg-white text-[#543d2d] hover:bg-[#f0e4d4]'
                    }`}
                  >
                    Dari {o}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setOriginFilter('all')}
                  className={`cursor-pointer rounded px-3 py-1 text-xs font-bold ${
                    originFilter === 'all'
                      ? 'bg-[#563522] text-white'
                      : 'border border-[#d8c7ae] bg-white text-[#543d2d] hover:bg-[#f0e4d4]'
                  }`}
                >
                  Semua Kota
                </button>
              </div>
              <span className="text-[11px] text-[#725947]">Tarif dinamis KAI 2025–2026 (bisa diedit)</span>
            </div>

            <div className="grid gap-2.5 md:grid-cols-2">
              {filteredTrains.map((t) => {
                const isOut = trip.outboundTrainId === t.id;
                const isRet = trip.returnTrainId === t.id;
                const isEditing = editingTrainId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-md border p-3 transition-colors ${
                      isOut || isRet ? 'border-[#563522] bg-[#fffcf7]' : 'border-[#d8c7ae] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#2b1b12]">{t.trainName}</p>
                        <p className="text-[11px] font-semibold text-[#7d451b]">
                          {t.trainClass} · {t.originCode} {t.departTime} → {t.destCode} {t.arriveTime} ({formatDuration(t.durationMin)})
                        </p>
                      </div>
                      {!isEditing ? (
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <span className="num-tabular text-sm font-extrabold text-[#2b1b12]">
                              {formatRp(t.defaultPrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTrainId(t.id);
                                setDraftTrainPrice(t.defaultPrice);
                              }}
                              className="cursor-pointer p-0.5 text-[#725947] hover:text-[#563522]"
                              aria-label={`Edit harga ${t.trainName}`}
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="num-tabular text-[10px] text-[#725947]">/kursi</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={draftTrainPrice}
                            onChange={(e) => setDraftTrainPrice(Math.max(0, Number(e.target.value) || 0))}
                            className="num-tabular w-24 rounded border border-[#563522] px-1.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await onUpdateTrainPrice(t.id, draftTrainPrice);
                              setEditingTrainId(null);
                            }}
                            className="cursor-pointer rounded bg-[#563522] px-2 py-1 text-[10px] font-bold text-white"
                          >
                            OK
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="mt-1.5 text-[11px] text-[#6b5847]">{t.notes}</p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ outboundTrainId: t.id }, `Berangkat: ${t.trainName} dipilih.`)}
                        className={`flex-1 cursor-pointer rounded px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          isOut
                            ? 'bg-[#3e6247] text-white'
                            : 'border border-[#d8c7ae] bg-[#faf5ea] text-[#543d2d] hover:bg-[#efe4d2]'
                        }`}
                      >
                        {isOut ? '✓ Dipilih Berangkat' : 'Pilih Berangkat'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ returnTrainId: t.id }, `Pulang: ${t.trainName} dipilih.`)}
                        className={`flex-1 cursor-pointer rounded px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          isRet
                            ? 'bg-[#9a5a2a] text-white'
                            : 'border border-[#d8c7ae] bg-[#faf5ea] text-[#543d2d] hover:bg-[#efe4d2]'
                        }`}
                      >
                        {isRet ? '✓ Dipilih Pulang' : 'Pilih Pulang'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 3. Sewa Mobil / GoCar di Tujuan */}
      {(() => {
        const selectedTransport = transportOptions.find((x) => x.id === trip.transportOptionId);
        const unitWord = !selectedTransport
          ? 'hari'
          : selectedTransport.unitType === 'per_trip'
            ? 'trip'
            : selectedTransport.unitType === 'per_4h' || selectedTransport.unitType === 'per_8h'
              ? 'sesi'
              : 'hari';
        const effectiveRentalQty = trip.transportDays && trip.transportDays > 0 ? trip.transportDays : Math.max(1, trip.daysCount);
        const currentRentalSubtotal = selectedTransport ? selectedTransport.defaultPrice * effectiveRentalQty : 0;
        const quickCounts = Array.from({ length: Math.min(7, Math.max(trip.daysCount, 4)) }, (_, i) => i + 1);

        return (
          <section className={`rounded-lg border bg-[#fffcf7] transition-colors ${trip.useCarRental ? 'border-[#563522]' : 'border-[#d8c7ae]'}`}>
            <label className="flex cursor-pointer items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={trip.useCarRental}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    onUpdateTrip(
                      checked && !trip.transportDays
                        ? { useCarRental: true, transportDays: Math.max(1, trip.daysCount) }
                        : { useCarRental: checked },
                      'Pilihan sewa mobil diperbarui.',
                    );
                  }}
                  className="h-5 w-5 rounded accent-[#563522]"
                />
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#f0e4d4] text-[#563522]">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#2b1b12]">Sewa Mobil / GoCar Harian di Lokasi</h3>
                  <p className="text-xs text-[#6b5847]">Untuk jalan ke candi, Merapi, pantai &amp; tempat wisata luar pusat kota</p>
                </div>
              </div>
              {trip.useCarRental && selectedTransport && (
                <span className="num-tabular hidden shrink-0 rounded bg-[#f9ecdf] px-2.5 py-1 text-sm font-bold text-[#7d451b] sm:inline-block">
                  {effectiveRentalQty} {unitWord} · {formatRp(currentRentalSubtotal)}
                </span>
              )}
            </label>

            {trip.useCarRental && (
              <div className="space-y-4 border-t border-[#e8dac5] bg-[#faf5ea] p-4">
                {/* Explicit Rental Duration Selector */}
                <div className="flex flex-col gap-3 rounded-md border border-[#d8c7ae] bg-[#fffcf7] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#2b1b12]">
                      Berapa {unitWord} Anda butuh {selectedTransport ? selectedTransport.name : 'sewa mobil'}?
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6b5847]">
                      {selectedTransport
                        ? `Tarif satuan ${formatRp(selectedTransport.defaultPrice)} ${selectedTransport.unitLabel} · total langsung dihitung otomatis.`
                        : 'Pilih salah satu paket mobil/GoCar di bawah terlebih dahulu.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap gap-1">
                      {quickCounts.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            onUpdateTrip({ transportDays: n }, `Durasi sewa diubah menjadi ${n} ${unitWord}.`)
                          }
                          className={`num-tabular cursor-pointer rounded px-2.5 py-1 text-xs font-bold transition-colors ${
                            effectiveRentalQty === n
                              ? 'bg-[#563522] text-white'
                              : 'border border-[#d8c7ae] bg-[#faf5ea] text-[#543d2d] hover:bg-[#efe4d2]'
                          }`}
                        >
                          {n} {unitWord}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center rounded border border-[#d8c7ae] bg-white">
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.max(1, effectiveRentalQty - 1);
                          onUpdateTrip({ transportDays: next }, `Durasi sewa diubah menjadi ${next} ${unitWord}.`);
                        }}
                        className="cursor-pointer px-2 py-1 text-xs font-bold text-[#563522] hover:bg-[#f0e4d4]"
                        aria-label="Kurangi jumlah hari sewa"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={effectiveRentalQty}
                        onChange={(e) => {
                          const next = Math.max(1, Math.min(30, Number(e.target.value) || 1));
                          onUpdateTrip({ transportDays: next });
                        }}
                        className="num-tabular w-11 bg-transparent py-1 text-center text-xs font-extrabold text-[#2b1b12]"
                        aria-label="Jumlah hari sewa mobil"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.min(30, effectiveRentalQty + 1);
                          onUpdateTrip({ transportDays: next }, `Durasi sewa diubah menjadi ${next} ${unitWord}.`);
                        }}
                        className="cursor-pointer px-2 py-1 text-xs font-bold text-[#563522] hover:bg-[#f0e4d4]"
                        aria-label="Tambah jumlah hari sewa"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Package Grid */}
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {transportOptions.map((tr) => {
                    const active = trip.transportOptionId === tr.id;
                    const cardUnit =
                      tr.unitType === 'per_trip'
                        ? 'trip'
                        : tr.unitType === 'per_4h' || tr.unitType === 'per_8h'
                          ? 'sesi'
                          : 'hari';
                    const cardQty = active ? effectiveRentalQty : (trip.transportDays || Math.max(1, trip.daysCount));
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
                            `${tr.name} dipilih untuk ${cardQty} ${cardUnit}.`,
                          )
                        }
                        className={`flex cursor-pointer flex-col rounded-md border p-3 text-left transition-colors ${
                          active ? 'border-2 border-[#3e6247] bg-[#e6efe2]/55' : 'border-[#d8c7ae] bg-white hover:border-[#9a5a2a]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#2b1b12]">{tr.name}</span>
                          {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3e6247]" />}
                        </div>
                        <p className="num-tabular mt-1.5 text-base font-extrabold text-[#7d451b]">
                          {formatRp(tr.defaultPrice)}
                          <span className="text-[11px] font-medium text-[#725947]"> {tr.unitLabel}</span>
                        </p>
                        {active && (
                          <p className="num-tabular mt-1 inline-flex w-fit items-center rounded bg-[#3e6247] px-2 py-0.5 text-[11px] font-bold text-white">
                            Dipakai {cardQty} {cardUnit} · Total {formatRp(tr.defaultPrice * cardQty)}
                          </p>
                        )}
                        <p className="mt-1.5 text-[11px] text-[#6b5847]">{tr.recommendedFor}</p>
                        <p className="mt-1.5 text-[10px] text-[#725947]">
                          Termasuk: {tr.includes.join(', ')}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#8a6d56]">
                          Belum termasuk: {tr.excludes.join(', ')}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        );
      })()}
    </div>
  );
}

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
}) {
  const { trip, budgetLines, budgetSummary, daySummaries, itinerary } = tripDetail;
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#2b1b12]">Estimasi Pengeluaran Otomatis</h2>
          <p className="mt-1 text-sm text-[#6b5847]">
            Semua yang Anda pilih sudah dihitung otomatis. Klik <strong>Ganti</strong> untuk memilih ulang di peta, <strong>Edit</strong> untuk ubah harga sendiri, atau <strong>Batal</strong> untuk menghapus dari rencana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRequestReset}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#e7c2c2] bg-[#fffcf7] px-3 py-2 text-xs font-bold text-[#9e2a2b] hover:bg-[#fcecec]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Semua Pilihan
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded border border-[#d8c7ae] bg-[#fffcf7] px-3.5 py-2 text-xs font-bold text-[#563522] hover:bg-[#f0e4d4]"
          >
            <Download className="h-3.5 w-3.5" /> Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#563522] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#3f2617]"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Pengeluaran Lain
          </button>
        </div>
      </div>

      {/* Hero Total Strip */}
      <div className="grid gap-4 rounded-lg border-2 border-[#bca483] bg-[#563522] p-5 text-[#fffcf7] sm:grid-cols-3">
        <div>
          <span className="text-xs font-medium text-[#e8d5bd]">Total Estimasi Keluarga</span>
          <p className="num-tabular mt-1 text-3xl font-extrabold tracking-tight">
            {formatRp(budgetSummary.total)}
          </p>
          <p className="num-tabular mt-1 text-xs text-[#e8d5bd]">
            {formatRp(budgetSummary.perPerson)} / orang · {trip.adults} dws + {trip.children} anak
          </p>
        </div>
        <div className="sm:border-l sm:border-[#785138] sm:pl-5">
          <span className="text-xs font-medium text-[#e8d5bd]">Target Budget Anda</span>
          <p className="num-tabular mt-1 text-xl font-bold">{formatRp(trip.budgetCap)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#3f2617]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${budgetPct}%`,
                backgroundColor: isOver ? '#f08b7d' : '#b7d4a5',
              }}
            />
          </div>
          <p className="num-tabular mt-1 text-xs text-[#e8d5bd]">{budgetPct}% terpakai</p>
        </div>
        <div className="flex flex-col justify-center sm:border-l sm:border-[#785138] sm:pl-5">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${isOver ? 'text-[#f8b4ac]' : 'text-[#cde3be]'}`}>
            {isOver ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {isOver ? 'Melebihi Target' : 'Aman di Bawah Target'}
          </span>
          <p className="num-tabular mt-1 text-2xl font-extrabold">
            {formatRp(isOver ? budgetSummary.overBudgetAmount : budgetSummary.remainingBudget)}
          </p>
          <span className="mt-0.5 text-[11px] text-[#e8d5bd]">
            {isOver ? 'Pertimbangkan ganti hotel/kereta' : 'Sisa cadangan aman'}
          </span>
        </div>
      </div>

      {/* Add custom expense form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="grid gap-3 rounded-lg border border-[#9a5a2a] bg-[#fffcf7] p-4 sm:grid-cols-5">
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as BudgetCategory)}
            className="rounded border border-[#d8c7ae] bg-white px-2.5 py-2 text-xs"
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
            className="rounded border border-[#d8c7ae] bg-white px-3 py-2 text-xs sm:col-span-2"
            required
          />
          <input
            type="number"
            min={0}
            step={10000}
            value={newPrice}
            onChange={(e) => setNewPrice(Math.max(0, Number(e.target.value) || 0))}
            className="num-tabular rounded border border-[#d8c7ae] bg-white px-3 py-2 text-xs"
            placeholder="Harga"
          />
          <button
            type="submit"
            className="cursor-pointer rounded bg-[#3e6247] px-3 py-2 text-xs font-bold text-white hover:bg-[#2f4d36]"
          >
            + Tambahkan
          </button>
        </form>
      )}

      {/* Breakdown Category Bar */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {(Object.keys(CATEGORY_LABELS) as BudgetCategory[]).map((cat) => (
          <div key={cat} className="rounded-md border border-[#d8c7ae] bg-[#fffcf7] p-3">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#6b5847]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
              {cat.toUpperCase()}
            </span>
            <p className="num-tabular mt-1 text-sm font-extrabold text-[#2b1b12]">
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
            <section key={g.id} className="overflow-hidden rounded-lg border border-[#d8c7ae] bg-[#fffcf7]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8dac5] bg-[#efe4d2] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#563522]" />
                  <h3 className="text-sm font-bold text-[#2b1b12]">{g.title}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num-tabular text-sm font-extrabold text-[#563522]">{formatRp(sub)}</span>
                  {g.jumpStep !== 4 && (
                    <button
                      type="button"
                      onClick={() => onJumpStep(g.jumpStep)}
                      className="cursor-pointer inline-flex items-center gap-1 rounded border border-[#bca483] bg-[#fffcf7] px-2.5 py-1 text-[11px] font-bold text-[#563522] hover:bg-[#f4ece0]"
                    >
                      {g.jumpLabel} <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {rows.length === 0 ? (
                <p className="px-4 py-4 text-xs italic text-[#725947]">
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
                            <span className="text-sm font-bold text-[#2b1b12]">{l.title}</span>
                            {l.isEdited && !l.isCustom && (
                              <span className="rounded bg-[#f9ecdf] px-1.5 py-0.5 text-[10px] font-bold text-[#7d451b]">
                                Diedit
                              </span>
                            )}
                          </div>
                          <p className="num-tabular text-xs text-[#6b5847]">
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
                              className="num-tabular w-16 rounded border border-[#563522] bg-white px-2 py-1 text-xs"
                              aria-label="Ubah jumlah"
                            />
                            <span className="text-xs text-[#6b5847]">×</span>
                            <input
                              type="number"
                              min={0}
                              step={5000}
                              value={draftPrice}
                              onChange={(e) => setDraftPrice(Math.max(0, Number(e.target.value) || 0))}
                              className="num-tabular w-28 rounded border border-[#563522] bg-white px-2 py-1 text-xs"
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
                              className="cursor-pointer rounded bg-[#3e6247] px-2.5 py-1 text-xs font-bold text-white"
                            >
                              Simpan
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="cursor-pointer rounded border border-[#d8c7ae] px-2 py-1 text-xs"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 self-end sm:self-center">
                            <span className="num-tabular text-sm font-extrabold text-[#2b1b12]">
                              {formatRp(l.subtotal)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingKey(l.lineKey);
                                  setDraftPrice(l.unitPrice);
                                  setDraftQty(l.qty);
                                }}
                                className="cursor-pointer rounded border border-[#d8c7ae] px-2 py-1 text-[11px] font-semibold text-[#543d2d] hover:bg-[#f4ece0]"
                                title="Edit harga/jumlah"
                              >
                                Edit
                              </button>
                              {!l.isCustom && l.isEdited && (
                                <button
                                  type="button"
                                  onClick={() => onResetOverride(l.lineKey)}
                                  className="cursor-pointer rounded border border-[#d8c7ae] p-1 text-[#7d451b] hover:bg-[#f9ecdf]"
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
      <section className="flex flex-col gap-4 rounded-lg border-2 border-[#3e6247] bg-[#e6efe2] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-extrabold text-[#2b1b12]">
            Lanjut ke Rute Jadwal Lengkap (Dari Rumah → Pulang)
          </h3>
          <p className="mt-1 text-xs text-[#425344]">
            Lihat jam berangkat dari rumah, estimasi macet ke stasiun, jam tiba kereta, durasi antar destinasi per zona, sampai jam tiba kembali di rumah — lengkap dengan tombol Salin ke WhatsApp &amp; Cetak PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onJumpStep(5)}
          className="cursor-pointer inline-flex shrink-0 items-center justify-center gap-2 rounded bg-[#3e6247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2f4d36]"
        >
          Buka Jadwal Rute Lengkap <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Compact Automatic Daily Route Preview */}
      <section className="rounded-lg border border-[#d8c7ae] bg-[#fffcf7] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#e8dac5] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#2b1b12]">Ringkasan Cepat per Hari</h3>
            <p className="text-xs text-[#6b5847]">
              Disusun per zona geografis ({formatDateId(trip.startDate)}) supaya perjalanan keluarga nyaman dan tidak sia-sia.
            </p>
          </div>
          <span className="num-tabular text-xs font-semibold text-[#7d451b]">
            {itinerary.length} titik / {trip.daysCount} hari
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {daySummaries.map((ds) => {
            const stops = itinerary.filter((i) => i.dayNumber === ds.dayNumber);
            return (
              <div key={ds.dayNumber} className="rounded-md border border-[#d8c7ae] bg-[#faf5ea] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#563522]">Hari {ds.dayNumber}</span>
                  <span className="rounded bg-[#e6efe2] px-2 py-0.5 text-[10px] font-bold text-[#3e6247]">
                    {ZONE_LABELS[ds.primaryZone] || ds.primaryZone}
                  </span>
                </div>
                <p className="num-tabular mt-0.5 flex items-center gap-1 text-[11px] text-[#725947]">
                  <Clock className="h-3 w-3" /> {getDayDateLabel(trip.startDate, ds.dayNumber)} · ±{formatDuration(ds.totalDurationMin)}
                </p>

                <ul className="mt-3 space-y-1.5 border-t border-[#e5d6c0] pt-2.5">
                  {stops.length === 0 ? (
                    <li className="text-xs italic text-[#725947]">Belum ada destinasi di hari ini.</li>
                  ) : (
                    stops.map((s) => {
                      const d = s.itemType === 'destination' ? destinations.find((x) => x.id === s.refId) : undefined;
                      const dn = s.itemType === 'dining' ? diningSpots.find((x) => x.id === s.refId) : undefined;
                      return (
                        <li key={s.id} className="flex items-start gap-2 text-xs">
                          <span className="num-tabular shrink-0 font-bold text-[#9a5a2a]">{s.startTime}</span>
                          <span className="text-[#2b1b12]">
                            {s.title}
                            {d && <span className="ml-1 text-[10px] text-[#725947]">({d.category})</span>}
                            {dn && <span className="ml-1 text-[10px] text-[#7d451b]">(makan)</span>}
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
    </div>
  );
}
