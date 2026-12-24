const path = require('path');
const env = require('../config/env');
const { supabase, hasSupabase } = require('../config/supabase');
const logger = require('../utils/logger');

/**
 * Upload a payment proof to the PRIVATE 'payment-proofs' bucket.
 * Returns storage path (not a public URL).
 */
async function uploadPaymentProof({ buffer, originalName, mimeType, orderNumber }) {
  if (!hasSupabase) {
    logger.warn('[storage] supabase missing — returning stub path');
    return { path: `local/${Date.now()}_${originalName}`, stub: true };
  }
  const ext = path.extname(originalName || '').toLowerCase() || '.jpg';
  const key = `${orderNumber || 'pending'}/${Date.now()}${ext}`;
  const { error } = await supabase.storage
    .from(env.SUPABASE_PAYMENT_BUCKET)
    .upload(key, buffer, { contentType: mimeType, upsert: false });
  if (error) throw error;
  return { path: key };
}

/** Generate a short-lived signed URL for an admin to view a private proof. */
async function getSignedProofUrl(storagePath, expiresIn = 300) {
  if (!hasSupabase) return { url: null, stub: true };
  const { data, error } = await supabase.storage
    .from(env.SUPABASE_PAYMENT_BUCKET)
    .createSignedUrl(storagePath, expiresIn);
  if (error) throw error;
  return { url: data.signedUrl, expiresIn };
}

/** Public URL for product/category images (public buckets). */
function publicImageUrl(bucket, key) {
  if (!hasSupabase) return key;
  return supabase.storage.from(bucket).getPublicUrl(key).data.publicUrl;
}

module.exports = { uploadPaymentProof, getSignedProofUrl, publicImageUrl };