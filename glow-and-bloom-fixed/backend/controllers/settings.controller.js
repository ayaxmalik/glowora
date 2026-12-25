const asyncHandler = require('../utils/asyncHandler');
const store = require('../services/store');
const env = require('../config/env');
const { supabase, hasSupabase } = require('../config/supabase');

exports.markets = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: store.MARKETS });
});

exports.bank = asyncHandler(async (_req, res) => {
  if (!hasSupabase) return res.json({ success:true, data:store.BANK_SETTINGS });
  const {data,error}=await supabase.from('store_settings').select('bank_details').eq('id',1).maybeSingle();
  if(error) throw error; res.json({success:true,data:data?.bank_details||{}});
});

exports.tracking = asyncHandler(async (_req, res) => {
  if (!hasSupabase) return res.json({ success: true, data: { meta_pixel_id: '', meta_pixel_enabled: false } });
  const { data, error } = await supabase.from('store_settings').select('meta_pixel_id,meta_pixel_enabled').eq('id', 1).maybeSingle();
  if (error) throw error;
  res.json({ success: true, data: { meta_pixel_id: data?.meta_pixel_id || '', meta_pixel_enabled: !!data?.meta_pixel_enabled } });
});

exports.health = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    service: 'glow-and-bloom-backend',
    phase: 2,
    supabase: env.hasSupabase ? 'connected' : 'in-memory',
    whatsapp: env.WHATSAPP_ENABLED ? 'enabled' : 'disabled',
    time: new Date().toISOString(),
  });
});