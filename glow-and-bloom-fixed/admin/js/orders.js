let ORDERS_CACHE = [];
async function loadOrders() {
  const { data } = await API.get('/admin/orders');
  ORDERS_CACHE = data;
  document.getElementById('ordersBody').innerHTML = data.map(o => `
    <tr>
      <td>#${UI.escape(o.order_number)}</td>
      <td>${UI.escape(o.customer_name)}<br><small class="muted">${UI.escape(o.customer_phone)}</small></td>
      <td>${UI.escape(o.market_code || o.market || '')}</td>
      <td>${UI.money(o.total_amount, o.currency_code || o.currency)}</td>
      <td>${(o.payment_method || '').toUpperCase()}</td>
      <td>${UI.statusPill(o.status)}</td>
      <td>${UI.escape((o.payment_status || '').replace(/_/g, ' '))}</td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="viewOrder('${o.order_number}')">View</button>
        <a class="btn btn-ghost btn-sm" href="${API_BASE}/admin/orders/${o.order_number}/invoice" target="_blank">Invoice</a>
        ${['shipped','delivered'].includes(String(o.status||'').toLowerCase())?'<button class="btn btn-danger btn-sm" onclick="deleteOrder(\''+UI.escape(o.order_number)+'\')">Delete</button>':''}
      </td>
    </tr>`).join('') || `<tr><td colspan="8" class="muted">No orders</td></tr>`;
}

async function viewOrder(orderNumber) {
  try {
    const { data: o } = await API.get(`/admin/orders/${orderNumber}`);
    const items = o.order_items || o.items || [];
    document.getElementById('orderDetailBody').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
        <div><b>Order:</b> #${UI.escape(o.order_number)}<br><b>Status:</b> ${UI.statusPill(o.status)}<br><b>Payment:</b> ${(o.payment_method||'').toUpperCase()} — ${UI.escape(o.payment_status||'')}</div>
        <div><b>Customer:</b> ${UI.escape(o.customer_name)}<br><b>Phone:</b> ${UI.escape(o.customer_phone)}<br><b>Address:</b> ${UI.escape(o.address)}, ${UI.escape(o.city)}, ${UI.escape(o.country)}</div>
      </div>
      <h4 style="margin-top:16px">Items</h4>
      <table><thead><tr><th>Product</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead>
      <tbody>${items.map(i => `<tr><td>${UI.escape(i.product_name || i.name)}</td><td>${i.quantity}</td><td>${i.unit_price}</td><td>${(i.unit_price * i.quantity).toFixed(2)}</td></tr>`).join('')}</tbody></table>
      <p style="margin-top:12px"><b>Total:</b> ${UI.money(o.total_amount, o.currency_code || o.currency)}</p>
      <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">
        <select id="orderStatusSelect" class="field" style="padding:8px;border-radius:8px;background:#0f0824;color:#fff;border:1px solid var(--border)">
          ${['Pending','Awaiting Payment Verification','Confirmed','Processing','Shipped','Delivered','Cancelled'].map(s => `<option ${s===o.status?'selected':''}>${s}</option>`).join('')}
        </select>
        <button class="btn btn-primary btn-sm" onclick="saveOrderStatus('${o.order_number}')">Update Status</button>
        ${o.payment_method === 'bank' ? `
          <button class="btn btn-ghost btn-sm" onclick="viewProof('${o.order_number}')">View Proof</button>
          <button class="btn btn-primary btn-sm" onclick="verifyPayment('${o.order_number}','verified')">Verify Payment</button>
          <button class="btn btn-danger btn-sm" onclick="verifyPayment('${o.order_number}','rejected')">Reject Payment</button>` : ''}
      </div>
      ${['shipped','delivered'].includes(String(o.status||'').toLowerCase())?'<button class="btn btn-danger btn-sm" style="margin-top:14px" onclick="deleteOrder(\''+UI.escape(o.order_number)+'\')">Delete Order &amp; Proof</button>':''}
      <div id="proofBox" style="margin-top:14px"></div>
    `;
    UI.openModal('orderModal');
  } catch (e) { UI.toast(e.message, 'error'); }
}

async function saveOrderStatus(orderNumber) {
  const status = document.getElementById('orderStatusSelect').value;
  try { await API.patch(`/admin/orders/${orderNumber}/status`, { status }); UI.toast('Status updated ✓'); loadOrders(); }
  catch (e) { UI.toast(e.message, 'error'); }
}
async function verifyPayment(orderNumber, payment_status) {
  try { await API.patch(`/admin/orders/${orderNumber}/payment`, { payment_status }); UI.toast('Payment ' + payment_status); UI.closeModal('orderModal'); loadOrders(); loadDashboard(); }
  catch (e) { UI.toast(e.message, 'error'); }
}
async function viewProof(orderNumber) {
  const box = document.getElementById('proofBox');
  box.innerHTML = '<span class="muted">Loading signed URL…</span>';
  try {
    const { data } = await API.get(`/admin/orders/${orderNumber}/proof`);
    if (!data.url) return box.innerHTML = '<span class="muted">No proof uploaded (or Supabase not configured).</span>';
    box.innerHTML = `<img src="${data.url}" style="max-width:100%;border-radius:10px;border:1px solid var(--border)"/>`;
  } catch (e) { box.innerHTML = `<span class="error">${UI.escape(e.message)}</span>`; }
}

function exportOrdersCsv() {
  const token = localStorage.getItem('gb_admin_token');
  fetch(`${API_BASE}/admin/orders/export.csv`, { headers: { Authorization: 'Bearer ' + token } })
    .then(r => r.blob()).then(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `glow-and-bloom-orders-${Date.now()}.csv`;
      a.click();
    });
}
async function deleteOrder(orderNumber){
  if(!confirm('Permanently delete shipped/delivered order #'+orderNumber+'? Its order record and bank-transfer proof screenshot will be deleted. This cannot be undone.'))return;
  try{
    const result=await API.del('/admin/orders/'+encodeURIComponent(orderNumber));
    UI.closeModal('orderModal');
    await loadOrders();
    if(typeof loadDashboard==='function')loadDashboard();
    UI.toast(result.data?.proofFilesRemoved===false?'Order deleted; payment screenshot cleanup needs attention.':'Order and payment proof permanently deleted');
  }catch(e){UI.toast(e.message,'error');}
}
