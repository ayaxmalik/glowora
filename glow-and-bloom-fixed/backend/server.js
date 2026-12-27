const express = require('express');
const morgan = require('morgan');
const path = require('path');
const env = require('./config/env');
const security = require('./middleware/security');
const { globalLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');
const productService = require('./services/product.service');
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
      .map(product => '/pages/product.html?id=' + encodeURIComponent(product.id));
    const urls = [...staticUrls, ...productUrls];
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\\n' +
      urls.map(url => '  <url><loc>https://glowandbloom.online' + url + '</loc></url>').join('\\n') +
      '\\n</urlset>';
    res.type('application/xml').set('Cache-Control', 'public, max-age=300').send(xml);
  } catch (error) {
    logger.error('Could not generate sitemap:', error);
    res.status(503).type('text/plain').send('Sitemap temporarily unavailable');
  }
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