import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

let supabase = null;

export function getSupabase() {
  if (supabase) return supabase;
  
  if (!supabaseUrl || !supabaseKey) {
    console.warn('⚠️ Supabase credentials not set. Please add SUPABASE_URL and SUPABASE_ANON_KEY to your environment.');
    return null;
  }
  
  supabase = createClient(supabaseUrl, supabaseKey);
  console.log('✅ Supabase client initialized');
  return supabase;
}

export async function testSupabaseConnection() {
  const client = getSupabase();
  if (!client) return false;

  try {
    const { data, error } = await client.from('settings').select('key').limit(1);
    if (error && error.code === '42P01') {
      console.log('⚠️ Tabellen existieren noch nicht. Bitte führe supabase-setup.sql im Supabase Dashboard aus.');
      return false;
    }
    console.log('✅ Supabase Verbindung erfolgreich!');
    return true;
  } catch (error) {
    console.error('❌ Supabase Verbindungsfehler:', error.message);
    return false;
  }
}

export { supabase };
