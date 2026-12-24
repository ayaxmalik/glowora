async function loadMarkets() {
  const { data } = await API.get('/admin/markets');
  document.getElementById('marketsBody').innerHTML = data.map(m => `
    <tr>
      <td>${UI.escape(m.code)}</td>
      <td>${UI.escape(m.name)}</td>
      <td>${UI.escape(m.currency_code || m.currency)}</td>
      <td>${m.shipping_charge ?? m.shipping ?? 0}</td>
      <td>${m.active ? '✅' : '⛔'}</td>
      <td>${m.is_default ? '⭐' : ''}</td>
      <td><button class="btn btn-ghost btn-sm" onclick='editMarket(${JSON.stringify(m)})'>Edit</button></td>
    </tr>`).join('');
}
function editMarket(m) {
  document.getElementById('mkCode').value = m.code;
  document.getElementById('mkName').value = m.name;
  document.getElementById('mkCurrency').value = m.currency_code || m.currency;
  document.getElementById('mkShipping').value = m.shipping_charge ?? m.shipping ?? 0;
  document.getElementById('mkActive').checked = !!m.active;
  document.getElementById('mkDefault').checked = !!m.is_default;
  UI.openModal('marketModal');
}
async function saveMarket() {
  const code = document.getElementById('mkCode').value;
  const payload = {
    name: document.getElementById('mkName').value,
    currency_code: document.getElementById('mkCurrency').value,
    shipping_charge: Number(document.getElementById('mkShipping').value),
    active: document.getElementById('mkActive').checked,
    is_default: document.getElementById('mkDefault').checked,
  };
  try {
    if (code) await API.put(`/admin/markets/${code}`, payload);
    else await API.post('/admin/markets', { code: document.getElementById('mkNewCode').value, ...payload });
    UI.closeModal('marketModal'); UI.toast('Market saved ✓'); loadMarkets();
  } catch (e) { UI.toast(e.message, 'error'); }
}