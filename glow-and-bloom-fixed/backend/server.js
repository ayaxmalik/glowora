const express = require('express');
const morgan = require('morgan');
const path = require('path');
const env = require('./config/env');
const security = require('./middleware/security');
const { globalLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');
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