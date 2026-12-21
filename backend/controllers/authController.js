const { supabaseAnon, supabaseAdmin } = require('../config/supabase');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { requireFields } = require('../utils/validation');

/**
 * POST /api/auth/login
 * Body: { email, password }
 * User sign-in must use the public/anon key. The server-only secret key
 * is used only for the subsequent admin profile lookup.
 */
exports.login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  const { data, error } = await supabaseAnon.auth.signInWithPassword({ email, password });
  if (error) return res.status(401).json({ error: 'Invalid credentials' });

  // Verify the authenticated user has an admin profile.
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, email, role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error('Admin profile lookup failed:', profileError.message);
    return res.status(500).json({ error: 'Unable to verify admin access' });
  }

  if (!profile || profile.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  res.json({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    user: { id: profile.id, email: profile.email, role: profile.role }
  });
});

/**
 * GET /api/auth/me  (protected)
 */
exports.me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
