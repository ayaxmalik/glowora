let CATS_CACHE = [];
async function loadCategories() {
  const { data } = await API.get('/admin/categories');
  CATS_CACHE = data;
  document.getElementById('categoriesBody').innerHTML = data.map(c => `
    <tr>
      <td>${UI.escape(c.name)}</td>
      <td>${UI.escape(c.slug || c.id)}</td>
      <td>${UI.escape(c.description || '')}</td>
      <td>${c.active !== false ? '✅' : '⛔'}</td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="editCategory('${c.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCategory('${c.id}')">Delete</button>
      </td>
    </tr>`).join('') || `<tr><td colspan="5" class="muted">No categories</td></tr>`;
  // populate product modal select
  const sel = document.getElementById('prodCategory');
  if (sel) sel.innerHTML = `<option value="">— Select —</option>` + data.map(c => `<option value="${c.id}">${UI.escape(c.name)}</option>`).join('');
}

function openCategoryModal(existing = null) {
  const c = existing || {};
  document.getElementById('catId').value = c.id || '';
  document.getElementById('catName').value = c.name || '';
  document.getElementById('catSlug').value = c.slug || '';
  document.getElementById('catDesc').value = c.description || '';
  document.getElementById('catActive').checked = c.active !== false;
  UI.openModal('categoryModal');
}
function editCategory(id) { const c = CATS_CACHE.find(x => x.id === id); if (c) openCategoryModal(c); }

async function saveCategory() {
  const id = document.getElementById('catId').value;
  const payload = {
    name: document.getElementById('catName').value,
    slug: document.getElementById('catSlug').value,
    description: document.getElementById('catDesc').value,
    active: document.getElementById('catActive').checked,
  };
  try {
    if (id) await API.put(`/admin/categories/${id}`, payload);
    else await API.post('/admin/categories', payload);
    UI.closeModal('categoryModal'); UI.toast('Category saved ✓'); loadCategories();
  } catch (e) { UI.toast(e.message, 'error'); }
}
async function deleteCategory(id) {
  if (!confirm('Delete this category?')) return;
  try { await API.del(`/admin/categories/${id}`); UI.toast('Deleted'); loadCategories(); }
  catch (e) { UI.toast(e.message, 'error'); }
}