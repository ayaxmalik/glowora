let PRODUCTS_CACHE = [];
async function loadProducts() {
  const { data } = await API.get('/admin/products');
  PRODUCTS_CACHE = data;
  const tbody = document.getElementById('productsBody');
  tbody.innerHTML = data.map(p => `
    <tr>
      <td><img src="${p.images?.[0] || (p.product_images?.[0]?.url) || ''}" style="width:44px;height:44px;object-fit:cover;border-radius:8px"/></td>
      <td>${UI.escape(p.name)}<br><small class="muted">${UI.escape(p.sku)}</small></td>
      <td>${UI.escape(p.categories?.name || p.category_id || '—')}</td>
      <td>${p.stock}</td>
      <td>${UI.money(p.price, p.currency || 'PKR')}</td>
      <td>${p.discount_percent || p.discount || 0}%</td>
      <td>${p.active !== false ? '✅' : '⛔'}</td>
      <td>
        <button class="btn btn-ghost btn-sm" onclick="editProduct('${p.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.id}')">Delete</button>
      </td>
    </tr>`).join('') || `<tr><td colspan="8" class="muted">No products</td></tr>`;
}

function openProductModal(existing = null) {
  document.getElementById('productModalTitle').textContent = existing ? 'Edit Product' : 'Add Product';
  const p = existing || {};
  const prices = p.prices || {};
  document.getElementById('prodId').value = p.id || '';
  document.getElementById('prodName').value = p.name || '';
  document.getElementById('prodSku').value = p.sku || '';
  document.getElementById('prodCategory').value = p.category_id || '';
  document.getElementById('prodStock').value = p.stock || 0;
  document.getElementById('prodDiscount').value = p.discount_percent || p.discount || 0;
  document.getElementById('prodDesc').value = p.description || '';
  document.getElementById('prodShort').value = p.short_description || '';
  document.getElementById('prodImage').value = (p.images?.[0] || p.product_images?.[0]?.url || '');
  document.getElementById('prodPrice').value = p.price || '';
  document.getElementById('prodCurrency').value = p.currency || 'PKR';
  document.getElementById('prodFeatured').checked = !!p.featured;
  document.getElementById('prodNew').checked = !!p.is_new;
  document.getElementById('prodBest').checked = !!p.best_seller;
  document.getElementById('prodActive').checked = p.active !== false;
  UI.openModal('productModal');
}

async function editProduct(id) {
  const p = PRODUCTS_CACHE.find(x => x.id === id);
  if (p) openProductModal(p);
}

async function saveProduct() {
  const id = document.getElementById('prodId').value;
  const payload = {
    name: document.getElementById('prodName').value.trim(),
    sku: document.getElementById('prodSku').value.trim(),
    slug: document.getElementById('prodName').value.toLowerCase().replace(/\s+/g, '-'),
    category_id: document.getElementById('prodCategory').value || null,
    stock: Number(document.getElementById('prodStock').value),
    discount_percent: Number(document.getElementById('prodDiscount').value),
    description: document.getElementById('prodDesc').value,
    short_description: document.getElementById('prodShort').value,
    images: document.getElementById('prodImage').value ? [document.getElementById('prodImage').value] : [],
    featured: document.getElementById('prodFeatured').checked,
    is_new: document.getElementById('prodNew').checked,
    best_seller: document.getElementById('prodBest').checked,
    active: document.getElementById('prodActive').checked,
    price: Number(document.getElementById('prodPrice').value),
    currency: document.getElementById('prodCurrency').value,
  };
  if (!payload.name) return UI.toast('Product name zaroor likhein.', 'error');
  if (!payload.sku) return UI.toast('Product SKU zaroor likhein.', 'error');
  if (!Number.isFinite(payload.price) || payload.price <= 0) return UI.toast('Valid product price enter karein.', 'error');
  if (!Number.isFinite(payload.stock) || payload.stock < 0) return UI.toast('Valid stock quantity enter karein.', 'error');
  try {
    if (id) await API.put(`/admin/products/${id}`, payload);
    else await API.post('/admin/products', payload);
    await loadProducts();
    UI.closeModal('productModal');
    UI.toast('Product saved ✓');
  } catch (e) { UI.toast(e.message, 'error'); }
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  try { await API.del(`/admin/products/${id}`); UI.toast('Deleted'); loadProducts(); }
  catch (e) { UI.toast(e.message, 'error'); }
}