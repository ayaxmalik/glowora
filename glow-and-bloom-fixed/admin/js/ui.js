const UI = {
  toast(msg, type = 'info') {
    const t = document.createElement('div');
    t.style.cssText = `position:fixed;bottom:24px;right:24px;background:${type==='error'?'#ef4444':'#7c3aed'};color:#fff;padding:12px 18px;border-radius:10px;z-index:999;font-size:.85rem;box-shadow:0 10px 30px rgba(0,0,0,.4)`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  },
  money(v, cur = 'PKR') { return `${cur} ${Number(v || 0).toLocaleString()}`; },
  date(s) { return s ? new Date(s).toLocaleString() : '—'; },
  openModal(id) { document.getElementById(id).classList.add('open'); },
  closeModal(id) { document.getElementById(id).classList.remove('open'); },
  escape(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); },
  statusPill(status) {
    const cls = status === 'Awaiting Payment Verification' ? 'st-awaiting' : 'st-' + status.replace(/\s+/g, '');
    return `<span class="status-pill ${cls}">${UI.escape(status)}</span>`;
  }
};