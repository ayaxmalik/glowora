const Cart = (() => {
  let items = JSON.parse(localStorage.getItem('gb_cart') || '[]');
  let wishlist = JSON.parse(localStorage.getItem('gb_wishlist') || '[]');

  function save() {
    localStorage.setItem('gb_cart', JSON.stringify(items));
    localStorage.setItem('gb_wishlist', JSON.stringify(wishlist));
    updateBadges();
    document.dispatchEvent(new CustomEvent('cartchange'));
  }
  function updateBadges() {
    const c = items.reduce((s, i) => s + i.qty, 0);
    const w = wishlist.length;
    const cc = document.getElementById('cartCount');
    const wc = document.getElementById('wishCount');
    if (cc) cc.textContent = c;
    if (wc) wc.textContent = w;
  }
  function add(productId, qty = 1) {
    const p = PRODUCTS.find(x => x.id === productId);
    if (!p || p.stock <= 0) return false;
    const existing = items.find(i => i.id === productId);
    if (existing) existing.qty = Math.min(existing.qty + qty, p.stock);
    else items.push({ id: productId, qty: Math.min(qty, p.stock) });
    save();
    // Storefront product cards live at the site root; detail pages live in /pages/.
    const cartUrl = location.pathname.includes('/pages/') ? 'cart.html' : 'pages/cart.html';
    location.assign(cartUrl);
    return true;
  }
  function remove(productId) {
    items = items.filter(i => i.id !== productId); save();
  }
  function setQty(productId, qty) {
    const p = PRODUCTS.find(x => x.id === productId);
    items = items.map(i => i.id === productId ? { ...i, qty: Math.max(1, Math.min(qty, p?.stock || 1)) } : i);
    save();
  }
  function toggleWish(productId) {
    if (wishlist.includes(productId)) wishlist = wishlist.filter(x => x !== productId);
    else wishlist.push(productId);
    save();
  }
  function getItems() {
    return items.map(i => ({ ...i, product: PRODUCTS.find(p => p.id === i.id) })).filter(i => i.product);
  }
  function subtotal() {
    return getItems().reduce((s, i) => s + Currency.priceFor(i.product) * i.qty, 0);
  }
  function clear() { items = []; save(); }

  return { add, remove, setQty, toggleWish, getItems, subtotal, clear, updateBadges, wishlist };
})();