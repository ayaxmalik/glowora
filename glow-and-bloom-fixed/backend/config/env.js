const dotenv = require('dotenv');
dotenv.config();

const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',

  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_PAYMENT_BUCKET: process.env.SUPABASE_PAYMENT_BUCKET || 'payment-proofs',
  SUPABASE_PRODUCT_BUCKET: process.env.SUPABASE_PRODUCT_BUCKET || 'product-images',

  WHATSAPP_API_VERSION: process.env.WHATSAPP_API_VERSION || 'v20.0',
  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || '',
  WHATSAPP_ADMIN_NUMBER: process.env.WHATSAPP_ADMIN_NUMBER || '923714333635',
  WHATSAPP_ENABLED: process.env.WHATSAPP_ENABLED === 'true',

  MAX_UPLOAD_MB: Number(process.env.MAX_UPLOAD_MB) || 5,
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
};

env.hasSupabase = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

module.exports = env;