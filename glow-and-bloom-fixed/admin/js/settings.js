async function loadSettings() {
  try {
    const { data: bank } = await API.get('/admin/bank-settings');
    document.getElementById('bankName').value = bank.bank_name || '';
    document.getElementById('bankHolder').value = bank.account_holder || '';
    document.getElementById('bankNumber').value = bank.account_number || '';
    document.getElementById('bankIban').value = bank.iban || '';
    document.getElementById('bankInstructions').value = bank.instructions || '';
  } catch (e) { console.warn(e); }
  try {
    const { data: st } = await API.get('/admin/store-settings');
    document.getElementById('storeName').value = st.store_name || '';
    document.getElementById('storeWhatsApp').value = st.whatsapp_number || '';
    document.getElementById('storeEmail').value = st.contact_email || '';
    document.getElementById('storePhone').value = st.contact_phone || '';
    document.getElementById('storeMaintenance').checked = !!st.maintenance_mode;
    document.getElementById('metaPixelId').value = st.meta_pixel_id || '';
    document.getElementById('metaPixelEnabled').checked = !!st.meta_pixel_enabled;
  } catch (e) { console.warn(e); }
}
async function saveBank() {
  try {
    await API.put('/admin/bank-settings', {
      bank_name: document.getElementById('bankName').value,
      account_holder: document.getElementById('bankHolder').value,
      account_number: document.getElementById('bankNumber').value,
      iban: document.getElementById('bankIban').value,
      instructions: document.getElementById('bankInstructions').value,
    });
    UI.toast('Bank settings saved ✓');
  } catch (e) { UI.toast(e.message, 'error'); }
}
async function saveStore() {
  try {
    await API.put('/admin/store-settings', {
      store_name: document.getElementById('storeName').value,
      whatsapp_number: document.getElementById('storeWhatsApp').value,
      contact_email: document.getElementById('storeEmail').value,
      contact_phone: document.getElementById('storePhone').value,
      maintenance_mode: document.getElementById('storeMaintenance').checked,
      meta_pixel_id: document.getElementById('metaPixelId').value.trim(),
      meta_pixel_enabled: document.getElementById('metaPixelEnabled').checked,
    });
    UI.toast('Store settings saved ✓');
  } catch (e) { UI.toast(e.message, 'error'); }
}