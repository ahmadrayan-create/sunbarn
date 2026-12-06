import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'PASTE_SUPABASE_URL';
export const SUPABASE_ANON_KEY = 'PASTE_SUPABASE_KEY';

export function isBackendConnected(): boolean {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.startsWith('PASTE_') &&
    !SUPABASE_ANON_KEY.startsWith('PASTE_')
  );
}

export const supabase: SupabaseClient | null = isBackendConnected()
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
