const serverless = require('serverless-http');
const app = require('../../backend/server');

// Keep API routes, authentication, validation, Supabase access and uploads
// in the existing Express application. Netlify's synchronous function payload
// limit is 6 MB; binary requests are base64 encoded by the platform.
exports.handler = serverless(app, {
  binary: ['multipart/form-data', 'image/jpeg', 'image/png', 'image/webp']
});
