import { useMemo, useState, type FormEvent } from 'react';
import { BedDouble, CheckCircle2, MapPin, MapPinPlus, Utensils, X } from 'lucide-react';
import { inferJogjaZone, parseCoordsInput } from '../lib/jogjaGeo';
import { ZONE_LABELS } from '../lib/format';

interface AddPlaceModalProps {
  open: boolean;
  cityName: string;
  cityId: string;
  activeDay: number;
  activeNight: number;
  onClose: () => void;
  onSubmit: (payload: {
    cityId: string;
    kind: 'destination' | 'hotel' | 'dining';
    name: string;
    zone: string;
    category: string;
    lat: number;
    lng: number;
    price: number;
    openHours?: string;
    notes?: string;
    autoSelect: boolean;
  }) => Promise<void>;
}

export function AddPlaceModal({
  open,
  cityName,
  cityId,
  activeDay,
  activeNight,
  onClose,
  onSubmit,
}: AddPlaceModalProps) {
  const isJogja = cityName.toLowerCase().includes('yogya');
  const [kind, setKind] = useState<'destination' | 'hotel' | 'dining'>('destination');
  const [name, setName] = useState('');
  const [coordInput, setCoordInput] = useState('');
  const [price, setPrice] = useState(0);
  const [openHours, setOpenHours] = useState('');
  const [notes, setNotes] = useState('');
  const [autoSelect, setAutoSelect] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const parsedCoords = useMemo(() => parseCoordsInput(coordInput), [coordInput]);
  const inferredZone = useMemo(
    () => (parsedCoords && isJogja ? inferJogjaZone(parsedCoords.lat, parsedCoords.lng) : 'pusat'),
    [parsedCoords, isJogja],
  );

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Isi nama tempat terlebih dahulu.');
      return;
    }
    if (!parsedCoords) {
      setError('Koordinat belum terbaca. Salin angka seperti -7.7956, 110.3695 atau link share Google Maps.');
      return;
    }

    setBusy(true);
    try {
      await onSubmit({
        cityId,
        kind,
        name: name.trim(),
        zone: inferredZone,
        category: kind === 'hotel' ? 'Hotel Kustom' : kind === 'dining' ? 'Kuliner Kustom' : 'Wisata Kustom',
        lat: parsedCoords.lat,
        lng: parsedCoords.lng,
        price: Math.max(0, Number(price) || 0),
        openHours: openHours.trim(),
        notes: notes.trim(),
        autoSelect,
      });
      setName('');
      setCoordInput('');
      setPrice(0);
      setOpenHours('');
      setNotes('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tempat baru.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172620]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bubble-card max-h-[92dvh] w-full max-w-md overflow-y-auto border-2 border-[#b3bfb6] bg-[#fffdf8] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1f4739] text-white">
              <MapPinPlus className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#172620]">Tambah Tempat ke Peta</h3>
              <p className="text-[11px] text-[#5a6b63]">Cukup tempel titik koordinat dari Google Maps</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-[#5d6e66] hover:bg-[#e4ece7]"
            aria-label="Tutup dialog tambah tempat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {/* Kind Toggle Pills */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">Jenis Lokasi</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['destination', 'Wisata', MapPin, '#2b6e52'],
                  ['hotel', 'Hotel', BedDouble, '#926b17'],
                  ['dining', 'Makan', Utensils, '#c46b2f'],
                ] as const
              ).map(([k, lbl, Icon, bg]) => {
                const active = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`bubble-pill inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold ${
                      active
                        ? 'text-white'
                        : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e4ece7]'
                    }`}
                    style={active ? { backgroundColor: bg } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5" /> {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Nama Tempat</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kind === 'hotel'
                  ? 'Misal: Villa Keluarga Kalasan'
                  : kind === 'dining'
                    ? 'Misal: Bakso Pak Narto / Cafe Estetik'
                    : 'Misal: Pantai Kesirat / Curug Pulosari'
              }
              className="w-full rounded-2xl border border-[#b3bfb6] bg-white px-3.5 py-2 text-sm text-[#172620]"
              required
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#3c4e46]">
              Titik Koordinat / Link Google Maps
            </span>
            <input
              type="text"
              value={coordInput}
              onChange={(e) => {
                setCoordInput(e.target.value);
                setError('');
              }}
              placeholder="Tempel: -7.7956, 110.3695 atau link Google Maps"
              className="w-full rounded-2xl border border-[#b3bfb6] bg-white px-3.5 py-2 text-xs font-semibold text-[#172620]"
              required
            />
            {parsedCoords ? (
              <p className="num-tabular mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#e3efe9] px-2.5 py-0.5 text-[11px] font-bold text-[#1f533d]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Terbaca: {parsedCoords.lat.toFixed(4)}, {parsedCoords.lng.toFixed(4)}
                {isJogja ? ` · Zona ${ZONE_LABELS[inferredZone] || inferredZone}` : ''}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-[#5d6e66]">
                Di Google Maps HP: tekan lama lokasi → ketuk angka koordinat untuk salin → tempel di sini.
              </p>
            )}
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#3c4e46]">
                {kind === 'hotel' ? 'Harga / Malam (Rp)' : kind === 'dining' ? 'Est. / Orang (Rp)' : 'HTM / Orang (Rp)'}
              </span>
              <input
                type="number"
                min={0}
                step={5000}
                value={price}
                onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full rounded-2xl border border-[#b3bfb6] bg-white px-3 py-2 text-xs font-bold text-[#172620]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Jam Buka (opsional)</span>
              <input
                type="text"
                value={openHours}
                onChange={(e) => setOpenHours(e.target.value)}
                placeholder="08.00 – 17.00 WIB"
                className="w-full rounded-2xl border border-[#b3bfb6] bg-white px-3 py-2 text-xs text-[#172620]"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Catatan Singkat (opsional)</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Ramah anak, sunset bagus, parkir luas"
              className="w-full rounded-2xl border border-[#b3bfb6] bg-white px-3.5 py-2 text-xs text-[#172620]"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 rounded-2xl border border-[#d2dbd3] bg-[#f6f4ec] px-3 py-2 text-xs font-semibold text-[#3c4e46]">
            <input
              type="checkbox"
              checked={autoSelect}
              onChange={(e) => setAutoSelect(e.target.checked)}
              className="h-4 w-4 accent-[#1f4739]"
            />
            <span>
              {kind === 'hotel'
                ? `Langsung pilih untuk Malam ${activeNight}`
                : `Langsung masukkan ke Hari ${activeDay}`}
            </span>
          </label>

          {error && (
            <p className="rounded-2xl border border-[#e7c2c2] bg-[#fcecec] px-3 py-2 text-xs font-semibold text-[#9e2a2b]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="bubble-pill cursor-pointer rounded-full border border-[#ccd3cb] bg-[#fffdf8] px-4 py-2 text-xs font-bold text-[#3c4e46]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy || !parsedCoords}
              className="bubble-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1f4739] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_#132c23] hover:bg-[#16342a] disabled:opacity-50"
            >
              <MapPinPlus className="h-3.5 w-3.5" />
              {busy ? 'Menyimpan...' : 'Simpan & Taruh di Peta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
