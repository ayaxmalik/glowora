const { supabase, hasSupabase } = require('../config/supabase');
const env = require('../config/env');
const logger = require('../utils/logger');

/**
 * Protects admin routes.
 * - If ADMIN_DEV_BYPASS=true (dev only) → attaches dev admin and continues.
 * - Otherwise verifies Supabase access token (Authorization: Bearer <jwt>),
 *   checks the user's profiles row has role=admin.
 */
async function requireAdmin(req, res, next) {
  try {
    if (process.env.NODE_ENV !== 'production' && process.env.ADMIN_DEV_BYPASS === 'true') {
      req.admin = { id: 'dev-admin', email: 'dev@glowandbloom.local', role: 'super_admin' };
      return next();
    }

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, error: 'Missing auth token' });
    }

    if (!hasSupabase) {
      return res.status(503).json({
        success: false,
        error: 'Auth not configured. Set Supabase env or enable ADMIN_DEV_BYPASS for local dev.',
      });
    }

    // Verify token via Supabase Auth
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return res.status(401).json({ success: false, error: 'Invalid or expired session' });
    }

    // Check admin_users table
    const { data: adminRow, error: adminErr } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (adminErr) {
      logger.error('[adminAuth] admin_users lookup failed:', adminErr.message);
      return res.status(500).json({ success: false, error: 'Admin verification failed' });
    }
    if (!adminRow || adminRow.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'Not an active admin' });
    }

    req.admin = adminRow;
    req.user = userData.user;
    next();
  } catch (err) {
    logger.error('[adminAuth] error:', err.message);
    res.status(500).json({ success: false, error: 'Auth error' });
  }
}

/** Optional: log admin action (non-blocking) */
async function logAdminAction(adminId, action, entity, entityId, meta = {}) {
  if (!hasSupabase) return;
  try {
    await supabase.from('admin_activity_logs').insert({
      admin_id: adminId, action, entity, entity_id: String(entityId || ''), meta,
    });
  } catch (e) {
    logger.warn('[adminAuth] activity log failed:', e.message);
  }
}

module.exports = { requireAdmin, logAdminAction };