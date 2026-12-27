const express = require('express');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs/promises');
const env = require('./config/env');
const security = require('./middleware/security');
const { globalLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');
const productService = require('./services/product.service');
const categoryService = require('./services/category.service');
const logger = require('./utils/logger');

const app = express();

// Railway terminates TLS and forwards requests through one trusted proxy.
// This is required by express-rate-limit to read the client IP safely.
app.set('trust proxy', 1);

security(app);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan('dev'));
app.use(globalLimiter);

// Static uploads (Phase 2 local; Phase 3 uses Supabase signed URLs)
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));
// Build a live sitemap so every published product can be discovered by search engines.
// Keep this before express.static so this route takes precedence over the static fallback file.
app.get('/sitemap.xml', async (_req, res) => {
  try {
    const products = await productService.list({ market: 'ALL' });
    const staticUrls = [
      '/',
      '/pages/products.html',
      '/pages/categories.html',
      '/pages/beauty-journal.html',
      '/pages/advertise.html',
      '/pages/affiliate-disclosure.html',
      '/pages/about.html',
      '/pages/contact.html',
      '/pages/privacy-policy.html',
      '/pages/delivery-policy.html',
    ];
    const productUrls = products
      .filter(product => product && product.id)
      .map(product => ({
        url: '/pages/product.html?id=' + encodeURIComponent(product.id),
        lastmod: product.updated_at ? new Date(product.updated_at).toISOString().slice(0, 10) : null,
        product,
      }));
    const entries = [...staticUrls.map(url => ({url, lastmod: null})), ...productUrls];
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\\n' +
      entries.map(entry => {
        const product = entry.product;
        const videoUrl = product && (product.video_url || (Array.isArray(product.videos) ? product.videos[0] : null));
        const thumbnail = product && Array.isArray(product.images) ? product.images[0] : null;
        const isDirectVideo = typeof videoUrl === 'string' && /^https?:\\/\\/.+\\.(mp4|webm|mov)(?:[?#].*)?$/i.test(videoUrl);
        const description = product ? String(product.short_description || product.description || ('Watch the product video for ' + product.name + ' at Glow & Bloom.')).replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 2048) : '';
        const videoEntry = isDirectVideo && thumbnail
          ? '<video:video><video:thumbnail_loc>' + escapeHtml(thumbnail) + '</video:thumbnail_loc><video:title>' + escapeHtml(product.name) + '</video:title><video:description>' + escapeHtml(description || ('Product video for ' + product.name)) + '</video:description><video:content_loc>' + escapeHtml(videoUrl) + '</video:content_loc></video:video>'
          : '';
        return '  <url><loc>https://glowandbloom.online' + entry.url + '</loc>' +
          (entry.lastmod ? '<lastmod>' + entry.lastmod + '</lastmod>' : '') + videoEntry + '</url>';
      }).join('\\n') +
      '\\n</urlset>';
    res.type('application/xml').set('Cache-Control', 'public, max-age=300').send(xml);
  } catch (error) {
    logger.error('Could not generate sitemap:', error);
    res.status(503).type('text/plain').send('Sitemap temporarily unavailable');
  }
});

// Server-render product details so search crawlers receive meaningful HTML without JavaScript.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
app.get('/pages/product.html', async (req, res, next) => {
  try {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(404).type('text/plain').send('Product not found');
    const product = await productService.getById(id, 'ALL');
    if (!product || product.active === false) {
      return res.status(404).type('text/html').send('<!doctype html><html><head><meta name="robots" content="noindex"><title>Product unavailable — Glow &amp; Bloom</title></head><body><main><h1>Product unavailable</h1><p>This product could not be found.</p><a href="/pages/products.html">Browse products</a></main></body></html>');
    }
    const file = await fs.readFile(path.resolve(__dirname, '../frontend/pages/product.html'), 'utf8');
    const title = product.name + ' — Glow & Bloom';
    const rawDescription = String(product.short_description || product.description || ('Shop ' + product.name + ' at Glow & Bloom.'));
    const description = rawDescription.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
    const metaSource = description.length >= 70
      ? description
      : 'Explore ' + product.name + ' at Glow & Bloom. View product images, price, availability and delivery details for your selected market.';
    const metaDescription = metaSource.length > 160
      ? metaSource.slice(0, 157).replace(/\s+\S*$/, '') + '…'
      : metaSource;
    const image = Array.isArray(product.images) && product.images[0] ? product.images[0] : '';
    const canonical = 'https://glowandbloom.online/pages/product.html?id=' + encodeURIComponent(product.id);
    const seoHead = '<meta name="description" content="' + escapeHtml(metaDescription) + '">' +
      '<link rel="canonical" href="' + escapeHtml(canonical) + '">' +
      '<meta property="og:type" content="product"><meta property="og:title" content="' + escapeHtml(title) + '">' +
      '<meta property="og:description" content="' + escapeHtml(metaDescription) + '">' +
      (image ? '<meta property="og:image" content="' + escapeHtml(image) + '">' : '');
    const videoUrl = product.video_url || (Array.isArray(product.videos) ? product.videos[0] : null);
    const isDirectVideo = typeof videoUrl === 'string' && /^https?:\\/\\/.+\\.(mp4|webm|mov)(?:[?#].*)?$/i.test(videoUrl);
    const videoMarkup = isDirectVideo
      ? '<video controls playsinline preload="metadata" style="display:block;width:100%;max-width:760px;height:auto;margin:20px 0"><source src="' + escapeHtml(videoUrl) + '" type="' + (/\\.webm(?:[?#]|$)/i.test(videoUrl) ? 'video/webm' : 'video/mp4') + '">Your browser does not support the video tag.</video>'
      : '';
    const visibleContent = '<article class="server-product-content"><h1>' + escapeHtml(product.name) + '</h1>' +
      (image ? '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(product.name) + '" style="max-width:100%;height:auto">' : '') +
      videoMarkup + '<p>' + escapeHtml(description) + '</p><p><strong>Price:</strong> ' + escapeHtml(product.currency || 'PKR') + ' ' + escapeHtml(product.price) + '</p>' +
      '<p><a href="/pages/products.html">Browse all products</a></p></article>';
    const jsonLd = {'@context':'https://schema.org/','@type':'Product',name:product.name,description:metaSource,image:image?[image]:undefined,sku:product.sku||undefined,offers:{'@type':'Offer',price:String(product.price),priceCurrency:product.currency||'PKR',availability:Number(product.stock)>0?'https://schema.org/InStock':'https://schema.org/OutOfStock',url:canonical}};
    const jsonScript = '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, '\\\\u003c') + '</script>';
    const html = file.replace('<title>Product — Glow &amp; Bloom</title>', '<title>' + escapeHtml(title) + '</title>')
      .replace('<title>Product — Glow & Bloom</title>', '<title>' + escapeHtml(title) + '</title>')
      .replace('</head>', seoHead + jsonScript + '</head>')
      .replace('<div class="container" id="productWrap" style="padding:40px 0 60px"></div>', '<div class="container" id="productWrap" style="padding:40px 0 60px">' + visibleContent + '</div>');
    res.status(200).type('html').set('Cache-Control','public, max-age=120').send(html);
  } catch (error) { next(error); }
});

// Provide crawlable product links and metadata in the initial all-products HTML.
app.get('/pages/products.html', async (_req, res, next) => {
  try {
    const products = await productService.list({ market: 'ALL' });
    const file = await fs.readFile(path.resolve(__dirname, '../frontend/pages/products.html'), 'utf8');
    const links = products.map(product => {
      const href = '/pages/product.html?id=' + encodeURIComponent(product.id);
      return '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(product.name) + '</a></li>';
    }).join('');
    const crawlable = '<nav class="seo-product-index" aria-label="All published products"><h2>Browse all published products</h2><ul>' + links + '</ul></nav>';
    const meta = '<meta name="description" content="Browse the published product collection at Glow &amp; Bloom. Explore product details, availability and prices."><link rel="canonical" href="https://glowandbloom.online/pages/products.html">';
    const html = file.replace('</head>', meta + '</head>')
      .replace('<div class="product-grid" id="productGrid" style="padding-bottom:60px"></div>', '<div class="product-grid" id="productGrid" style="padding-bottom:60px"></div>' + crawlable);
    res.status(200).type('html').set('Cache-Control','public, max-age=120').send(html);
  } catch (error) { next(error); }
});

// Render category links in the initial HTML so search engines can discover each collection.
app.get('/pages/categories.html', async (_req, res, next) => {
  try {
    const categories = await categoryService.list();
    const file = await fs.readFile(path.resolve(__dirname, '../frontend/pages/categories.html'), 'utf8');
    const links = categories.map(category => {
      const href = '/pages/products.html?category=' + encodeURIComponent(category.slug || category.id);
      const count = Number(category.product_count || 0);
      return '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(category.name) + '</a>' +
        (count ? ' <span>(' + count + ' products)</span>' : '') + '</li>';
    }).join('');
    const crawlable = '<nav class="seo-category-index" aria-label="All product categories"><h2>Browse all product categories</h2><ul>' + links + '</ul></nav>';
    const html = file.replace('<div class="category-grid" id="categoryGrid" style="grid-template-columns:repeat(3,1fr);margin-top:24px"></div>', '<div class="category-grid" id="categoryGrid" style="grid-template-columns:repeat(3,1fr);margin-top:24px"></div>' + crawlable);
    res.status(200).type('html').set('Cache-Control','public, max-age=120').send(html);
  } catch (error) { next(error); }
});

// Serve storefront and admin UI from the same origin in production.
app.use('/admin', express.static(path.resolve(__dirname, '../admin')));
app.use(express.static(path.resolve(__dirname, '../frontend')));

app.get('/api', (_req, res) => { res.json({ success: true, message: 'Glow & Bloom API', docs: '/api' }); });
app.get('/api/health', (_req,res)=>res.json({success:true,service:'glow-and-bloom',time:new Date().toISOString()}));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
  logger.info(`Glow & Bloom backend running on http://localhost:${env.PORT}`);
  logger.info(`Mode: ${env.NODE_ENV} | Supabase: ${env.hasSupabase ? 'yes' : 'in-memory'} | WhatsApp: ${env.WHATSAPP_ENABLED ? 'enabled' : 'disabled'}`);
});