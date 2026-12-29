import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { BudgetCategory, BudgetLine, TripDetail } from '../lib/types';
import { CATEGORY_COLORS, CATEGORY_LABELS, formatRp } from '../lib/format';

interface BudgetViewProps {
  tripDetail: TripDetail;
  onUpdateBudgetCap: (cap: number) => Promise<void>;
  onSaveOverride: (lineKey: string, unitPrice: number, qty: number, notes?: string) => Promise<void>;
  onResetOverride: (lineKey: string) => Promise<void>;
  onAddCustom: (payload: {
    category: BudgetCategory;
    title: string;
    qty: number;
    unitLabel: string;
    unitPrice: number;
    notes?: string;
  }) => Promise<void>;
  onUpdateCustom: (id: string, patch: { title?: string; qty?: number; unitPrice?: number }) => Promise<void>;
  onDeleteCustom: (id: string) => Promise<void>;
}

const ORDER: BudgetCategory[] = ['kereta', 'hotel', 'transport', 'htm', 'kuliner', 'lainnya'];

export function BudgetView({
  tripDetail,
  onUpdateBudgetCap,
  onSaveOverride,
  onResetOverride,
  onAddCustom,
  onUpdateCustom,
  onDeleteCustom,
}: BudgetViewProps) {
  const { trip, budgetLines, budgetSummary } = tripDetail;
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState(0);
  const [draftQty, setDraftQty] = useState(1);
  const [capInput, setCapInput] = useState(String(trip.budgetCap));

  const [showAdd, setShowAdd] = useState(false);
  const [newCat, setNewCat] = useState<BudgetCategory>('transport');
  const [newTitle, setNewTitle] = useState('');
  const [newQty, setNewQty] = useState(1);
  const [newUnit, setNewUnit] = useState('trip');
  const [newPrice, setNewPrice] = useState(50000);
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = (line: BudgetLine) => {
    setEditingKey(line.lineKey);
    setDraftPrice(line.unitPrice);
    setDraftQty(line.qty);
  };

  const commitEdit = async (line: BudgetLine) => {
    setSaving(true);
    try {
      if (line.isCustom && line.customItemId) {
        await onUpdateCustom(line.customItemId, { qty: draftQty, unitPrice: draftPrice });
      } else {
        await onSaveOverride(line.lineKey, draftPrice, draftQty);
      }
      setEditingKey(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustom = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      await onAddCustom({
        category: newCat,
        title: newTitle.trim(),
        qty: newQty,
        unitLabel: newUnit.trim() || 'paket',
        unitPrice: newPrice,
        notes: newNotes.trim(),
      });
      setNewTitle('');
      setNewNotes('');
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Kategori', 'Komponen', 'Qty', 'Satuan', 'Harga Satuan (Rp)', 'Subtotal (Rp)', 'Status', 'Catatan'];
    const rows = budgetLines.map((l) => [
      CATEGORY_LABELS[l.category],
      `"${l.title.replace(/"/g, '""')}"`,
      String(l.qty),
      l.unitLabel,
      String(l.unitPrice),
      String(l.subtotal),
      l.isCustom ? 'Tambahan' : l.isEdited ? 'Diedit Manual' : 'Estimasi Referensi',
      `"${(l.notes || '').replace(/"/g, '""')}"`,
    ]);
    rows.push(['TOTAL', `"${trip.title}"`, '', '', '', String(budgetSummary.total), '', '']);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budget-${trip.cityId}-${trip.startDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isOver = budgetSummary.overBudgetAmount > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#132623]">Perencanaan Budget Lengkap &amp; Bisa Diedit</h2>
          <p className="mt-0.5 text-sm text-[#5a6c68]">
            Semua angka referensi internet otomatis terhitung dari tiket, hotel, destinasi, kuliner, &amp; GoCar yang Anda pilih — klik tombol edit di baris mana pun untuk ubah sesuai anggaran sendiri.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="cursor-pointer inline-flex items-center gap-1.5 border border-[#dce1dd] bg-white px-3.5 py-2 text-xs font-semibold text-[#132623] hover:bg-[#f5f6f4]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="cursor-pointer inline-flex items-center gap-1.5 bg-[#0e5a50] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a463e]"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Biaya Sendiri
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid divide-y divide-[#dce1dd] border border-[#dce1dd] bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-4">
          <span className="flex items-center gap-1.5 text-xs font-medium text-[#5a6c68]">
            <Wallet className="h-3.5 w-3.5 text-[#0e5a50]" /> Total Estimasi Keseluruhan
          </span>
          <p className="num-tabular mt-1 text-2xl font-bold text-[#132623]">{formatRp(budgetSummary.total)}</p>
          <p className="num-tabular mt-0.5 text-xs text-[#435551]">
            Rata-rata {formatRp(budgetSummary.perPerson)} / orang ({trip.adults} dewasa + {trip.children} anak)
          </p>
        </div>

        <div className="p-4">
          <span className="block text-xs font-medium text-[#5a6c68]">Target Batas Budget (Bisa Diedit)</span>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              type="number"
              min={0}
              step={250000}
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              className="num-tabular w-full border border-[#dce1dd] px-3 py-1.5 text-sm font-semibold text-[#132623]"
              aria-label="Target batas budget"
            />
            <button
              type="button"
              onClick={() => onUpdateBudgetCap(Math.max(0, Number(capInput) || 0))}
              className="cursor-pointer shrink-0 border border-[#0e5a50] px-3 py-1.5 text-xs font-semibold text-[#0e5a50] hover:bg-[#e7f1ef]"
            >
              Terapkan
            </button>
          </div>
        </div>

        <div className={`p-4 ${isOver ? 'bg-[#fef3f2]' : 'bg-[#eaf5ef]'}`}>
          <span className={`flex items-center gap-1.5 text-xs font-semibold ${isOver ? 'text-[#b42318]' : 'text-[#156b45]'}`}>
            {isOver && <AlertTriangle className="h-3.5 w-3.5" />}
            {isOver ? 'Melebihi Target Budget' : 'Sisa Aman di Bawah Target'}
          </span>
          <p className={`num-tabular mt-1 text-2xl font-bold ${isOver ? 'text-[#b42318]' : 'text-[#156b45]'}`}>
            {formatRp(isOver ? budgetSummary.overBudgetAmount : budgetSummary.remainingBudget)}
          </p>
          <p className="mt-0.5 text-xs text-[#435551]">
            {budgetSummary.editedCount} baris disesuaikan manual
          </p>
        </div>
      </div>

      {/* Add custom budget item */}
      {showAdd && (
        <form onSubmit={handleAddCustom} className="space-y-4 border border-[#0e5a50] bg-white p-5">
          <h3 className="text-sm font-bold text-[#132623]">Tambah Komponen Budget Sendiri</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Kategori</span>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as BudgetCategory)}
                className="w-full border border-[#dce1dd] bg-white px-3 py-2 text-sm"
              >
                {ORDER.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Nama Item</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Misal: GoCar Bandara / Tol / Oleh-oleh / P3K"
                className="w-full border border-[#dce1dd] px-3 py-2 text-sm"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Qty</span>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={newQty}
                onChange={(e) => setNewQty(Math.max(0.5, Number(e.target.value) || 1))}
                className="num-tabular w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Satuan</span>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="trip / hari / paket"
                className="w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Harga Satuan (Rp)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={newPrice}
                onChange={(e) => setNewPrice(Math.max(0, Number(e.target.value) || 0))}
                className="num-tabular w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>
            <label className="block sm:col-span-3 lg:col-span-4">
              <span className="mb-1 block text-xs font-medium text-[#435551]">Catatan</span>
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Catatan singkat (opsional)"
                className="w-full border border-[#dce1dd] px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="cursor-pointer border border-[#dce1dd] px-4 py-1.5 text-xs font-medium text-[#435551]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer bg-[#0e5a50] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0a463e] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Item'}
            </button>
          </div>
        </form>
      )}

      {/* Grouped Editable Ledger */}
      <div className="space-y-4">
        {ORDER.map((cat) => {
          const rows = budgetLines.filter((l) => l.category === cat);
          if (rows.length === 0) return null;
          const catSubtotal = rows.reduce((s, r) => s + r.subtotal, 0);

          return (
            <section key={cat} className="overflow-hidden border border-[#dce1dd] bg-white">
              <div className="flex items-center justify-between border-b border-[#dce1dd] bg-[#f5f6f4] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                  />
                  <h3 className="text-sm font-bold text-[#132623]">{CATEGORY_LABELS[cat]}</h3>
                </div>
                <span className="num-tabular text-sm font-bold text-[#132623]">{formatRp(catSubtotal)}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ecefec] text-[11px] font-semibold uppercase tracking-wide text-[#5a6c68]">
                      <th className="px-4 py-2">Komponen Biaya</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Harga Satuan</th>
                      <th className="px-4 py-2 text-right">Subtotal</th>
                      <th className="px-4 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ecefec]">
                    {rows.map((l) => {
                      const isEditing = editingKey === l.lineKey;
                      return (
                        <tr key={l.lineKey} className={l.isEdited ? 'bg-[#f7fafd]' : 'hover:bg-[#fafbfa]'}>
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-[#132623]">{l.title}</span>
                              {l.isCustom ? (
                                <span className="bg-[#eef4fa] px-1.5 py-0.5 text-[10px] font-medium text-[#1e4d7b]">
                                  Tambahan
                                </span>
                              ) : l.isEdited ? (
                                <span className="bg-[#eef4fa] px-1.5 py-0.5 text-[10px] font-medium text-[#1e4d7b]">
                                  Diedit Manual
                                </span>
                              ) : (
                                <span className="bg-[#eaf5ef] px-1.5 py-0.5 text-[10px] font-medium text-[#156b45]">
                                  Ref. Estimasi
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#5a6c68]">{l.subtitle}</p>
                            {l.sourceName && (
                              <div className="mt-1 flex items-center gap-1 text-[10px] text-[#5a6c68]">
                                <span>Sumber: {l.sourceName}</span>
                                {l.sourceUrl && (
                                  <a
                                    href={l.sourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#0e5a50] hover:underline"
                                    aria-label={`Buka sumber ${l.sourceName}`}
                                  >
                                    <ExternalLink className="inline h-3 w-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="num-tabular whitespace-nowrap px-3 py-3 text-right align-top">
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                step={0.5}
                                value={draftQty}
                                onChange={(e) => setDraftQty(Math.max(0, Number(e.target.value) || 0))}
                                className="num-tabular w-16 border border-[#0e5a50] px-1.5 py-1 text-right text-xs"
                              />
                            ) : (
                              <span>
                                {l.qty} <span className="text-[#5a6c68]">{l.unitLabel}</span>
                              </span>
                            )}
                          </td>

                          <td className="num-tabular whitespace-nowrap px-3 py-3 text-right align-top">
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
                              <div>
                                <span className="font-medium text-[#132623]">{formatRp(l.unitPrice)}</span>
                                {!l.isCustom && l.isEdited && l.unitPrice !== l.referenceUnitPrice && (
                                  <span className="block text-[10px] text-[#5a6c68] line-through">
                                    {formatRp(l.referenceUnitPrice)}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="num-tabular whitespace-nowrap px-4 py-3 text-right align-top font-bold text-[#132623]">
                            {isEditing ? formatRp(draftQty * draftPrice) : formatRp(l.subtotal)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                            {isEditing ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => commitEdit(l)}
                                  disabled={saving}
                                  className="cursor-pointer bg-[#0e5a50] px-2.5 py-1 text-[11px] font-medium text-white"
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
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEdit(l)}
                                  className="cursor-pointer border border-[#dce1dd] p-1 text-[#435551] hover:border-[#0e5a50] hover:text-[#0e5a50]"
                                  title="Edit harga / jumlah"
                                  aria-label={`Edit ${l.title}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                {!l.isCustom && l.isEdited && (
                                  <button
                                    type="button"
                                    onClick={() => onResetOverride(l.lineKey)}
                                    className="cursor-pointer border border-[#dce1dd] p-1 text-[#1e4d7b] hover:bg-[#eef4fa]"
                                    title="Reset ke estimasi internet"
                                    aria-label={`Reset ${l.title}`}
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {l.isCustom && l.customItemId && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteCustom(l.customItemId!)}
                                    className="ml-1 cursor-pointer border border-[#dce1dd] p-1 text-[#b42318] hover:bg-[#fef3f2]"
                                    title="Hapus item"
                                    aria-label={`Hapus ${l.title}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
