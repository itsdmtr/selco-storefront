// The only place a Supabase client is created. Components must not import this.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

let client: SupabaseClient<Database> | null = null;

export function supabase(): SupabaseClient<Database> {
  if (client) return client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      'Supabase is not configured. Copy prototype/.env.example to prototype/.env.local.',
    );
  }
  client = createClient<Database>(url, key, {
    auth: { persistSession: true, storageKey: 'selco-proto-auth' },
  });
  return client;
}
