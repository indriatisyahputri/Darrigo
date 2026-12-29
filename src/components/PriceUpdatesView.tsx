import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  History,
  Pencil,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { LiveCheckResult, PricingItem, PricingOverview } from '../lib/types';
import { formatDateId, formatRp } from '../lib/format';

interface PriceUpdatesViewProps {
  overview: PricingOverview | null;
  liveCheckResult: LiveCheckResult | null;
  checking: boolean;
  onRunLiveCheck: () => Promise<void>;
  onUpdatePrice: (payload: {
    entityType: PricingItem['entityType'];
    id: string;
    newPrice: number;
    weekendPrice?: number;
    note?: string;
  }) => Promise<void>;
}

const TYPE_LABELS: Record<PricingItem['entityType'], string> = {
  destination: 'HTM Destinasi',
  train: 'Tiket Kereta',
  hotel: 'Hotel',
  dining: 'Kuliner',
  transport: 'GoCar & Rental',
};

export function PriceUpdatesView({
  overview,
  liveCheckResult,
  checking,
  onRunLiveCheck,
  onUpdatePrice,
}: PriceUpdatesViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | PricingItem['entityType']>('all');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState(0);
  const [draftWeekend, setDraftWeekend] = useState(0);
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!overview) return [];
    return overview.items.filter((i) => typeFilter === 'all' || i.entityType === typeFilter);
  }, [overview, typeFilter]);

  const handleSave = async (item: PricingItem) => {
    setSaving(true);
    try {
      await onUpdatePrice({
        entityType: item.entityType,
        id: item.id,
        newPrice: draftPrice,
        weekendPrice: item.entityType === 'destination' ? draftWeekend : undefined,
        note: draftNote || 'Update tarif terbaru setelah cek sumber resmi.',
      });
      setEditingKey(null);
      setDraftNote('');
    } finally {
      setSaving(false);
    }
  };

  if (!overview) {
    return (
      <div className="border border-[#dce1dd] bg-white p-8 text-center text-sm text-[#5a6c68]">
        Memuat data pembaruan harga...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">Pusat Pembaruan Harga &amp; Sumber Resmi</h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Pantau tanggal verifikasi setiap HTM, tiket kereta KAI, hotel, kuliner, dan GoCar. Perbarui kapan saja agar seluruh rencana otomatis ikut harga terbaru.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunLiveCheck}
          disabled={checking}
          className="cursor-pointer inline-flex shrink-0 items-center gap-2 bg-[#0e5a50] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a463e] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Mengecek Portal Resmi...' : 'Cek Ketersediaan Sumber Live'}
        </button>
      </div>

      {/* Freshness stats */}
      <div className="grid grid-cols-3 divide-x divide-[#dce1dd] border border-[#dce1dd] bg-white">
        <div className="p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#5a6c68]">
            <span className="h-2.5 w-0.5 bg-[#156b45]" /> Terverifikasi Riset 2025–2026
          </span>
          <p className="num-tabular mt-1 text-2xl font-bold text-[#156b45]">{overview.counts.verified}</p>
        </div>
        <div className="p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#5a6c68]">
            <span className="h-0.5 w-3 border-t-2 border-dashed border-[#8f4707]" /> Estimasi Dinamis
          </span>
          <p className="num-tabular mt-1 text-2xl font-bold text-[#8f4707]">{overview.counts.estimated}</p>
        </div>
        <div className="p-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#5a6c68]">
            <span className="h-2 w-2 rounded-full bg-[#1e4d7b]" /> Diedit Manual Keluarga
          </span>
          <p className="num-tabular mt-1 text-2xl font-bold text-[#1e4d7b]">{overview.counts.override}</p>
        </div>
      </div>

      {/* Live check output */}
      {liveCheckResult && (
        <section className="border border-[#dce1dd] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce1dd] bg-[#f5f6f4] px-4 py-2.5">
            <h3 className="text-xs font-bold text-[#132623]">
              Hasil Pemeriksaan Portal Resmi ({liveCheckResult.reachableCount}/{liveCheckResult.totalCount} aktif)
            </h3>
            <span className="num-tabular text-[11px] text-[#5a6c68]">
              Dicek pukul {new Date(liveCheckResult.checkedAt).toLocaleTimeString('id-ID')}
            </span>
          </div>
          <p className="border-b border-[#ecefec] bg-[#fef4e6] px-4 py-2 text-xs text-[#8f4707]">
            {liveCheckResult.note}
          </p>
          <div className="divide-y divide-[#ecefec]">
            {liveCheckResult.checks.map((c) => (
              <div key={c.url} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <div className="flex items-start gap-2">
                  {c.reachable ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#156b45]" />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#8f4707]" />
                  )}
                  <div>
                    <p className="font-semibold text-[#132623]">{c.name}</p>
                    <p className="text-[11px] text-[#5a6c68]">{c.message}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num-tabular text-[11px] text-[#5a6c68]">
                    {c.httpStatus ? `HTTP ${c.httpStatus} · ${c.latencyMs}ms` : 'Tidak terjangkau'}
                  </span>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#0e5a50] hover:underline"
                  >
                    Buka Situs <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'destination', 'train', 'hotel', 'dining', 'transport'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`cursor-pointer px-3 py-1.5 text-xs font-medium ${
              typeFilter === t
                ? 'bg-[#132623] text-white'
                : 'border border-[#dce1dd] bg-white text-[#435551] hover:bg-[#f5f6f4]'
            }`}
          >
            {t === 'all' ? `Semua (${overview.items.length})` : TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Items table */}
      <div className="overflow-x-auto border border-[#dce1dd] bg-white">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#dce1dd] bg-[#f5f6f4] text-[11px] font-semibold uppercase tracking-wide text-[#5a6c68]">
              <th className="px-4 py-2.5">Item &amp; Sumber</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Harga Utama</th>
              <th className="px-3 py-2.5 text-right">Weekend / Maks</th>
              <th className="px-3 py-2.5">Dicek Terakhir</th>
              <th className="px-4 py-2.5 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ecefec]">
            {filtered.map((item) => {
              const key = `${item.entityType}:${item.id}`;
              const isEditing = editingKey === key;
              return (
                <tr key={key} className="hover:bg-[#fafbfa]">
                  <td className="px-4 py-3 align-top">
                    <p className="font-semibold text-[#132623]">{item.name}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#5a6c68]">
                      <span>{TYPE_LABELS[item.entityType]}</span>
                      <span>·</span>
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#0e5a50] hover:underline"
                      >
                        {item.sourceName} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </td>

                  <td className="px-3 py-3 align-top">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-semibold ${
                        item.priceStatus === 'override'
                          ? 'bg-[#eef4fa] text-[#1e4d7b]'
                          : item.priceStatus === 'verified'
                            ? 'bg-[#eaf5ef] text-[#156b45]'
                            : 'bg-[#fef4e6] text-[#8f4707]'
                      }`}
                    >
                      {item.priceStatus === 'override'
                        ? 'Diedit Manual'
                        : item.priceStatus === 'verified'
                          ? 'Terverifikasi'
                          : 'Estimasi'}
                    </span>
                  </td>

                  <td className="num-tabular px-3 py-3 text-right align-top">
                    {isEditing ? (
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(Math.max(0, Number(e.target.value) || 0))}
                        className="num-tabular w-28 border border-[#0e5a50] px-2 py-1 text-right text-xs"
                      />
                    ) : (
                      <span className="font-bold text-[#132623]">
                        {formatRp(item.currentPrice)}
                        <span className="block text-[10px] font-normal text-[#5a6c68]">{item.unitLabel}</span>
                      </span>
                    )}
                  </td>

                  <td className="num-tabular px-3 py-3 text-right align-top">
                    {isEditing && item.entityType === 'destination' ? (
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={draftWeekend}
                        onChange={(e) => setDraftWeekend(Math.max(0, Number(e.target.value) || 0))}
                        className="num-tabular w-28 border border-[#0e5a50] px-2 py-1 text-right text-xs"
                      />
                    ) : (
                      <span className="text-[#435551]">
                        {item.weekendPrice !== null ? formatRp(item.weekendPrice) : '—'}
                      </span>
                    )}
                  </td>

                  <td className="num-tabular whitespace-nowrap px-3 py-3 align-top text-[#5a6c68]">
                    {formatDateId(item.lastVerifiedAt)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                    {isEditing ? (
                      <div className="flex flex-col items-end gap-1.5">
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          placeholder="Catatan singkat"
                          className="w-40 border border-[#dce1dd] px-2 py-1 text-[11px]"
                        />
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => handleSave(item)}
                            disabled={saving}
                            className="cursor-pointer bg-[#0e5a50] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="cursor-pointer border border-[#dce1dd] px-2 py-1 text-[11px]"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKey(key);
                          setDraftPrice(item.currentPrice);
                          setDraftWeekend(item.weekendPrice ?? item.currentPrice);
                          setDraftNote('');
                        }}
                        className="cursor-pointer inline-flex items-center gap-1 border border-[#dce1dd] px-2.5 py-1 text-[11px] font-medium text-[#132623] hover:border-[#0e5a50] hover:text-[#0e5a50]"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Audit History */}
      <section className="border border-[#dce1dd] bg-white">
        <div className="flex items-center gap-2 border-b border-[#dce1dd] bg-[#f5f6f4] px-4 py-2.5">
          <History className="h-4 w-4 text-[#0e5a50]" />
          <h3 className="text-sm font-bold text-[#132623]">Riwayat Perubahan &amp; Pengecekan Harga</h3>
        </div>
        <div className="divide-y divide-[#ecefec]">
          {overview.history.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[#5a6c68]">Belum ada riwayat perubahan harga.</p>
          ) : (
            overview.history.slice(0, 12).map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <span className="font-semibold text-[#132623]">{h.entityName}</span>
                  <span className="ml-2 bg-[#ecefec] px-1.5 py-0.5 text-[10px] font-medium text-[#435551]">
                    {h.checkMode === 'live_check'
                      ? 'Cek Sumber'
                      : h.checkMode === 'manual'
                        ? 'Update Manual'
                        : 'Referensi Awal'}
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#5a6c68]">{h.note}</p>
                </div>
                <div className="num-tabular text-right">
                  {h.checkMode !== 'live_check' && (
                    <p className="font-semibold text-[#132623]">
                      {h.oldPrice !== h.newPrice
                        ? `${formatRp(h.oldPrice)} → ${formatRp(h.newPrice)}`
                        : formatRp(h.newPrice)}
                    </p>
                  )}
                  <p className="text-[10px] text-[#5a6c68]">{formatDateId(h.createdAt)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
