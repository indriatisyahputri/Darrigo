import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Car,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { Destination, DiningSpot, ItineraryItem, TripDetail } from '../lib/types';
import { formatDuration, formatRp, getDayDateLabel, SLOT_LABELS, ZONE_LABELS } from '../lib/format';

interface ItineraryViewProps {
  tripDetail: TripDetail;
  destinations: Destination[];
  diningSpots: DiningSpot[];
  onAddItem: (payload: {
    dayNumber: number;
    slot: 'pagi' | 'siang' | 'sore' | 'malam';
    itemType: 'destination' | 'dining' | 'custom';
    refId?: string | null;
    title?: string;
    zone?: string;
    startTime?: string;
    durationMin?: number;
    estimatedTransportCost?: number;
    notes?: string;
  }) => Promise<void>;
  onUpdateItem: (itemId: string, patch: Record<string, unknown>) => Promise<void>;
  onReorderDay: (dayNumber: number, orderedIds: string[]) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onOpenDestination: (dest: Destination) => void;
}

const SLOT_ORDER: Record<string, number> = { pagi: 1, siang: 2, sore: 3, malam: 4 };

export function ItineraryView({
  tripDetail,
  destinations,
  diningSpots,
  onAddItem,
  onUpdateItem,
  onReorderDay,
  onDeleteItem,
  onOpenDestination,
}: ItineraryViewProps) {
  const { trip, itinerary, daySummaries } = tripDetail;
  const [selectedDay, setSelectedDay] = useState(1);
  const [showAddForm, setShowAddForm] = useState(false);

  const [itemType, setItemType] = useState<'destination' | 'dining' | 'custom'>('destination');
  const [refId, setRefId] = useState(destinations[0]?.id || '');
  const [slot, setSlot] = useState<'pagi' | 'siang' | 'sore' | 'malam'>('pagi');
  const [customTitle, setCustomTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [transportCost, setTransportCost] = useState(25000);
  const [zone, setZone] = useState('pusat');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const dayItems = itinerary
    .filter((i) => i.dayNumber === selectedDay)
    .sort((a, b) => a.sortOrder - b.sortOrder || (SLOT_ORDER[a.slot] || 9) - (SLOT_ORDER[b.slot] || 9));

  const currentSummary = daySummaries.find((d) => d.dayNumber === selectedDay);
  const destMap = new Map(destinations.map((d) => [d.id, d]));

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= dayItems.length) return;
    const copy = [...dayItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    await onReorderDay(
      selectedDay,
      copy.map((x) => x.id),
    );
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onAddItem({
        dayNumber: selectedDay,
        slot,
        itemType,
        refId: itemType === 'custom' ? null : refId,
        title: itemType === 'custom' ? customTitle.trim() : undefined,
        zone: itemType === 'custom' ? zone : undefined,
        startTime,
        estimatedTransportCost: transportCost,
        notes,
      });
      setCustomTitle('');
      setNotes('');
      setShowAddForm(false);
    } finally {
      setBusy(false);
    }
  };

  const handleTypeChange = (nextType: 'destination' | 'dining' | 'custom') => {
    setItemType(nextType);
    if (nextType === 'destination') setRefId(destinations[0]?.id || '');
    if (nextType === 'dining') setRefId(diningSpots[0]?.id || '');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">Jadwal &amp; Rute Wisata Terstruktur</h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Susun kunjungan per hari berdasarkan zona geografis agar hemat waktu &amp; ongkos GoCar. Peringatan muncul otomatis bila satu hari melompat jauh antar zona.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="cursor-pointer inline-flex shrink-0 items-center gap-1.5 bg-[#0e5a50] px-4 py-2 text-sm font-medium text-white hover:bg-[#0a463e]"
        >
          <Plus className="h-4 w-4" /> Tambah Agenda Hari {selectedDay}
        </button>
      </div>

      {/* Day Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-[#dce1dd] pb-px">
        {daySummaries.map((ds) => {
          const active = selectedDay === ds.dayNumber;
          return (
            <button
              key={ds.dayNumber}
              type="button"
              onClick={() => setSelectedDay(ds.dayNumber)}
              className={`cursor-pointer shrink-0 border-b-2 px-4 py-2.5 text-left transition-colors ${
                active
                  ? 'border-[#0e5a50] bg-white text-[#132623]'
                  : 'border-transparent text-[#5a6c68] hover:text-[#132623]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">Hari {ds.dayNumber}</span>
                {ds.warnings.length > 0 && <AlertTriangle className="h-3.5 w-3.5 text-[#8f4707]" />}
              </div>
              <p className="num-tabular text-[11px] text-[#5a6c68]">
                {getDayDateLabel(trip.startDate, ds.dayNumber)} · {ds.stopsCount} titik
              </p>
            </button>
          );
        })}
      </div>

      {/* Day stats & warnings */}
      {currentSummary && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border border-[#dce1dd] bg-white px-4 py-3 text-xs">
            <span className="flex items-center gap-1.5 text-[#435551]">
              <MapPin className="h-3.5 w-3.5 text-[#0e5a50]" />
              Zona Utama: <strong className="text-[#132623]">{ZONE_LABELS[currentSummary.primaryZone] || currentSummary.primaryZone}</strong>
            </span>
            <span className="num-tabular flex items-center gap-1.5 text-[#435551]">
              <Clock className="h-3.5 w-3.5 text-[#0e5a50]" />
              Total Durasi: <strong className="text-[#132623]">{formatDuration(currentSummary.totalDurationMin)}</strong>
              <span className="text-[#5a6c68]">(ideal ≤ 9j 30m)</span>
            </span>
            <span className="num-tabular flex items-center gap-1.5 text-[#435551]">
              <Car className="h-3.5 w-3.5 text-[#8f4707]" />
              Est. GoCar Perpindahan Hari {selectedDay}:{' '}
              <strong className="text-[#132623]">{formatRp(currentSummary.transportCost)}</strong>
            </span>
          </div>

          {currentSummary.warnings.map((w) => (
            <div
              key={w}
              className="flex items-start gap-2 border border-[#e9c99b] bg-[#fef4e6] px-4 py-2.5 text-xs text-[#8f4707]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Add stop inline panel */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="space-y-4 border border-[#0e5a50] bg-white p-5">
          <h3 className="text-sm font-bold text-[#132623]">Tambah Titik Baru ke Hari {selectedDay}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Jenis Agenda</span>
              <select
                value={itemType}
                onChange={(e) => handleTypeChange(e.target.value as 'destination' | 'dining' | 'custom')}
                className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
              >
                <option value="destination">Destinasi Wisata</option>
                <option value="dining">Tempat Makan / Kuliner</option>
                <option value="custom">Aktivitas Lain (Check-in / Belanja)</option>
              </select>
            </label>

            {itemType === 'destination' && (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-[#435551]">Pilih Destinasi</span>
                <select
                  value={refId}
                  onChange={(e) => setRefId(e.target.value)}
                  className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {ZONE_LABELS[d.zone] || d.zone} ({formatRp(d.htmWeekday)})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {itemType === 'dining' && (
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-[#435551]">Pilih Tempat Makan</span>
                <select
                  value={refId}
                  onChange={(e) => setRefId(e.target.value)}
                  className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
                >
                  {diningSpots.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {ZONE_LABELS[d.zone] || d.zone} (±{formatRp(d.avgPricePerPerson)}/org)
                    </option>
                  ))}
                </select>
              </label>
            )}

            {itemType === 'custom' && (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#435551]">Nama Aktivitas</span>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Misal: Beli Bakpia Pathok"
                    className="w-full border border-[#dce1dd] px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#435551]">Zona</span>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
                  >
                    {Object.entries(ZONE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Slot Waktu</span>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as 'pagi' | 'siang' | 'sore' | 'malam')}
                className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
              >
                {Object.entries(SLOT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Jam Mulai</span>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="num-tabular w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Ongkos GoCar (Rp)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={transportCost}
                onChange={(e) => setTransportCost(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Catatan</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: titip koper dulu atau pesan kursi dekat jendela"
                className="w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#ecefec] pt-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer border border-[#dce1dd] px-4 py-1.5 text-xs font-medium text-[#435551]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="cursor-pointer bg-[#0e5a50] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0a463e] disabled:opacity-60"
            >
              {busy ? 'Menambahkan...' : 'Simpan ke Jadwal'}
            </button>
          </div>
        </form>
      )}

      {/* Timeline list */}
      {dayItems.length === 0 ? (
        <div className="border border-[#dce1dd] bg-white p-10 text-center">
          <p className="text-sm font-medium text-[#132623]">Hari {selectedDay} masih kosong.</p>
          <p className="mt-1 text-xs text-[#5a6c68]">
            Tambahkan destinasi wisata atau tempat makan di atas supaya rute &amp; budget otomatis terhitung.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#dce1dd] border border-[#dce1dd] bg-white">
          {dayItems.map((item: ItineraryItem, idx: number) => {
            const linkedDest = item.itemType === 'destination' && item.refId ? destMap.get(item.refId) : undefined;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {/* Time + order */}
                  <div className="w-20 shrink-0 text-left">
                    <input
                      type="time"
                      value={item.startTime}
                      onChange={(e) => onUpdateItem(item.id, { startTime: e.target.value })}
                      className="num-tabular w-full border border-[#dce1dd] bg-[#f5f6f4] px-1.5 py-1 text-xs font-bold text-[#0e5a50]"
                      aria-label={`Jam mulai ${item.title}`}
                    />
                    <span className="mt-1 block text-[11px] font-medium uppercase text-[#5a6c68]">
                      {SLOT_LABELS[item.slot] || item.slot}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.itemType === 'dining' ? (
                        <Utensils className="h-3.5 w-3.5 text-[#8e5a2b]" />
                      ) : item.itemType === 'destination' ? (
                        <MapPin className="h-3.5 w-3.5 text-[#0e5a50]" />
                      ) : (
                        <Car className="h-3.5 w-3.5 text-[#435551]" />
                      )}
                      {linkedDest ? (
                        <button
                          type="button"
                          onClick={() => onOpenDestination(linkedDest)}
                          className="cursor-pointer text-left text-sm font-bold text-[#132623] hover:text-[#0e5a50] hover:underline"
                        >
                          {item.title}
                        </button>
                      ) : (
                        <h4 className="text-sm font-bold text-[#132623]">{item.title}</h4>
                      )}
                      <span className="bg-[#f5f6f4] px-2 py-0.5 text-[11px] font-medium text-[#435551]">
                        {ZONE_LABELS[item.zone] || item.zone}
                      </span>
                      <span className="num-tabular text-[11px] text-[#5a6c68]">
                        · {formatDuration(item.durationMin)}
                      </span>
                    </div>

                    {item.notes && (
                      <p className="mt-1 text-xs leading-relaxed text-[#435551]">{item.notes}</p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5 text-[#5a6c68]">
                        <Car className="h-3.5 w-3.5" />
                        <span>GoCar:</span>
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          defaultValue={item.estimatedTransportCost}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            if (val !== item.estimatedTransportCost) {
                              onUpdateItem(item.id, { estimatedTransportCost: val });
                            }
                          }}
                          className="num-tabular w-24 border border-[#dce1dd] px-2 py-1 text-xs text-[#132623]"
                          aria-label={`Ongkos GoCar untuk ${item.title}`}
                        />
                      </label>

                      <label className="flex items-center gap-1.5 text-[#5a6c68]">
                        <span>Pindah ke:</span>
                        <select
                          value={item.dayNumber}
                          onChange={(e) => onUpdateItem(item.id, { dayNumber: Number(e.target.value) })}
                          className="cursor-pointer border border-[#dce1dd] bg-white px-2 py-1 text-xs text-[#132623]"
                          aria-label={`Pindah hari untuk ${item.title}`}
                        >
                          {Array.from({ length: trip.daysCount }, (_, i) => i + 1).map((d) => (
                            <option key={d} value={d}>
                              Hari {d}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    className="cursor-pointer border border-[#dce1dd] p-1.5 text-[#435551] hover:bg-[#f5f6f4] disabled:opacity-35"
                    aria-label="Geser ke atas"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === dayItems.length - 1}
                    className="cursor-pointer border border-[#dce1dd] p-1.5 text-[#435551] hover:bg-[#f5f6f4] disabled:opacity-35"
                    aria-label="Geser ke bawah"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="ml-2 cursor-pointer border border-[#dce1dd] p-1.5 text-[#b42318] hover:border-[#f1b5b0] hover:bg-[#fef3f2]"
                    aria-label={`Hapus ${item.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
