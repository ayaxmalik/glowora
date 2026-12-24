const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

let supabase = null;          // service-role client — server only
let supabaseAnon = null;      // anon client — for public-read checks if needed

if (env.hasSupabase) {
  supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  if (env.SUPABASE_ANON_KEY) {
    supabaseAnon = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  console.log('[supabase] service-role client initialised');
} else {
  console.warn('[supabase] credentials missing → in-memory fallback active');
}

module.exports = { supabase, supabaseAnon, hasSupabase: env.hasSupabase };