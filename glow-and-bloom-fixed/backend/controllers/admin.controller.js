const asyncHandler = require('../utils/asyncHandler');
const statsService = require('../services/adminStats.service');
const { supabase, hasSupabase } = require('../config/supabase');
const store = require('../services/store');
const { logAdminAction } = require('../middleware/adminAuth');

exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.admin });
});

exports.stats = asyncHandler(async (req, res) => {
  const { market, from, to } = req.query;
  const data = await statsService.stats({ market, from, to });
  res.json({ success: true, data });
});

/* ---------- Store settings ---------- */
exports.getStoreSettings = asyncHandler(async (_req, res) => {
  if (!hasSupabase) {
    return res.json({ success: true, data: { store_name: 'Glow & Bloom', whatsapp_number: '923714333635', default_currency: 'PKR', default_market: 'PK', maintenance_mode: false, meta_pixel_id: '', meta_pixel_enabled: false } });
  }
  const { data, error } = await supabase.from('store_settings').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  res.json({ success: true, data: data ? {...data, whatsapp_number:data.whatsapp, maintenance_mode:!!data.maintenance_mode, meta_pixel_id:data.meta_pixel_id||'', meta_pixel_enabled:data.meta_pixel_enabled!==false} : { store_name:'Glow & Bloom', whatsapp_number:'923714333635', maintenance_mode:false } });
});

exports.updateStoreSettings = asyncHandler(async (req, res) => {
  if (!hasSupabase) return res.json({ success: true, data: req.body });
  const b = req.body || {};
  const { data: current, error: readError } = await supabase.from('store_settings').select('*').eq('id',1).maybeSingle();
  if (readError) throw readError;
  const payload = { id:1, store_name:b.store_name ?? current?.store_name ?? 'Glow & Bloom', whatsapp:b.whatsapp_number ?? current?.whatsapp ?? '923714333635', contact_email:b.contact_email ?? current?.contact_email ?? null, contact_phone:b.contact_phone ?? current?.contact_phone ?? null, maintenance_mode:b.maintenance_mode ?? current?.maintenance_mode ?? false, meta_pixel_id:b.meta_pixel_id ?? current?.meta_pixel_id ?? null, meta_pixel_enabled:b.meta_pixel_enabled ?? current?.meta_pixel_enabled ?? false, updated_at:new Date().toISOString() };
  const { error } = await supabase.from('store_settings').upsert(payload);
  if (error) throw error;
  await logAdminAction(req.admin.id, 'update_store_settings', 'store_settings', 1, {});
  res.json({ success: true, data: { ...payload, whatsapp_number:payload.whatsapp, maintenance_mode:!!payload.maintenance_mode } });
});

/* ---------- Bank settings ---------- */
exports.getBankSettings = asyncHandler(async (_req, res) => {
  if (!hasSupabase) return res.json({ success: true, data: store.BANK_SETTINGS });
  const { data, error } = await supabase.from('store_settings').select('bank_details').eq('id', 1).maybeSingle();
  if (error) throw error;
  res.json({ success: true, data: data?.bank_details || {} });
});

exports.updateBankSettings = asyncHandler(async (req, res) => {
  if (!hasSupabase) { store.BANK_SETTINGS = { ...store.BANK_SETTINGS, ...req.body }; return res.json({ success: true, data: store.BANK_SETTINGS }); }
  const { data: current, error: readError } = await supabase.from('store_settings').select('bank_details').eq('id',1).maybeSingle();
  if (readError) throw readError;
  const details = { ...(current?.bank_details || {}), ...req.body };
  const { error } = await supabase.from('store_settings').upsert({ id:1, bank_details:details, updated_at:new Date().toISOString() });
  if (error) throw error;
  await logAdminAction(req.admin.id, 'update_bank_settings', 'store_settings', 1, {});
  res.json({ success:true, data:details });
});

/* ---------- Markets ---------- */
exports.listMarkets = asyncHandler(async (_req,res)=>res.json({success:true,data:store.MARKETS}));
exports.createMarket = asyncHandler(async (_req,res)=>res.status(501).json({success:false,error:'Markets are configured in the application; this database does not contain a markets table.'}));
exports.updateMarket = asyncHandler(async (_req,res)=>res.status(501).json({success:false,error:'Markets are configured in the application; this database does not contain a markets table.'}));

/* ---------- Notifications ---------- */
exports.listNotifications = asyncHandler(async (_req, res) => {
  return res.json({ success: true, data: [] });
});

exports.retryNotification = asyncHandler(async (_req,res) => res.status(501).json({ success:false, error:'Notification history is not enabled in this database.' }));
