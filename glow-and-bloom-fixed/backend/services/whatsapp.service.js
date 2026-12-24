const env = require('../config/env');
const logger = require('../utils/logger');

/**
 * Official WhatsApp Business Cloud API sender.
 * Docs: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
 * Never exposes credentials to frontend; fails gracefully if not configured.
 */
async function sendMessage(to, body) {
  if (!env.WHATSAPP_ENABLED) {
    logger.warn('[whatsapp] disabled — skipping message to', to);
    return { ok: false, skipped: true, reason: 'WHATSAPP_ENABLED=false' };
  }
  if (!env.WHATSAPP_PHONE_NUMBER_ID || !env.WHATSAPP_ACCESS_TOKEN) {
    logger.warn('[whatsapp] credentials missing — skipping message to', to);
    return { ok: false, skipped: true, reason: 'missing credentials' };
  }
  const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body },
  };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      logger.error('[whatsapp] API error', data);
      return { ok: false, error: data };
    }
    logger.info('[whatsapp] sent to', to);
    return { ok: true, data };
  } catch (err) {
    logger.error('[whatsapp] network error', err.message);
    return { ok: false, error: err.message };
  }
}

function formatNewOrder(order) {
  const lines = [
    `🛍️ *New Order — Glow & Bloom*`,
    `Order: ${order.order_number}`,
    `Customer: ${order.customer_name}`,
    `Phone: ${order.customer_phone}`,
    `Country: ${order.country} | City: ${order.city}`,
    `Payment: ${order.payment_method.toUpperCase()}`,
    `Total: ${order.currency} ${order.total_amount}`,
    '',
    '*Items:*',
    ...order.items.map(i => `• ${i.name} ×${i.quantity} @ ${order.currency} ${i.unit_price}`),
    '',
    `Status: ${order.status}`,
  ];
  return lines.join('\n');
}

async function notifyNewOrder(order) {
  return sendMessage(env.WHATSAPP_ADMIN_NUMBER, formatNewOrder(order));
}

async function notifyPaymentProof(order) {
  return sendMessage(
    env.WHATSAPP_ADMIN_NUMBER,
    `💳 *Payment Proof Uploaded*\nOrder: ${order.order_number}\nCustomer: ${order.customer_name}\nTotal: ${order.currency} ${order.total_amount}\nPlease verify in admin dashboard.`
  );
}

async function notifyStatusChange(order, status) {
  return sendMessage(
    env.WHATSAPP_ADMIN_NUMBER,
    `🔔 *Order Status Updated*\nOrder: ${order.order_number}\nNew status: ${status}`
  );
}

module.exports = { sendMessage, notifyNewOrder, notifyPaymentProof, notifyStatusChange };