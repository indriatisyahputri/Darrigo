import { createClient } from '@supabase/supabase-js';

// Same Supabase Cloud project (data isolated in rl_* tables) with SEPARATE PIN auth (rl-pin-auth)
export const SUPABASE_URL = 'https://lkgleamepbydtniagcum.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_FK8Ml_W8AUawYvws-k-J9Q_QnVSfjw5';
export const PIN_AUTH_URL = `${SUPABASE_URL}/functions/v1/rl-pin-auth`;

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'rencanalibur_supabase_auth',
  },
});

export interface PinProfile {
  profile_key: 'istri' | 'suami';
  display_name: string;
  role: 'owner' | 'member';
  has_pin: boolean;
}

export async function callPinAuthApi(
  payload: Record<string, unknown>,
  accessToken?: string,
): Promise<{ ok: boolean; status: number; data: Record<string, any> }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_PUBLISHABLE_KEY,
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(PIN_AUTH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

export interface HouseholdInfo {
  householdId: string;
  householdName: string;
  role: 'owner' | 'member';
  displayName: string;
}

export async function resolveHouseholdForUser(userId: string): Promise<HouseholdInfo> {
  const { data: member, error } = await supabase
    .from('household_members')
    .select('household_id, role, display_name, households ( name )')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message || 'Gagal memeriksa keanggotaan keluarga.');
  if (!member?.household_id) {
    throw new Error('Akun belum terhubung ke keluarga. Silakan masuk ulang menggunakan PIN Istri/Suami.');
  }

  const hh = member.households as { name?: string } | { name?: string }[] | null;
  const hhName = Array.isArray(hh) ? hh[0]?.name : hh?.name;

  return {
    householdId: String(member.household_id),
    householdName: hhName || 'Keluarga',
    role: member.role === 'owner' ? 'owner' : 'member',
    displayName: String(member.display_name || (member.role === 'owner' ? 'Istri' : 'Suami')),
  };
}

export const RL_REALTIME_TABLES = [
  'rl_trips',
  'rl_itinerary_items',
  'rl_hotel_nights',
  'rl_budget_overrides',
  'rl_budget_custom_items',
  'rl_schedule_checkins',
  'rl_catalog_price_overrides',
  'rl_custom_places',
  'rl_actual_expenses',
] as const;
