let activeShopFilter = 'all';
let activeShopCategory = 'all';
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
  setupShopFilters();
  if (document.getElementById('allProductsGrid')) renderShopProducts();

  // Re-render on market change
  document.addEventListener('marketchange', async () => {
    await window.loadCatalogForMarket(Currency.getMarket());
    renderCategories();
    renderShopProducts();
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
  if (!grid) return;
  grid.innerHTML = '';
  const all = document.createElement('button');
  all.type = 'button'; all.className = 'category-chip' + (activeShopCategory === 'all' ? ' active' : '');
  all.textContent = 'All Categories';
  all.onclick = () => { activeShopCategory = 'all'; renderCategories(); renderShopProducts(); };
  grid.appendChild(all);
  CATEGORIES.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'category-chip' + (activeShopCategory === c.id ? ' active' : '');
    b.textContent = c.name;
    b.onclick = () => { activeShopCategory = c.id; renderCategories(); renderShopProducts(); };
    grid.appendChild(b);
  });
}

function setupShopFilters() {
  const filters = document.getElementById('productFilters');
  if (!filters || filters.dataset.bound) return;
  filters.dataset.bound = '1';
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-shop-filter]');
    if (!button) return;
    activeShopFilter = button.dataset.shopFilter || 'all';
    filters.querySelectorAll('[data-shop-filter]').forEach(item => item.classList.toggle('active', item === button));
    renderShopProducts();
  });
}

function renderShopProducts() {
  let list = PRODUCTS.slice();
  if (activeShopFilter === 'featured') list = list.filter(p => p.featured);
  if (activeShopFilter === 'new') list = list.filter(p => p.isNew || p.is_new);
  if (activeShopFilter === 'best') list = list.filter(p => p.bestSeller || p.best_seller);
  if (activeShopCategory !== 'all') list = list.filter(p => p.category === activeShopCategory);
  const grid = document.getElementById('allProductsGrid');
  if (!grid) return;
  grid.innerHTML = '';
  if (!list.length) { grid.innerHTML = '<p class="muted empty-products">No products found in this selection.</p>'; return; }
  list.forEach(p => grid.appendChild(productCard(p)));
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
  const imageList = (Array.isArray(p.images) ? p.images : [])
    .map(image => typeof image === 'string' ? image : (image?.url || image?.image_url || image?.src || ''))
    .filter(Boolean);
  if (!imageList.length) imageList.push('https://via.placeholder.com/600x600?text=Glow+%26+Bloom');
  let imageIndex = 0;
  card.innerHTML = `
    <div class="product-thumb">
      <img class="product-card-image" src="${imageList[0]}" alt="${p.name}" loading="lazy" />
      ${imageList.length > 1 ? `
        <button class="product-image-arrow product-image-prev" type="button" aria-label="Previous image">‹</button>
        <button class="product-image-arrow product-image-next" type="button" aria-label="Next image">›</button>
        <span class="product-image-count">1 / ${imageList.length}</span>
      ` : ''}
      ${(p.videos?.length || p.video_url) ? '<span class="media-video-badge">▶ Video</span>' : ''}
      ${p.discount ? `<span class="discount-badge">-${p.discount}%</span>` : ''}
      <button class="wish-btn ${wished ? 'active' : ''}" data-wish="${p.id}">♥</button>
    </div>
    <div class="product-body">
      <h4><a class="product-details-link" href="/pages/product.html?id=${encodeURIComponent(p.id)}">${p.name}</a></h4>
      <span class="sku">${p.sku}</span>
      <div class="price-row">
        <span class="price">${Currency.format(price, p.currency || Currency.getCurrency())}</span>
        ${old ? `<span class="old-price">${Currency.format(old, p.currency || Currency.getCurrency())}</span>` : ''}
      </div>
      <a class="product-details-link" href="/pages/product.html?id=${encodeURIComponent(p.id)}">View Details →</a>
      <button class="add-btn" data-add="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
        ${p.stock <= 0 ? 'Out of Stock' : '🛒 Add to Cart'}
      </button>
    </div>`;
  if (imageList.length > 1) {
    const image = card.querySelector('.product-card-image');
    const counter = card.querySelector('.product-image-count');
    const showImage = nextIndex => {
      imageIndex = (nextIndex + imageList.length) % imageList.length;
      image.src = imageList[imageIndex];
      counter.textContent = `${imageIndex + 1} / ${imageList.length}`;
    };
    card.querySelector('.product-image-prev').addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation(); showImage(imageIndex - 1);
    });
    card.querySelector('.product-image-next').addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation(); showImage(imageIndex + 1);
    });
  }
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