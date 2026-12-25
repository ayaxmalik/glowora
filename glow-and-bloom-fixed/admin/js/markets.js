async function loadMarkets() {
  const body=document.getElementById('marketsBody');
  if(body) body.innerHTML='<tr><td colspan="7">Loading markets…</td></tr>';
  try {
    const {data=[]}=await API.get('/admin/markets');
    if(!body) return;
    body.innerHTML=data.length?data.map(m=>`
      <tr>
        <td>${UI.escape(m.code)}</td>
        <td>${UI.escape(m.name)}</td>
        <td>${UI.escape(m.currency_code||m.currency)} (${UI.escape(m.symbol||m.currency_code||m.currency)})</td>
        <td>${Number(m.shipping_charge??m.shipping??0).toLocaleString()}</td>
        <td>${m.active?'✅':'⛔'}</td>
        <td>${m.is_default?'⭐':''}</td>
        <td><button class="btn btn-ghost btn-sm" data-market-edit="${UI.escape(m.code)}">Edit</button></td>
      </tr>`).join(''):'<tr><td colspan="7">No markets found.</td></tr>';
    body.querySelectorAll('[data-market-edit]').forEach(btn=>btn.addEventListener('click',()=>editMarket(data.find(m=>m.code===btn.dataset.marketEdit))));
  } catch(e) {
    if(body) body.innerHTML='<tr><td colspan="7">Markets load nahi huay. Dobara try karein.</td></tr>';
    UI.toast(e.message,'error');
  }
}
function resetMarketForm() {
  ['mkCode','mkOriginalCode','mkName','mkCurrency','mkSymbol','mkShipping'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('mkCode').disabled=false;
  document.getElementById('mkActive').checked=true;
  document.getElementById('mkDefault').checked=false;
}
function editMarket(m) {
  if(!m) return;
  document.getElementById('mkCode').value=m.code||'';
  document.getElementById('mkOriginalCode').value=m.code||'';
  document.getElementById('mkCode').disabled=true;
  document.getElementById('mkName').value=m.name||'';
  document.getElementById('mkCurrency').value=m.currency_code||m.currency||'';
  document.getElementById('mkSymbol').value=m.symbol||m.currency_code||m.currency||'';
  document.getElementById('mkShipping').value=m.shipping_charge??m.shipping??0;
  document.getElementById('mkActive').checked=!!m.active;
  document.getElementById('mkDefault').checked=!!m.is_default;
  UI.openModal('marketModal');
}
async function saveMarket() {
  const originalCode=document.getElementById('mkOriginalCode').value.trim().toUpperCase();
  const code=document.getElementById('mkCode').value.trim().toUpperCase();
  const payload={
    code,
    name:document.getElementById('mkName').value.trim(),
    currency_code:document.getElementById('mkCurrency').value.trim().toUpperCase(),
    symbol:document.getElementById('mkSymbol').value.trim(),
    shipping_charge:Number(document.getElementById('mkShipping').value||0),
    active:document.getElementById('mkActive').checked,
    is_default:document.getElementById('mkDefault').checked
  };
  if(!code||!payload.name||!payload.currency_code) return UI.toast('Market code, name aur currency required hain.','error');
  if(!/^[A-Z]{2,3}$/.test(code)) return UI.toast('Market code 2-3 English letters ka hona chahiye.','error');
  if(!/^[A-Z]{3}$/.test(payload.currency_code)) return UI.toast('Currency code 3 letters ka hona chahiye.','error');
  if(!Number.isFinite(payload.shipping_charge)||payload.shipping_charge<0) return UI.toast('Shipping charge valid enter karein.','error');
  const button=document.querySelector('#marketModal .btn-primary');
  if(button){button.disabled=true;button.textContent='Saving…';}
  try {
    if(originalCode) await API.put('/admin/markets/'+encodeURIComponent(originalCode),payload);
    else await API.post('/admin/markets',payload);
    UI.closeModal('marketModal');
    UI.toast(originalCode?'Market updated ✓':'Market added ✓');
    await loadMarkets();
  } catch(e) { UI.toast(e.message,'error'); }
  finally { if(button){button.disabled=false;button.textContent='Save';} }
}
