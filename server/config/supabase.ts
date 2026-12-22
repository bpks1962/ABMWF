import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

let adminClient: SupabaseClient | null = null;
let authClient: SupabaseClient | null = null;

/**
 * Returns the backend-only Supabase client initialized with the service role key.
 * NEVER expose SUPABASE_SERVICE_ROLE_KEY to the frontend.
 */
export const getSupabaseAdmin = (): SupabaseClient => {
  if (!adminClient) {
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error(
        'Supabase configuration missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
      );
    }
    adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return adminClient;
};

/**
 * Returns a Supabase client suitable for Auth password verification / sign-in.
 * Uses SUPABASE_ANON_KEY if set, otherwise falls back to SUPABASE_SERVICE_ROLE_KEY.
 */
export const getSupabaseAuth = (): SupabaseClient => {
  if (!authClient) {
    const key = supabaseAnonKey || supabaseServiceRoleKey;
    if (!supabaseUrl || !key) {
      throw new Error(
        'Supabase Auth configuration missing. Set SUPABASE_URL and SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY) in server/.env.'
      );
    }
    authClient = createClient(supabaseUrl, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return authClient;
};

export const isSupabaseConfigured = (): boolean => {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
};
