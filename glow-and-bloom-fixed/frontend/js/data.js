// Market-specific prices are stored in each product; markets are loaded from the live admin configuration.
// Price is stored as number in local currency (PKR / SAR / AED).
let MARKETS = [
  { code:'PK', name:'Pakistan', currency:'PKR', symbol:'Rs', rate_hint:1 },
  { code:'SA', name:'Saudi Arabia', currency:'SAR', symbol:'SAR', rate_hint:1 },
  { code:'AE', name:'United Arab Emirates', currency:'AED', symbol:'AED', rate_hint:1 },
];

let CATEGORIES = [
  { id:'skincare', name:'Skincare', icon:'🧴', desc:'Serums, moisturizers & masks' },
  { id:'fragrances', name:'Fragrances', icon:'🌸', desc:'Eau de parfum & body mists' },
  { id:'makeup', name:'Makeup', icon:'💄', desc:'Lips, eyes & complexion' },
  { id:'haircare', name:'Haircare', icon:'💇‍♀️', desc:'Shampoos, oils & treatments' },
  { id:'wellness', name:'Wellness', icon:'🌿', desc:'Supplements & self-care' },
  { id:'accessories', name:'Accessories', icon:'✨', desc:'Bags, pouches & tools' },
];

// Each product has an explicit price per market (NO auto conversion).
let PRODUCTS = [
  { id:'p1', name:'Radiance Vitamin C Serum', sku:'GB-SK-001', category:'skincare', featured:true, isNew:true, bestSeller:true, stock:42, discount:20,
    desc:'Brightening vitamin C serum with hyaluronic acid for a natural glow.', short:'Glow-boosting daily serum.',
    images:['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600'],
    prices:{ PK:4200, SA:135, AE:130 } },
  { id:'p2', name:'Velvet Rose Eau de Parfum', sku:'GB-FR-002', category:'fragrances', featured:true, isNew:false, bestSeller:true, stock:28, discount:15,
    desc:'Long-lasting rose & oud fragrance for everyday luxury.', short:'Signature rose scent.',
    images:['https://images.unsplash.com/photo-1541643600914-78b084683601?w=600'],
    prices:{ PK:8900, SA:290, AE:280 } },
  { id:'p3', name:'Matte Luxe Lipstick Set', sku:'GB-MU-003', category:'makeup', featured:true, isNew:true, bestSeller:false, stock:60, discount:25,
    desc:'Set of 5 velvet matte lipsticks in timeless shades.', short:'5-shade matte set.',
    images:['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600'],
    prices:{ PK:3500, SA:115, AE:110 } },
  { id:'p4', name:'Argan Repair Hair Oil', sku:'GB-HR-004', category:'haircare', featured:false, isNew:true, bestSeller:true, stock:35, discount:10,
    desc:'Cold-pressed argan oil for shiny, frizz-free hair.', short:'Nourishing hair oil.',
    images:['https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600'],
    prices:{ PK:2800, SA:90, AE:88 } },
  { id:'p5', name:'Calm Bloom Wellness Tea', sku:'GB-WL-005', category:'wellness', featured:true, isNew:false, bestSeller:false, stock:50, discount:0,
    desc:'Herbal blend of chamomile, lavender & rose for relaxation.', short:'Relaxing herbal tea.',
    images:['https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'],
    prices:{ PK:1900, SA:62, AE:60 } },
  { id:'p6', name:'Bloom Cosmetic Pouch', sku:'GB-AC-006', category:'accessories', featured:false, isNew:true, bestSeller:false, stock:80, discount:15,
    desc:'Travel-friendly vegan leather pouch with gold zipper.', short:'Chic cosmetic pouch.',
    images:['https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600'],
    prices:{ PK:2500, SA:82, AE:79 } },
  { id:'p7', name:'Hydra Glow Moisturizer', sku:'GB-SK-007', category:'skincare', featured:true, isNew:false, bestSeller:true, stock:30, discount:10,
    desc:'48-hour hydration gel-cream for all skin types.', short:'Deep hydration cream.',
    images:['https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600'],
    prices:{ PK:3800, SA:120, AE:118 } },
  { id:'p8', name:'Oud Royale Body Mist', sku:'GB-FR-008', category:'fragrances', featured:false, isNew:true, bestSeller:false, stock:44, discount:20,
    desc:'Refreshing body mist with warm oud & amber notes.', short:'Warm oud mist.',
    images:['https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600'],
    prices:{ PK:2600, SA:85, AE:82 } },
];

// Load configured active markets before the storefront initializes its country selector.
window.MarketsReady = (async () => {
  try {
    const response = await fetch(`${location.origin}/api/settings/markets`, {cache:'no-store'});
    const result = await response.json();
    if (response.ok && result.success && Array.isArray(result.data) && result.data.length) {
      MARKETS = result.data.map(m => ({...m, currency:m.currency_code||m.currency, symbol:m.symbol||m.currency_code||m.currency}));
    }
  } catch (error) { console.warn('Configured markets unavailable; using defaults.', error); }
  return MARKETS;
})();

// Load the real catalogue from the production API before any page renders.
window.GB_API_BASE = `${location.origin}/api`;
if (!['localhost','127.0.0.1'].includes(location.hostname)) { PRODUCTS=[]; CATEGORIES=[]; }
window.loadCatalogForMarket = async (market) => {
  try {
    const [pr, cr] = await Promise.all([
      fetch(`${GB_API_BASE}/products?market=${encodeURIComponent(market || 'PK')}`),
      fetch(`${GB_API_BASE}/categories`)
    ]);
    if (pr.ok) {
      const j = await pr.json();
      if (j.success && Array.isArray(j.data)) PRODUCTS = j.data.map(p => ({
        ...p, category: p.category_slug || p.category_id || '',
        desc: p.description || p.short_description || '', short: p.short_description || '',
        isNew: !!p.is_new, bestSeller: !!p.best_seller,
        prices: p.prices || { PK: Number(p.price || 0), SA: Number(p.price || 0), AE: Number(p.price || 0) },
        images: Array.isArray(p.images) && p.images.length ? p.images : ['https://via.placeholder.com/600x600?text=Glow+%26+Bloom'],
        videos: Array.isArray(p.videos) ? p.videos : (p.video_url ? [p.video_url] : [])
      }));
    }
    if (cr.ok) {
      const j = await cr.json();
      if (j.success && Array.isArray(j.data)) CATEGORIES = j.data.map(c => ({...c,id:c.slug||c.id,icon:'✨',desc:c.description||''}));
    }
  } catch (e) { console.warn('Live catalogue unavailable.', e); if (!['localhost','127.0.0.1'].includes(location.hostname)) { PRODUCTS=[]; CATEGORIES=[]; } }
  return { PRODUCTS, CATEGORIES };
};
window.CatalogReady = (async () => { await window.MarketsReady; return window.loadCatalogForMarket(localStorage.getItem('gb_country') || 'PK'); })();
