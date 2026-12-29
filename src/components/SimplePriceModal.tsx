import { useState } from 'react';
import { CheckCircle2, ExternalLink, RefreshCw, ShieldAlert, X } from 'lucide-react';
import type { LiveCheckResult, PricingOverview } from '../lib/types';
import { formatDateId, formatRp } from '../lib/format';

export function SimplePriceModal({
  open,
  overview,
  liveCheck,
  checking,
  onClose,
  onRunCheck,
  onUpdatePrice,
}: {
  open: boolean;
  overview: PricingOverview | null;
  liveCheck: LiveCheckResult | null;
  checking: boolean;
  onClose: () => void;
  onRunCheck: () => Promise<void>;
  onUpdatePrice: (payload: {
    entityType: 'destination' | 'train' | 'hotel' | 'dining' | 'transport';
    id: string;
    newPrice: number;
    weekendPrice?: number;
  }) => Promise<void>;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [val, setVal] = useState(0);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172620]/45 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border-2 border-[#9fb0a5] bg-[#fffdf8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#dde3dc] bg-[#e9e7de] px-5 py-3.5">
          <div>
            <h3 className="text-base font-extrabold text-[#172620]">Update Harga HTM &amp; Tiket Terbaru</h3>
            <p className="text-xs text-[#5a6b63]">
              Cek portal resmi atau langsung koreksi angka jika ada perubahan tarif.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded p-1 text-[#1f4739] hover:bg-[#d8dfd8]"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#ccd3cb] bg-[#f6f4ec] p-3">
            <span className="text-xs text-[#3c4e46]">
              Referensi awal diverifikasi dari riset internet 2025–2026 (terakhir dicek 28 Des 2026).
            </span>
            <button
              type="button"
              onClick={onRunCheck}
              disabled={checking}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded bg-[#1f4739] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#16342a] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Mengecek...' : 'Cek Portal Resmi Live'}
            </button>
          </div>

          {liveCheck && (
            <div className="space-y-1.5 rounded-md border border-[#ccd3cb] bg-white p-3 text-xs">
              <p className="font-bold text-[#172620]">
                Status Portal ({liveCheck.reachableCount}/{liveCheck.totalCount} aktif)
              </p>
              {liveCheck.checks.map((c) => (
                <div key={c.url} className="flex items-center justify-between gap-2 border-t border-[#efe5d6] pt-1.5">
                  <span className="flex items-center gap-1.5 text-[#3c4e46]">
                    {c.reachable ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2b6e52]" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-[#c46b2f]" />
                    )}
                    {c.name}
                  </span>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-bold text-[#9a4f1c] hover:underline"
                  >
                    Buka <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ))}
            </div>
          )}

          {overview && (
            <div className="divide-y divide-[#efe5d6] rounded-md border border-[#ccd3cb] bg-white">
              {overview.items.slice(0, 28).map((item) => {
                const key = `${item.entityType}:${item.id}`;
                const editing = editingId === key;
                return (
                  <div key={key} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-[#172620]">{item.name}</p>
                      <p className="text-[11px] text-[#5d6e66]">
                        {item.category} · dicek {formatDateId(item.lastVerifiedAt)}
                      </p>
                    </div>
                    {editing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step={5000}
                          value={val}
                          onChange={(e) => setVal(Math.max(0, Number(e.target.value) || 0))}
                          className="num-tabular w-24 rounded border border-[#1f4739] px-2 py-1 text-right text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await onUpdatePrice({
                              entityType: item.entityType,
                              id: item.id,
                              newPrice: val,
                            });
                            setEditingId(null);
                          }}
                          className="cursor-pointer rounded bg-[#2b6e52] px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Simpan
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="num-tabular font-bold text-[#1f4739]">
                          {formatRp(item.currentPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(key);
                            setVal(item.currentPrice);
                          }}
                          className="cursor-pointer rounded border border-[#ccd3cb] px-2 py-1 text-[11px] font-semibold text-[#3c4e46] hover:bg-[#f3f1e9]"
                        >
                          Ubah
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
