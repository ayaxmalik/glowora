document.addEventListener('DOMContentLoaded', async () => {
  await (window.CatalogReady || Promise.resolve());
  Currency.init();
  Cart.updateBadges();
  const year = document.getElementById('year'); if (year) year.textContent = new Date().getFullYear();

  // Mobile menu
  const mt = document.getElementById('menuToggle');
  if (mt) mt.addEventListener('click', () => document.getElementById('nav').classList.toggle('open'));

  // Search
  const sf = document.getElementById('searchForm');
  if (sf) sf.addEventListener('submit', e => {
    e.preventDefault();
    const q = document.getElementById('searchInput').value.trim();
    window.location.href = `pages/products.html?search=${encodeURIComponent(q)}`;
  });

  // Hero slider
  initHero();

  // Render home sections
  if (document.getElementById('categoryGrid')) renderCategories();
  if (document.getElementById('featuredGrid')) renderProducts('featuredGrid', PRODUCTS.filter(p => p.featured));
  if (document.getElementById('newGrid')) renderProducts('newGrid', PRODUCTS.filter(p => p.isNew));
  if (document.getElementById('bestGrid')) renderProducts('bestGrid', PRODUCTS.filter(p => p.bestSeller));

  // Re-render on market change
  document.addEventListener('marketchange', async () => {
    await window.loadCatalogForMarket(Currency.getMarket());
    if (document.getElementById('featuredGrid')) {
      renderProducts('featuredGrid', PRODUCTS.filter(p => p.featured));
      renderProducts('newGrid', PRODUCTS.filter(p => p.isNew));
      renderProducts('bestGrid', PRODUCTS.filter(p => p.bestSeller));
    }
  });

  // Newsletter
  const nf = document.getElementById('newsletterForm');
  if (nf) nf.addEventListener('submit', e => {
    e.preventDefault(); nf.reset(); alert('Thanks for subscribing to Glow & Bloom! ✨');
  });
});

function initHero() {
  const slides = document.querySelectorAll('.hero-slide');
  const dotsWrap = document.getElementById('heroDots');
  if (!slides.length || !dotsWrap) return;
  let idx = 0;
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    if (i === 0) b.classList.add('active');
    b.addEventListener('click', () => go(i));
    dotsWrap.appendChild(b);
  });
  function go(i) {
    slides[idx].classList.remove('active');
    dotsWrap.children[idx].classList.remove('active');
    idx = i;
    slides[idx].classList.add('active');
    dotsWrap.children[idx].classList.add('active');
  }
  setInterval(() => go((idx + 1) % slides.length), 5000);
}

function renderCategories() {
  const grid = document.getElementById('categoryGrid');
  grid.innerHTML = '';
  CATEGORIES.forEach(c => {
    const count = PRODUCTS.filter(p => p.category === c.id).length;
    const el = document.createElement('a');
    el.href = `pages/products.html?category=${c.id}`;
    el.className = 'category-card';
    el.innerHTML = `<div class="cat-icon">${c.icon}</div><h4>${c.name}</h4><small>${count} items</small>`;
    grid.appendChild(el);
  });
}

function renderProducts(containerId, list) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  grid.innerHTML = '';
  list.forEach(p => grid.appendChild(productCard(p)));
}

function productCard(p) {
  const price = Currency.priceFor(p);
  const old = p.discount ? Math.round(price / (1 - p.discount / 100)) : 0;
  const wished = Cart.wishlist.includes(p.id);
  const card = document.createElement('div');
  card.className = 'product-card';
  card.innerHTML = `
    <div class="product-thumb">
      <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
      ${p.discount ? `<span class="discount-badge">-${p.discount}%</span>` : ''}
      <button class="wish-btn ${wished ? 'active' : ''}" data-wish="${p.id}">♥</button>
    </div>
    <div class="product-body">
      <h4>${p.name}</h4>
      <span class="sku">${p.sku}</span>
      <div class="price-row">
        <span class="price">${Currency.format(price)}</span>
        ${old ? `<span class="old-price">${Currency.format(old)}</span>` : ''}
      </div>
      <button class="add-btn" data-add="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
        ${p.stock <= 0 ? 'Out of Stock' : '🛒 Add to Cart'}
      </button>
    </div>`;
  card.querySelector('[data-add]').addEventListener('click', e => {
    e.preventDefault(); Cart.add(p.id); flash(e.target, 'Added ✓');
  });
  card.querySelector('[data-wish]').addEventListener('click', e => {
    e.preventDefault(); Cart.toggleWish(p.id);
    e.target.classList.toggle('active');
  });
  return card;
}

function flash(btn, text) {
  const orig = btn.textContent;
  btn.textContent = text;
  setTimeout(() => (btn.textContent = orig), 900);
}