const asyncHandler = require('../utils/asyncHandler');
const store = require('../services/store');
const env = require('../config/env');
const { supabase, hasSupabase } = require('../config/supabase');

exports.markets = asyncHandler(async (_req, res) => {
  if (!hasSupabase) return res.json({ success:true, data:store.MARKETS });
  const {data,error}=await supabase.from('store_settings').select('market_config').eq('id',1).maybeSingle();
  if(error) throw error;
  const markets=Array.isArray(data?.market_config)&&data.market_config.length?data.market_config:store.MARKETS;
  res.json({success:true,data:markets.filter(m=>m.active!==false).map(m=>({...m,currency:m.currency_code||m.currency,shipping:m.shipping_charge??m.shipping??0}))});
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