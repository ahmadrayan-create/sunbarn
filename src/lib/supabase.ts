import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public Supabase URL and anon key; Row Level Security enforces per-owner farm access.
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://fugiwekgomyubwcjtxor.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1Z2l3ZWtnb215dWJ3Y2p0eG9yIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1MzI2MDMsImV4cCI6MjExMjEwODYwM30.6zMebrz7p5jnUv050MhGuuV11NywgOJiVPYgo7o4Rsg';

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
