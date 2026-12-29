import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { callPinAuthApi, supabase } from '../lib/supabase';

interface ChangePinModalProps {
  open: boolean;
  role: 'owner' | 'member';
  currentProfileKey: 'istri' | 'suami';
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function ChangePinModal({
  open,
  role,
  currentProfileKey,
  onClose,
  onSuccess,
}: ChangePinModalProps) {
  const [target, setTarget] = useState<'istri' | 'suami'>(currentProfileKey);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTarget(currentProfileKey);
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
      setError('');
    }
  }, [open, currentProfileKey]);

  if (!open) return null;

  const needsOld = target === currentProfileKey;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsOld && oldPin.length !== 6) {
      setError('Masukkan PIN lama (6 digit angka) dengan benar.');
      return;
    }
    if (newPin.length !== 6) {
      setError('PIN baru harus tepat 6 digit angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('Konfirmasi PIN baru tidak cocok.');
      return;
    }

    setBusy(true);
    try {
      const { data: sessWrap } = await supabase.auth.getSession();
      const token = sessWrap?.session?.access_token;
      if (!token) throw new Error('Sesi login tidak aktif. Silakan keluar lalu masuk ulang.');

      const { ok, data } = await callPinAuthApi(
        {
          action: 'change_pin',
          target_profile_key: target,
          current_pin: needsOld ? oldPin : undefined,
          new_pin: newPin,
        },
        token,
      );

      if (!ok || !data?.ok) {
        throw new Error(data?.error || 'Gagal memperbarui PIN.');
      }

      const label = target === 'istri' ? 'Istri' : 'Suami';
      onSuccess(`PIN Akun ${label} berhasil diperbarui!`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui PIN.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1b12]/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border-2 border-[#cbb492] bg-[#fffcf7] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#563522] text-[#fffcf7]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#2b1b12]">Ganti PIN Keluarga</h3>
              <p className="text-[11px] text-[#6b5847]">Wajib 6 digit angka</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog ganti PIN"
            className="cursor-pointer rounded p-1 text-[#725947] hover:bg-[#f0e4d4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 rounded-lg border border-[#c3d3b8] bg-[#edf3ea] px-3 py-2 text-[11px] leading-relaxed text-[#2b4732]">
          PIN ini <strong>khusus untuk Darrigo</strong> dan <strong>tidak mengubah PIN Elfoody</strong> Anda.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {role === 'owner' && (
            <div>
              <span className="mb-1 block text-xs font-bold text-[#543d2d]">Akun yang Diganti</span>
              <div className="grid grid-cols-2 gap-2">
                {(['istri', 'suami'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setTarget(k);
                      setError('');
                    }}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                      target === k
                        ? 'border-[#563522] bg-[#563522] text-white'
                        : 'border-[#d8c7ae] bg-[#faf5ea] text-[#543d2d] hover:bg-[#efe4d2]'
                    }`}
                  >
                    {k === 'istri' ? 'Akun Istri' : 'Akun Suami'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {needsOld && (
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-[#543d2d]">PIN Lama (6 digit)</span>
              <input
                type={showDigits ? 'text' : 'password'}
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                className="num-tabular w-full rounded-lg border border-[#c9b495] bg-white px-3 py-2.5 text-sm font-bold tracking-[0.25em] text-[#2b1b12]"
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#543d2d]">PIN Baru (6 digit)</span>
            <input
              type={showDigits ? 'text' : 'password'}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="num-tabular w-full rounded-lg border border-[#c9b495] bg-white px-3 py-2.5 text-sm font-bold tracking-[0.25em] text-[#2b1b12]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#543d2d]">Ulangi PIN Baru</span>
            <input
              type={showDigits ? 'text' : 'password'}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="num-tabular w-full rounded-lg border border-[#c9b495] bg-white px-3 py-2.5 text-sm font-bold tracking-[0.25em] text-[#2b1b12]"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowDigits((s) => !s)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#6b5847] hover:text-[#2b1b12]"
          >
            {showDigits ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showDigits ? 'Sembunyikan angka PIN' : 'Tampilkan angka PIN'}
          </button>

          {error && (
            <p className="rounded-lg border border-[#e7c2c2] bg-[#fcecec] px-3 py-2 text-xs font-semibold text-[#9e2a2b]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[#d8c7ae] bg-[#fffcf7] px-3.5 py-2 text-xs font-bold text-[#543d2d] hover:bg-[#f0e4d4]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#563522] px-4 py-2 text-xs font-bold text-white hover:bg-[#3f2617] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {busy ? 'Menyimpan...' : 'Simpan PIN Baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
