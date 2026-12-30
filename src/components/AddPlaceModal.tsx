import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  MapPin,
  MapPinPlus,
  Search,
  Utensils,
  X,
} from 'lucide-react';
import { inferJogjaZone, parseCoordsInput } from '../lib/jogjaGeo';
import { formatRp, ZONE_LABELS } from '../lib/format';
import { inferPlaceAutoMeta } from '../lib/placeMetadata';
import {
  buildGoogleMapsCoordUrl,
  buildGoogleMapsSearchUrl,
  resolveGoogleMapsLink,
  resolveSearchResultCoords,
  searchPlaces,
  type PlaceSearchResult,
} from '../lib/placeSearch';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedResult, setSelectedResult] = useState<PlaceSearchResult | null>(null);

  const [showManual, setShowManual] = useState(false);
  const [coordInput, setCoordInput] = useState('');
  const [resolvingLink, setResolvingLink] = useState(false);
  const [resolvedFromLink, setResolvedFromLink] = useState<{ lat: number; lng: number; name?: string } | null>(null);

  const [kind, setKind] = useState<'destination' | 'hotel' | 'dining'>('destination');
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [openHours, setOpenHours] = useState('');
  const [notes, setNotes] = useState('');
  const [autoSelect, setAutoSelect] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSearchError('');
  }, [open]);

  // Debounced live search when user types >= 3 chars
  useEffect(() => {
    if (!open) return;
    const q = searchQuery.trim();
    if (q.length < 3 || selectedResult?.name === q) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      if (/^https?:\/\//i.test(q)) {
        await tryResolveMapLink(q);
        return;
      }
      setSearching(true);
      setSearchError('');
      try {
        const list = await searchPlaces(q, cityName, ctrl.signal);
        setResults(list);
        setHasSearched(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError(err instanceof Error ? err.message : 'Gagal mencari lokasi.');
        }
      } finally {
        setSearching(false);
      }
    }, 420);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [open, searchQuery, cityName, selectedResult?.name]);

  const manualCoords = useMemo(() => parseCoordsInput(coordInput), [coordInput]);
  const activeCoords = useMemo(() => {
    if (selectedResult && typeof selectedResult.lat === 'number' && typeof selectedResult.lng === 'number') {
      return { lat: selectedResult.lat, lng: selectedResult.lng };
    }
    if (resolvedFromLink) return { lat: resolvedFromLink.lat, lng: resolvedFromLink.lng };
    if (manualCoords) return manualCoords;
    return null;
  }, [selectedResult, resolvedFromLink, manualCoords]);

  const autoMeta = useMemo(() => {
    const label = selectedResult?.categoryLabel || '';
    const n = name.trim() || selectedResult?.name || '';
    if (!n) return null;
    return inferPlaceAutoMeta(n, kind, label);
  }, [name, selectedResult?.name, selectedResult?.categoryLabel, kind]);

  const inferredZone = useMemo(
    () => (activeCoords && isJogja ? inferJogjaZone(activeCoords.lat, activeCoords.lng) : 'pusat'),
    [activeCoords, isJogja],
  );

  if (!open) return null;

  const tryResolveMapLink = async (raw: string) => {
    if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.com)/i.test(raw.trim())) {
      return false;
    }
    setResolvingLink(true);
    setSearchError('');
    try {
      const resolved = await resolveGoogleMapsLink(raw.trim());
      if (resolved) {
        const placeName = resolved.name || name.trim() || 'Lokasi Google Maps';
        const meta = inferPlaceAutoMeta(placeName, kind, 'Google Maps');
        setResolvedFromLink(resolved);
        setSelectedResult({
          id: `gmaps-${resolved.lat.toFixed(4)}-${resolved.lng.toFixed(4)}`,
          name: placeName,
          address: `Dari link Google Maps (${resolved.lat.toFixed(5)}, ${resolved.lng.toFixed(5)})`,
          lat: resolved.lat,
          lng: resolved.lng,
          suggestedKind: kind,
          categoryLabel: 'Google Maps',
          source: 'arcgis',
        });
        if (resolved.name && !name.trim()) setName(resolved.name);
        setPrice(meta.estimatedPrice);
        setOpenHours(meta.openHours);
        return true;
      }
      setSearchError('Link Google Maps belum terbaca koordinatnya — coba salin koordinat atau ketik nama tempat.');
      return true;
    } finally {
      setResolvingLink(false);
    }
  };

  const runSearchNow = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchError('Ketik minimal 2 huruf nama tempat.');
      return;
    }
    if (await tryResolveMapLink(q)) return;
    setSearching(true);
    setSearchError('');
    setResolvedFromLink(null);
    try {
      const list = await searchPlaces(q, cityName);
      setResults(list);
      setHasSearched(true);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Gagal mencari lokasi.');
    } finally {
      setSearching(false);
    }
  };

  const handlePickResult = async (item: PlaceSearchResult) => {
    setError('');
    setResolvingLink(true);
    try {
      const resolved = await resolveSearchResultCoords(item);
      if (!resolved) {
        setError('Koordinat lokasi ini gagal diambil — coba pilih hasil lain atau tempel link Google Maps.');
        return;
      }
      const hydrated: PlaceSearchResult = {
        ...item,
        lat: resolved.lat,
        lng: resolved.lng,
        address: resolved.address || item.address,
        suggestedKind: resolved.suggestedKind || item.suggestedKind,
        categoryLabel: resolved.categoryLabel || item.categoryLabel,
      };
      const meta = inferPlaceAutoMeta(hydrated.name, hydrated.suggestedKind, hydrated.categoryLabel);
      setSelectedResult(hydrated);
      setName(hydrated.name);
      setKind(hydrated.suggestedKind);
      setPrice(meta.estimatedPrice);
      setOpenHours(meta.openHours);
      setCoordInput('');
      setNotes(hydrated.address);
    } finally {
      setResolvingLink(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Cari & pilih tempat dulu, atau isi nama tempat.');
      return;
    }
    if (!activeCoords) {
      setError('Pilih salah satu hasil pencarian di atas (atau masukkan koordinat manual).');
      return;
    }

    setBusy(true);
    try {
      await onSubmit({
        cityId,
        kind,
        name: name.trim(),
        zone: inferredZone,
        category:
          kind === 'hotel'
            ? 'Penginapan'
            : kind === 'dining'
              ? 'Kuliner'
              : selectedResult?.categoryLabel || 'Wisata',
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        price: Math.max(0, Number(price) || 0),
        openHours: openHours.trim(),
        notes: notes.trim(),
        autoSelect,
      });
      setSearchQuery('');
      setResults([]);
      setHasSearched(false);
      setSelectedResult(null);
      setResolvedFromLink(null);
      setCoordInput('');
      setName('');
      setPrice(0);
      setOpenHours('');
      setNotes('');
      setShowManual(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tempat baru.');
    } finally {
      setBusy(false);
    }
  };

  const googleFallbackUrl = buildGoogleMapsSearchUrl(searchQuery || name || cityName, cityName);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172620]/45 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="bubble-card max-h-[92dvh] w-full max-w-md overflow-y-auto border-2 border-[#b3bfb6] bg-[#fffdf8] p-4 shadow-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1f4739] text-white">
              <Search className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#172620]">Cari &amp; Tambah Tempat</h3>
              <p className="text-[11px] text-[#5a6b63]">
                Ketik nama wisata, penginapan, atau resto di <strong>{cityName}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-[#5d6e66] hover:bg-[#e4ece7]"
            aria-label="Tutup dialog cari tempat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {/* Primary Live Search Input */}
          <div>
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5d6e66]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (selectedResult) setSelectedResult(null);
                    setError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void runSearchNow();
                    }
                  }}
                  placeholder="Ketik nama tempat atau tempel link Google Maps..."
                  className="w-full rounded-full border-2 border-[#b3bfb6] bg-white py-2.5 pl-9 pr-3 text-sm text-[#172620] focus:border-[#1f4739]"
                  autoFocus
                />
              </div>
              <button
                type="button"
                onClick={() => void runSearchNow()}
                disabled={searching}
                className="bubble-pill shrink-0 cursor-pointer rounded-full bg-[#1f4739] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#16342a] disabled:opacity-60"
              >
                {searching || resolvingLink ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cari'}
              </button>
            </div>

            {searchError && (
              <p className="mt-1.5 text-[11px] font-semibold text-[#9e2a2b]">{searchError}</p>
            )}

            {/* Live Search Results */}
            {results.length > 0 && !selectedResult && (
              <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto rounded-2xl border border-[#d2dbd3] bg-[#f6f4ec] p-2">
                <p className="px-1 text-[10px] font-bold uppercase tracking-wide text-[#5a6b63]">
                  Pilih lokasi yang sesuai ({results.length})
                </p>
                {results.map((item) => {
                  const badgeBg =
                    item.suggestedKind === 'hotel'
                      ? 'bg-[#f9f1de] text-[#926b17]'
                      : item.suggestedKind === 'dining'
                        ? 'bg-[#faeee3] text-[#9a4f1c]'
                        : 'bg-[#e3efe9] text-[#1f533d]';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={resolvingLink}
                      onClick={() => void handlePickResult(item)}
                      className="flex w-full cursor-pointer items-start gap-2 rounded-xl border border-[#dde3dc] bg-white px-3 py-2 text-left transition-colors hover:border-[#1f4739] hover:bg-[#eef4f0] disabled:opacity-60"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c46b2f]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#172620]">{item.name}</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${badgeBg}`}>
                            {item.categoryLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[10px] text-[#5a6b63]">{item.address}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {hasSearched && results.length === 0 && !searching && !selectedResult && (
              <div className="mt-2 rounded-2xl border border-[#e5d6b8] bg-[#fdf6ea] p-3 text-xs text-[#5a410b]">
                <p className="font-semibold">Belum ketemu di indeks peta terbuka untuk &ldquo;{searchQuery}&rdquo;.</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <a
                    href={googleFallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-[#1f4739] px-3 py-1 text-[11px] font-bold text-white"
                  >
                    Cari di Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowManual(true)}
                    className="cursor-pointer rounded-full border border-[#cbb06c] bg-white px-3 py-1 text-[11px] font-bold text-[#5a410b]"
                  >
                    Input manual
                  </button>
                </div>
              </div>
            )}

            {/* Selected Location Card with Auto-Filled Price, Hours & Facilities */}
            {selectedResult && (
              <div className="mt-2 rounded-2xl border-2 border-[#2b6e52] bg-[#e3efe9]/65 p-3">
                <div className="flex items-start gap-2.5">
                  {autoMeta && (
                    <img
                      src={autoMeta.imageUrl}
                      alt={selectedResult.name}
                      className="h-16 w-20 shrink-0 rounded-xl bg-[#d5dfd8] object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <p className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#1f533d]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Lokasi Dipilih
                        {isJogja ? ` · ${ZONE_LABELS[inferredZone] || inferredZone}` : ''}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedResult(null)}
                        className="shrink-0 cursor-pointer rounded-full border border-[#9fb592] bg-white px-2 py-0.5 text-[10px] font-bold text-[#1f4739]"
                      >
                        Ganti
                      </button>
                    </div>
                    <p className="mt-0.5 text-sm font-extrabold leading-snug text-[#172620]">
                      {selectedResult.name}
                    </p>
                    <p className="line-clamp-2 text-[10px] text-[#3c4e46]">{selectedResult.address}</p>
                  </div>
                </div>

                {autoMeta && (
                  <div className="mt-2.5 space-y-1.5 border-t border-[#b8d0c2] pt-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <span className="num-tabular rounded-full bg-[#1f4739] px-2.5 py-0.5 font-extrabold text-white">
                        {price === 0
                          ? 'Gratis Masuk'
                          : kind === 'hotel'
                            ? `Est. ${formatRp(price)} / mlm`
                            : `Est. ${formatRp(price)} / org`}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#3c4e46]">
                        {openHours || autoMeta.openHours}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {autoMeta.facilities.map((f) => (
                        <span
                          key={f}
                          className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#1f4739] ring-1 ring-[#bdd2c5]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                    <p className="text-[10px] text-[#2b6e52]">
                      {autoMeta.matchedKnown
                        ? '✓ Estimasi 2025–2026 & fasilitas diisi otomatis (bisa diedit di bawah).'
                        : 'ⓘ Estimasi otomatis berdasarkan kategori — silakan sesuaikan harga asli bila perlu.'}
                    </p>
                  </div>
                )}

                {typeof selectedResult.lat === 'number' && typeof selectedResult.lng === 'number' && (
                  <a
                    href={buildGoogleMapsCoordUrl(selectedResult.lat, selectedResult.lng)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#1f4739] underline decoration-[#2b6e52]/40 underline-offset-2"
                  >
                    Cek foto, ulasan &amp; harga terbaru di Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {/* Compact note + Google Maps peek shortcut */}
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#5d6e66]">
              <span>Cari via ArcGIS + Peta Terbuka · bisa juga tempel link share Google Maps.</span>
              <a
                href={googleFallbackUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-[#1f4739] hover:underline"
              >
                Buka Google Maps <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
          </div>

          {/* Kind Toggle Pills */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">Simpan Sebagai</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['destination', 'Wisata', MapPin, '#2b6e52'],
                  ['hotel', 'Penginapan', BedDouble, '#926b17'],
                  ['dining', 'Makan', Utensils, '#c46b2f'],
                ] as const
              ).map(([k, lbl, Icon, bg]) => {
                const active = kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`bubble-pill inline-flex cursor-pointer items-center justify-center gap-1 rounded-full px-2.5 py-2 text-xs font-bold ${
                      active
                        ? 'text-white'
                        : 'border border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e4ece7]'
                    }`}
                    style={active ? { backgroundColor: bg } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{lbl}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#3c4e46]">Nama Tampilan di Peta</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Otomatis terisi saat memilih hasil pencarian"
              className="w-full rounded-2xl border border-[#b3bfb6] bg-white px-3.5 py-2 text-sm text-[#172620]"
              required
            />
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

          {/* Optional collapsed manual coordinate fallback */}
          <div className="rounded-2xl border border-[#e0e4de] bg-[#f6f4ec]/70 px-3 py-2">
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-between text-[11px] font-bold text-[#5a6b63]"
            >
              <span>Tidak ketemu? Input link / koordinat manual</span>
              {showManual ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showManual && (
              <div className="mt-2 space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={coordInput}
                    onChange={(e) => {
                      setCoordInput(e.target.value);
                      setSelectedResult(null);
                      setResolvedFromLink(null);
                      setError('');
                    }}
                    placeholder="Tempel link maps.app.goo.gl/... atau -6.1272, 106.8416"
                    className="min-w-0 flex-1 rounded-xl border border-[#b3bfb6] bg-white px-3 py-1.5 text-xs text-[#172620]"
                  />
                  {/^https?:\/\//i.test(coordInput.trim()) && (
                    <button
                      type="button"
                      disabled={resolvingLink}
                      onClick={() => void tryResolveMapLink(coordInput)}
                      className="shrink-0 cursor-pointer rounded-full bg-[#1f4739] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
                    >
                      {resolvingLink ? '...' : 'Baca Link'}
                    </button>
                  )}
                </div>
                {manualCoords && (
                  <p className="num-tabular inline-flex items-center gap-1 rounded-full bg-[#e3efe9] px-2 py-0.5 text-[10px] font-bold text-[#1f533d]">
                    <CheckCircle2 className="h-3 w-3" /> Koordinat terbaca: {manualCoords.lat.toFixed(4)}, {manualCoords.lng.toFixed(4)}
                  </p>
                )}
              </div>
            )}
          </div>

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

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="bubble-pill cursor-pointer rounded-full border border-[#ccd3cb] bg-[#fffdf8] px-4 py-2 text-xs font-bold text-[#3c4e46]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy || !activeCoords}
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
