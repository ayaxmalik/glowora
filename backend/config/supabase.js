const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;

const missingEnvVars = [
  ['SUPABASE_URL', supabaseUrl],
  ['SUPABASE_SERVICE_ROLE_KEY', serviceKey],
  ['SUPABASE_ANON_KEY', anonKey]
].filter(([, value]) => !value).map(([name]) => name);

const isConfigured = missingEnvVars.length === 0;

if (!isConfigured) {
  console.error(`Supabase is not configured. Missing: ${missingEnvVars.join(', ')}`);
}

// Allow the HTTP server and health check to start before secrets are entered
// in the hosting dashboard. API routes are guarded in server.js until ready.
const unavailableClient = new Proxy({}, {
  get(_target, property) {
    if (property === 'then') return undefined;
    throw new Error(`Supabase is unavailable; configure: ${missingEnvVars.join(', ')}`);
  }
});

let supabaseAdmin = unavailableClient;
let supabaseAnon = unavailableClient;

if (isConfigured) {
  // Service-role/secret-key client — trusted server only, never expose to browsers.
  supabaseAdmin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  // Publishable/anon client — used only to verify user JWTs.
  supabaseAnon = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

module.exports = { supabaseAdmin, supabaseAnon, isConfigured, missingEnvVars };
