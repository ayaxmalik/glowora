const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/order.service');
const storageService = require('../services/storage.service');
const { supabase, hasSupabase } = require('../config/supabase');
const store = require('../services/store');
const { logAdminAction } = require('../middleware/adminAuth');

exports.list = asyncHandler(async (req,res)=>{
  let rows=await orderService.listOrders(); const {status,search}=req.query;
  if(status) rows=rows.filter(o=>o.status===status);
  if(search){const q=String(search).toLowerCase();rows=rows.filter(o=>String(o.order_number||'').toLowerCase().includes(q)||String(o.customer_name||'').toLowerCase().includes(q)||String(o.customer_phone||'').toLowerCase().includes(q));}
  res.json({success:true,data:rows});
});

exports.getOne = asyncHandler(async (req, res) => {
  const order = await orderService.getByOrderNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
  res.json({ success: true, data: order });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.orderNumber, req.body.status);
  await logAdminAction(req.admin.id, 'update_order_status', 'orders', order.id, { status: req.body.status });
  res.json({ success: true, data: order });
});

exports.remove = asyncHandler(async(req,res)=>{
  const order=await orderService.getByOrderNumber(req.params.orderNumber);
  if(!order)return res.status(404).json({success:false,error:'Order not found'});
  const status=String(order.status||'').toLowerCase();
  if(!['shipped','delivered'].includes(status))return res.status(409).json({success:false,error:'Sirf Shipped ya Delivered orders delete kiye ja sakte hain.'});
  if(!hasSupabase){const index=store.orders.findIndex(x=>x.order_number===req.params.orderNumber);if(index>=0)store.orders.splice(index,1);return res.json({success:true,data:{deleted:true,proofFilesRemoved:true}});}
  const {data:proofs,error:proofError}=await supabase.from('payment_proofs').select('receipt_url').eq('order_id',order.id);
  if(proofError)throw proofError;
  const {error}=await supabase.from('orders').delete().eq('id',order.id);
  if(error)throw error;
  let proofFilesRemoved=true;
  const paths=(proofs||[]).map(x=>x.receipt_url).filter(x=>typeof x==='string'&&x&&!x.startsWith('http://')&&!x.startsWith('https://'));
  if(paths.length){const bucket=process.env.SUPABASE_PAYMENT_BUCKET||'payment-proofs';const removed=await supabase.storage.from(bucket).remove([...new Set(paths)]);if(removed.error){proofFilesRemoved=false;console.warn('[admin] payment proof cleanup failed',removed.error.message);}}
  await logAdminAction(req.admin.id,'delete_shipped_order','orders',order.id,{proof_files_removed:proofFilesRemoved});
  res.json({success:true,data:{deleted:true,proofFilesRemoved}});
});
exports.updatePaymentStatus = asyncHandler(async(req,res)=>{
 const {payment_status}=req.body;const mapped=({awaiting_verification:'pending_verification',verified:'paid',rejected:'rejected',unpaid:'unpaid'})[payment_status];
 if(!mapped)return res.status(400).json({success:false,error:'Invalid payment_status'});
 const order=await orderService.getByOrderNumber(req.params.orderNumber);if(!order)return res.status(404).json({success:false,error:'Order not found'});
 if(!hasSupabase)return res.json({success:true,data:{payment_status}});
 const {data,error}=await supabase.from('orders').update({payment_status:mapped, ...(mapped==='paid'?{order_status:'confirmed'}:{}), ...(mapped==='rejected'?{order_status:'cancelled'}:{})}).eq('id',order.id).select().single();if(error)throw error;
 if(mapped==='paid'||mapped==='rejected') await supabase.from('payment_proofs').update({verified_at:new Date().toISOString(),verified_by:mapped==='paid'?req.admin.id:null}).eq('order_id',order.id);
 await logAdminAction(req.admin.id,'update_payment_status','orders',order.id,{payment_status:mapped});
 res.json({success:true,data:{order_number:order.order_number,payment_status}});
});

exports.getProofSignedUrl = asyncHandler(async (req, res) => {
  if (!hasSupabase) return res.json({ success: true, data: { url: null, stub: true } });
  const order = await orderService.getByOrderNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

  const { data: proofs, error } = await supabase.from('payment_proofs').select('*').eq('order_id', order.id).order('uploaded_at', { ascending: false }).limit(1);
  if (error) throw error;
  if (!proofs?.length) return res.json({ success: true, data: { url: null } });

  const { url, expiresIn } = await storageService.getSignedProofUrl(proofs[0].receipt_url, 300);
  res.json({ success: true, data: { url, expiresIn } });
});

exports.exportCsv = asyncHandler(async (req, res) => {
  let rows;
  if (!hasSupabase) {
    rows = store.orders.slice().reverse();
  } else {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    rows = data || [];
  }
  const header = ['order_number','customer_name','phone','area','city','subtotal_pkr','total_pkr','payment_method','payment_status','order_status','created_at'];
  const csv = [header.join(',')].concat(rows.map(r => header.map(h => `"${(r[h] ?? '').toString().replace(/"/g, '""')}"`).join(','))).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="glow-and-bloom-orders-${Date.now()}.csv"`);
  res.send(csv);
});

exports.invoice = asyncHandler(async (req, res) => {
  const order = await orderService.getByOrderNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
  const items = order.order_items || order.items || [];
  const lines = items.map(i => `<tr><td>${i.product_name || i.name}</td><td>${i.quantity}</td><td>${i.unit_price}</td><td>${(i.unit_price * i.quantity).toFixed(2)}</td></tr>`).join('');
  const html = `<!DOCTYPE html><html><head><title>Invoice ${order.order_number}</title>
    <style>body{font-family:Inter,Arial,sans-serif;padding:30px;color:#111}h1{color:#7c3aed}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f3f0ff}</style></head>
    <body><h1>Glow &amp; Bloom</h1><h2>Invoice ${order.order_number}</h2>
    <p><b>Customer:</b> ${order.customer_name} • ${order.customer_phone}</p>
    <p><b>Address:</b> ${order.address}, ${order.city}, ${order.country}</p>
    <p><b>Payment:</b> ${order.payment_method.toUpperCase()} — ${order.payment_status || ''}</p>
    <table><thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead><tbody>${lines}</tbody></table>
    <h3 style="margin-top:20px">Total: ${order.currency_code || order.currency} ${order.total_amount}</h3>
    <p style="color:#666;margin-top:30px">Thank you for shopping with Glow &amp; Bloom.</p>
    <button onclick="window.print()" style="padding:10px 20px;background:#7c3aed;color:#fff;border:0;border-radius:8px;cursor:pointer">Print Invoice</button>
    </body></html>`;
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});