async function loadDashboard() {
  try {
    const { data: s } = await API.get('/admin/dashboard/stats');
    document.getElementById('statOrders').textContent = s.total_orders;
    document.getElementById('statSales').textContent = UI.money(s.total_sales);
    document.getElementById('statCustomers').textContent = s.total_customers;
    document.getElementById('statProducts').textContent = s.total_products;
    document.getElementById('statPending').textContent = s.pending_orders;
    document.getElementById('statLowStock').textContent = s.low_stock;
    drawSalesChart(s.sales_series || []);
  } catch (e) { console.warn(e); }

  // Recent orders
  try {
    const { data: orders } = await API.get('/admin/orders');
    const tbody = document.getElementById('recentOrdersBody');
    tbody.innerHTML = (orders.slice(0, 8)).map(o => `
      <tr>
        <td>#${UI.escape(o.order_number)}</td>
        <td>${UI.escape(o.customer_name)}</td>
        <td>${UI.money(o.total_amount, o.currency_code || o.currency)}</td>
        <td>${UI.statusPill(o.status)}</td>
      </tr>`).join('') || `<tr><td colspan="4" class="muted">No orders yet</td></tr>`;
  } catch (e) { console.warn(e); }
}

function drawSalesChart(series) {
  const svg = document.getElementById('salesChart');
  if (!svg) return;
  if (!series.length) { svg.innerHTML = '<text x="50%" y="50%" fill="#a89ec9" text-anchor="middle">No sales data</text>'; return; }
  const w = 600, h = 180, pad = 30;
  const max = Math.max(...series.map(p => p.total), 1);
  const step = (w - pad * 2) / Math.max(series.length - 1, 1);
  const pts = series.map((p, i) => [pad + i * step, h - pad - (p.total / max) * (h - pad * 2)]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const area = path + ` L ${pts[pts.length - 1][0]},${h - pad} L ${pts[0][0]},${h - pad} Z`;
  svg.innerHTML = `
    <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="#a855f7" stop-opacity=".45"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#g)"/>
    <path d="${path}" fill="none" stroke="#c084fc" stroke-width="2.5"/>
    ${pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff" stroke="#a855f7" stroke-width="2"/>`).join('')}
    ${series.map((p, i) => `<text x="${pad + i * step}" y="${h - 8}" fill="#a89ec9" font-size="10" text-anchor="middle">${p.date.slice(5)}</text>`).join('')}
  `;
}