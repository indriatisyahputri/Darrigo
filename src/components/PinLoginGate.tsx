import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { callPinAuthApi, supabase, type PinProfile } from '../lib/supabase';

interface PinLoginGateProps {
  onAuthenticated: () => Promise<void>;
}

export function PinLoginGate({ onAuthenticated }: PinLoginGateProps) {
  const [profile, setProfile] = useState<'istri' | 'suami'>(() =>
    localStorage.getItem('rencanalibur_last_pin_profile') === 'suami' ? 'suami' : 'istri',
  );
  const [profiles, setProfiles] = useState<PinProfile[]>([
    { profile_key: 'istri', display_name: 'Istri', role: 'owner', has_pin: false },
    { profile_key: 'suami', display_name: 'Suami', role: 'member', has_pin: false },
  ]);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [configured, setConfigured] = useState(true);

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [sameForBoth, setSameForBoth] = useState(true);
  const [otherPin, setOtherPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { ok, data } = await callPinAuthApi({ action: 'status' });
        if (alive && ok && data) {
          setConfigured(Boolean(data.any_configured ?? data.configured));
          if (Array.isArray(data.profiles) && data.profiles.length > 0) {
            setProfiles(data.profiles);
          }
        }
      } catch {
        // fallback cleanly
      } finally {
        if (alive) setStatusLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pin.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('PIN Darrigo harus tepat 6 digit angka.');
      return;
    }

    if (!configured) {
      if (cleaned !== confirmPin.replace(/\D/g, '')) {
        setError('Konfirmasi PIN tidak sama.');
        return;
      }
      if (!sameForBoth && otherPin.replace(/\D/g, '').length !== 6) {
        setError(`PIN untuk akun ${profile === 'istri' ? 'Suami' : 'Istri'} harus tepat 6 digit angka.`);
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      const payload = !configured
        ? {
            action: 'bootstrap',
            profile_key: profile,
            pin: cleaned,
            same_pin_for_both: sameForBoth,
            other_pin: sameForBoth ? cleaned : otherPin.replace(/\D/g, ''),
          }
        : {
            action: 'login',
            profile_key: profile,
            pin: cleaned,
          };

      const { ok, status, data } = await callPinAuthApi(payload);
      if (!ok || !data?.session?.access_token || !data?.session?.refresh_token) {
        if (!configured && status === 403) {
          setConfigured(true);
        }
        throw new Error(data?.error || 'PIN tidak cocok atau gagal terhubung ke server.');
      }

      localStorage.setItem('rencanalibur_last_pin_profile', profile);
      const { error: sessErr } = await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (sessErr) throw sessErr;

      setPin('');
      setConfirmPin('');
      setOtherPin('');
      setConfigured(true);
      await onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  if (!statusLoaded) {
    return (
      <div className="ios-safe-top ios-safe-bottom flex min-h-[100dvh] items-center justify-center bg-[#f3f1e9] p-6">
        <div className="w-full max-w-xs rounded-xl border border-[#ccd3cb] bg-[#fffdf8] p-6 text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#ccd3cb] border-t-[#1f4739]" />
          <p className="mt-3 text-xs font-semibold text-[#3c4e46]">Menyiapkan akses Darrigo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ios-safe-top ios-safe-bottom flex min-h-[100dvh] items-center justify-center bg-[#f3f1e9] px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border-2 border-[#adbab0] bg-[#fffdf8] p-6 shadow-[0_14px_36px_rgba(31,71,57,0.14)]">
        <div className="text-center">
          <img
            src="/apple-touch-icon.png?v=3"
            alt="Ikon Darrigo"
            className="mx-auto h-16 w-16 rounded-2xl shadow-md ring-2 ring-[#adbab0]"
          />
          <h1 className="mt-3 text-xl font-extrabold text-[#172620]">Darrigo</h1>
          <p className="mt-1 text-xs leading-relaxed text-[#5a6b63]">
            {configured ? (
              <>
                Masuk dengan <strong>PIN khusus Darrigo</strong> (terpisah dari Elfoody).
              </>
            ) : (
              <>
                Buat <strong>PIN baru 6 digit khusus Darrigo</strong>. PIN ini <strong>berbeda &amp; tidak mengubah PIN Elfoody</strong>.
              </>
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {/* Profile Selector: Istri / Suami */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-[#3c4e46]">
              {configured ? 'Pilih Akun' : 'Pilih Akun Anda'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {profiles.map((p) => {
                const active = profile === p.profile_key;
                return (
                  <button
                    key={p.profile_key}
                    type="button"
                    onClick={() => {
                      setProfile(p.profile_key);
                      setError('');
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-colors ${
                      active
                        ? 'border-[#1f4739] bg-[#1f4739] text-[#fffdf8]'
                        : 'border-[#ccd3cb] bg-[#f6f4ec] text-[#3c4e46] hover:bg-[#e9e7de]'
                    }`}
                  >
                    <User className="h-4 w-4" />
                    <span>{p.display_name || (p.profile_key === 'istri' ? 'Istri' : 'Suami')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Numeric 6-digit PIN Input */}
          <div>
            <label htmlFor="pin-input" className="mb-1 block text-xs font-bold text-[#3c4e46]">
              {configured ? 'PIN Darrigo (6 digit)' : `PIN Baru ${profile === 'istri' ? 'Istri' : 'Suami'} (6 digit)`}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5d6e66]" />
              <input
                id="pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete={configured ? 'current-password' : 'new-password'}
                pattern="[0-9]*"
                maxLength={6}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError('');
                }}
                placeholder="••••••"
                className="num-tabular w-full rounded-xl border border-[#b3bfb6] bg-[#fefdf9] py-3 pl-10 pr-11 text-base font-bold tracking-[0.28em] text-[#172620] focus:border-[#1f4739] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPin((s) => !s)}
                aria-label={showPin ? 'Sembunyikan PIN' : 'Lihat PIN'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1.5 text-[#5d6e66] hover:bg-[#e4ece7]"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* First-time setup fields */}
          {!configured && (
            <>
              <div>
                <label htmlFor="pin-confirm" className="mb-1 block text-xs font-bold text-[#3c4e46]">
                  Ulangi PIN Baru
                </label>
                <input
                  id="pin-confirm"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setError('');
                  }}
                  placeholder="••••••"
                  className="num-tabular w-full rounded-xl border border-[#b3bfb6] bg-[#fefdf9] px-3.5 py-2.5 text-base font-bold tracking-[0.28em] text-[#172620] focus:border-[#1f4739] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#d8dfd8] bg-[#f6f4ec] px-3 py-2 text-xs font-semibold text-[#3c4e46]">
                <input
                  type="checkbox"
                  checked={sameForBoth}
                  onChange={(e) => setSameForBoth(e.target.checked)}
                  className="h-4 w-4 accent-[#1f4739]"
                />
                <span>Gunakan PIN yang sama untuk Istri &amp; Suami</span>
              </label>

              {!sameForBoth && (
                <div>
                  <label htmlFor="pin-other" className="mb-1 block text-xs font-bold text-[#3c4e46]">
                    PIN untuk {profile === 'istri' ? 'Suami' : 'Istri'} (6 digit)
                  </label>
                  <input
                    id="pin-other"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={otherPin}
                    onChange={(e) => {
                      setOtherPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setError('');
                    }}
                    placeholder="••••••"
                    className="num-tabular w-full rounded-xl border border-[#b3bfb6] bg-[#fefdf9] px-3.5 py-2.5 text-base font-bold tracking-[0.28em] text-[#172620] focus:border-[#1f4739] focus:outline-none"
                  />
                </div>
              )}
            </>
          )}

          {error && (
            <p className="rounded-lg border border-[#e7c2c2] bg-[#fcecec] px-3 py-2 text-xs font-semibold text-[#9e2a2b]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.length !== 6}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1f4739] px-4 py-3 text-sm font-extrabold text-[#fffdf8] shadow-sm transition-colors hover:bg-[#16342a] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? 'Memproses...'
              : !configured
                ? 'Simpan PIN Baru & Masuk'
                : `Masuk sebagai ${profile === 'istri' ? 'Istri' : 'Suami'}`}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#2b6e52]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>PIN terpisah dari Elfoody · data sinkron real-time</span>
        </div>
      </div>
    </div>
  );
}
