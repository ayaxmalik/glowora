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
const marketFallback = () => store.MARKETS.map((m, i) => ({ ...m, currency_code:m.currency, shipping_charge:m.shipping||0, is_default:!!m.is_default || i===0 }));
const readMarkets = async () => {
  if (!hasSupabase) return marketFallback();
  const { data, error } = await supabase.from('store_settings').select('market_config').eq('id',1).maybeSingle();
  if (error) throw error;
  const rows = Array.isArray(data?.market_config) && data.market_config.length ? data.market_config : marketFallback();
  return rows.map(m => ({...m, currency_code:m.currency_code||m.currency, shipping_charge:Number(m.shipping_charge??m.shipping??0), currency:m.currency_code||m.currency, shipping:Number(m.shipping_charge??m.shipping??0), is_default:!!m.is_default}));
};
const saveMarkets = async (rows) => {
  if (!hasSupabase) { store.MARKETS.splice(0, store.MARKETS.length, ...rows); return; }
  const { error } = await supabase.from('store_settings').upsert({id:1, market_config:rows, updated_at:new Date().toISOString()});
  if (error) throw error;
};
const cleanMarket = (body, code) => {
  const currency = String(body.currency_code||body.currency||'').trim().toUpperCase();
  const name = String(body.name||'').trim();
  const symbol = String(body.symbol||currency).trim();
  const shipping = Number(body.shipping_charge??body.shipping??0);
  if (!/^[A-Z]{2,3}$/.test(code)) throw Object.assign(new Error('Market code 2-3 English letters ka hona chahiye.'),{status:400});
  if (!name) throw Object.assign(new Error('Market name required hai.'),{status:400});
  if (!/^[A-Z]{3}$/.test(currency)) throw Object.assign(new Error('Currency code 3 letters ka hona chahiye, jaise PKR, SAR, AED.'),{status:400});
  if (!Number.isFinite(shipping)||shipping<0) throw Object.assign(new Error('Shipping charge zero ya us se zyada hona chahiye.'),{status:400});
  return {code,name,currency,currency_code:currency,symbol,shipping,shipping_charge:shipping,active:body.active!==false,is_default:!!body.is_default};
};
exports.listMarkets = asyncHandler(async (_req,res)=>res.json({success:true,data:await readMarkets()}));
exports.createMarket = asyncHandler(async (req,res)=>{
  const code=String(req.body?.code||'').trim().toUpperCase();
  const rows=await readMarkets();
  if(rows.some(m=>m.code===code)) return res.status(409).json({success:false,error:'Ye market code pehle se mojood hai.'});
  const market=cleanMarket(req.body||{},code);
  if(market.is_default) rows.forEach(m=>m.is_default=false);
  if(!rows.length) market.is_default=true;
  rows.push(market); await saveMarkets(rows);
  await logAdminAction(req.admin.id,'create_market','markets',code,{currency:market.currency});
  res.status(201).json({success:true,data:market});
});
exports.updateMarket = asyncHandler(async (req,res)=>{
  const code=String(req.params.code||'').trim().toUpperCase();
  const rows=await readMarkets();
  const index=rows.findIndex(m=>m.code===code);
  if(index<0) return res.status(404).json({success:false,error:'Market nahi mila.'});
  const nextCode=String(req.body?.code||code).trim().toUpperCase();
  if(nextCode!==code && rows.some(m=>m.code===nextCode)) return res.status(409).json({success:false,error:'Ye market code pehle se mojood hai.'});
  const market=cleanMarket({...rows[index],...req.body},nextCode);
  if(market.is_default) rows.forEach(m=>m.is_default=false);
  else if(rows[index].is_default) market.is_default=true;
  rows[index]=market; await saveMarkets(rows);
  await logAdminAction(req.admin.id,'update_market','markets',code,{currency:market.currency});
  res.json({success:true,data:market});
});

/* ---------- Notifications ---------- */
exports.listNotifications = asyncHandler(async (_req, res) => {
  return res.json({ success: true, data: [] });
});

exports.retryNotification = asyncHandler(async (_req,res) => res.status(501).json({ success:false, error:'Notification history is not enabled in this database.' }));
