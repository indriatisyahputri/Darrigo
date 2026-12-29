import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Plus,
  Receipt,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { BudgetCategory, TripDetail } from '../lib/types';
import { CATEGORY_COLORS, CATEGORY_LABELS, formatRp, getDayDateLabel } from '../lib/format';

interface RealizationPanelProps {
  tripDetail: TripDetail;
  defaultPaidBy: string;
  onAddExpense: (payload: {
    stopKey?: string | null;
    dayNumber: number;
    category: BudgetCategory;
    title: string;
    amount: number;
    notes?: string;
    paidBy?: string;
  }) => Promise<void>;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

const SHORT_CAT_LABELS: Record<BudgetCategory, string> = {
  kereta: 'Kereta',
  transport: 'Transport',
  hotel: 'Hotel',
  htm: 'Tiket Wisata',
  kuliner: 'Makan / Jajan',
  lainnya: 'Lainnya / Di Jalan',
};

export function RealizationPanel({
  tripDetail,
  defaultPaidBy,
  onAddExpense,
  onDeleteExpense,
}: RealizationPanelProps) {
  const { trip, budgetSummary, actualExpenses } = tripDetail;

  const [dayNumber, setDayNumber] = useState(1);
  const [category, setCategory] = useState<BudgetCategory>('kuliner');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const estimatedTotal = budgetSummary.total;
  const actualTotal = useMemo(
    () => actualExpenses.reduce((s, e) => s + e.amount, 0),
    [actualExpenses],
  );
  const diff = actualTotal - estimatedTotal; // negative = hemat, positive = lebih
  const pct = estimatedTotal > 0 ? Math.min(130, Math.round((actualTotal / estimatedTotal) * 100)) : 0;

  const actualByCategory = useMemo(() => {
    const map: Record<BudgetCategory, number> = {
      kereta: 0,
      transport: 0,
      hotel: 0,
      htm: 0,
      kuliner: 0,
      lainnya: 0,
    };
    actualExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return map;
  }, [actualExpenses]);

  const byDay = useMemo(() => {
    return Array.from({ length: trip.daysCount }, (_, idx) => {
      const d = idx + 1;
      const items = actualExpenses.filter((e) => e.dayNumber === d);
      const total = items.reduce((s, x) => s + x.amount, 0);
      return { dayNumber: d, items, total };
    });
  }, [trip.daysCount, actualExpenses]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) return;
    setSaving(true);
    try {
      await onAddExpense({
        stopKey: null,
        dayNumber,
        category,
        title: title.trim(),
        amount,
        notes: notes.trim(),
        paidBy: defaultPaidBy,
      });
      setTitle('');
      setAmount(0);
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyReport = async () => {
    const lines: string[] = [
      `*REKAP BUDGET — ${trip.title.toUpperCase()}*`,
      `Estimasi Awal : ${formatRp(estimatedTotal)}`,
      `Realisasi     : ${formatRp(actualTotal)}`,
      `Selisih       : ${diff <= 0 ? `Hemat ${formatRp(Math.abs(diff))}` : `Lebih ${formatRp(diff)}`}`,
      '',
      '*Per Kategori:*',
      ...(Object.keys(CATEGORY_LABELS) as BudgetCategory[]).map((cat) => {
        const est = budgetSummary.byCategory[cat];
        const act = actualByCategory[cat];
        const d = act - est;
        const tag = act === 0 && est === 0 ? '-' : d < 0 ? `hemat ${formatRp(Math.abs(d))}` : d > 0 ? `lebih ${formatRp(d)}` : 'pas';
        return `- ${SHORT_CAT_LABELS[cat]}: est ${formatRp(est)} | aktual ${formatRp(act)} (${tag})`;
      }),
      '',
      '*Pengeluaran per Hari:*',
      ...byDay.flatMap((d) =>
        d.items.length === 0
          ? [`Hari ${d.dayNumber}: belum ada catatan`]
          : [
              `Hari ${d.dayNumber} (${formatRp(d.total)}):`,
              ...d.items.map((x) => `  • ${x.title}: ${formatRp(x.amount)}${x.paidBy ? ` [${x.paidBy}]` : ''}`),
            ],
      ),
    ];
    const txt = lines.join('\n');
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Hero Comparison Card: Estimasi vs Realisasi vs Selisih */}
      <div className="bubble-card grid gap-4 bg-[#1f4739] p-5 text-[#fffdf8] sm:grid-cols-3">
        <div>
          <span className="text-xs text-[#cfe0d8]">Estimasi Awal</span>
          <p className="num-tabular mt-1 text-2xl font-extrabold">{formatRp(estimatedTotal)}</p>
          <span className="text-[11px] text-[#cfe0d8]">{actualExpenses.length} transaksi dicatat</span>
        </div>

        <div className="sm:border-l sm:border-[#336552] sm:pl-5">
          <span className="text-xs text-[#cfe0d8]">Total Realisasi (Aktual)</span>
          <p className="num-tabular mt-1 text-2xl font-extrabold text-[#f4d5a6]">{formatRp(actualTotal)}</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#336552]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${diff > 0 ? 'bg-[#e3864b]' : 'bg-[#86c9a2]'}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
          <span className="num-tabular mt-1 block text-[11px] text-[#cfe0d8]">{pct}% dari estimasi</span>
        </div>

        <div className="flex flex-col justify-center sm:border-l sm:border-[#336552] sm:pl-5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
              diff > 0 ? 'text-[#f8b4ac]' : 'text-[#a3e0bc]'
            }`}
          >
            {diff > 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            {diff === 0 ? 'Pas Sesuai Estimasi' : diff < 0 ? 'Sisa / Lebih Hemat' : 'Melebihi Estimasi'}
          </span>
          <p className="num-tabular mt-1 text-2xl font-extrabold">
            {formatRp(Math.abs(diff))}
          </p>
          <button
            type="button"
            onClick={handleCopyReport}
            className="bubble-pill mt-2 inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full bg-[#fffdf8] px-3 py-1 text-[11px] font-bold text-[#1f4739] hover:bg-[#e3efe9]"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Rekap Tersalin!' : 'Salin Rekap WA'}
          </button>
        </div>
      </div>

      {/* Quick Add Spontaneous / En-Route Expense */}
      <form onSubmit={handleSubmit} className="bubble-card border border-[#ccd3cb] bg-[#fffdf8] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c46b2f] text-white">
            <Plus className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[#172620]">Catat Pengeluaran Aktual / Di Jalan</h3>
            <p className="text-[11px] text-[#5a6b63]">
              Untuk belanja dadakan di perjalanan (atau langsung catat per titik di <strong>5. Jadwal Rute</strong>)
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-5">
          <select
            value={dayNumber}
            onChange={(e) => setDayNumber(Number(e.target.value))}
            className="rounded-2xl border border-[#ccd3cb] bg-[#f6f4ec] px-3 py-2 text-xs font-bold text-[#172620]"
            aria-label="Pilih hari pengeluaran"
          >
            {Array.from({ length: trip.daysCount }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                Hari {d}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BudgetCategory)}
            className="rounded-2xl border border-[#ccd3cb] bg-[#f6f4ec] px-3 py-2 text-xs font-bold text-[#172620]"
            aria-label="Pilih kategori pengeluaran"
          >
            {(Object.keys(SHORT_CAT_LABELS) as BudgetCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {SHORT_CAT_LABELS[cat]}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Misal: Kopi rest area, Parkir, Bakpia..."
            className="rounded-2xl border border-[#ccd3cb] bg-white px-3 py-2 text-xs text-[#172620] sm:col-span-2"
            required
          />

          <input
            type="number"
            min={0}
            step={5000}
            value={amount || ''}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
            placeholder="Nominal Rp"
            className="num-tabular rounded-2xl border border-[#ccd3cb] bg-white px-3 py-2 text-xs font-bold text-[#172620]"
            required
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan singkat (opsional)"
            className="w-full max-w-sm rounded-2xl border border-[#ccd3cb] bg-white px-3 py-1.5 text-xs text-[#172620]"
          />
          <button
            type="submit"
            disabled={saving || !title.trim() || amount <= 0}
            className="bubble-pill cursor-pointer rounded-full bg-[#1f4739] px-4 py-2 text-xs font-bold text-white shadow-[0_3px_0_#132c23] hover:bg-[#16342a] disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : '+ Simpan Realisasi'}
          </button>
        </div>
      </form>

      {/* Category-by-Category Variance Comparison */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(CATEGORY_LABELS) as BudgetCategory[]).map((cat) => {
          const est = budgetSummary.byCategory[cat];
          const act = actualByCategory[cat];
          const delta = act - est;
          const catPct = est > 0 ? Math.min(100, Math.round((act / est) * 100)) : act > 0 ? 100 : 0;
          return (
            <div key={cat} className="bubble-tile border border-[#ccd3cb] bg-[#fffdf8] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#172620]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat] }} />
                  {SHORT_CAT_LABELS[cat]}
                </span>
                <span
                  className={`num-tabular rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    delta > 0
                      ? 'bg-[#fcecec] text-[#9e2a2b]'
                      : delta < 0
                        ? 'bg-[#e3efe9] text-[#1f533d]'
                        : 'bg-[#eae7dd] text-[#5a6b63]'
                  }`}
                >
                  {delta > 0 ? `+${formatRp(delta)}` : delta < 0 ? `−${formatRp(Math.abs(delta))}` : 'Pas'}
                </span>
              </div>

              <div className="num-tabular mt-2 flex items-baseline justify-between text-xs">
                <span className="text-[#5a6b63]">Est. {formatRp(est)}</span>
                <span className="font-extrabold text-[#172620]">Aktual {formatRp(act)}</span>
              </div>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e3e8e2]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${catPct}%`,
                    backgroundColor: delta > 0 ? '#c46b2f' : '#2b6e52',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Per-Day Actual Expense Breakdown */}
      <div className="space-y-3">
        {byDay.map((d) => (
          <section key={d.dayNumber} className="bubble-card overflow-hidden border border-[#ccd3cb] bg-[#fffdf8]">
            <div className="flex items-center justify-between bg-[#e9e7de] px-4 py-2.5">
              <h4 className="text-xs font-extrabold text-[#172620]">
                Hari {d.dayNumber} — {getDayDateLabel(trip.startDate, d.dayNumber)}
              </h4>
              <span className="num-tabular rounded-full bg-[#1f4739] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {formatRp(d.total)}
              </span>
            </div>

            {d.items.length === 0 ? (
              <p className="px-4 py-3 text-xs italic text-[#5d6e66]">Belum ada pengeluaran dicatat di Hari {d.dayNumber}.</p>
            ) : (
              <ul className="divide-y divide-[#dde3dc]">
                {d.items.map((exp) => (
                  <li key={exp.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Receipt className="h-3.5 w-3.5 shrink-0 text-[#c46b2f]" />
                        <span className="font-bold text-[#172620]">{exp.title}</span>
                        <span className="rounded-full bg-[#f6f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#3c4e46]">
                          {SHORT_CAT_LABELS[exp.category]}
                        </span>
                        {exp.paidBy && (
                          <span className="rounded-full bg-[#e3efe9] px-2 py-0.5 text-[10px] font-bold text-[#1f533d]">
                            {exp.paidBy}
                          </span>
                        )}
                      </div>
                      {exp.notes && <p className="mt-0.5 text-[11px] text-[#5a6b63]">{exp.notes}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="num-tabular font-extrabold text-[#172620]">{formatRp(exp.amount)}</span>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        className="cursor-pointer rounded-full p-1 text-[#9e2a2b] hover:bg-[#fcecec]"
                        aria-label={`Hapus pengeluaran ${exp.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
