const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/order.service');
const storage = require('../services/storage.service');

/** POST /api/orders/upload-proof  (multipart: proof) */
exports.uploadProof = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });

  // order number is optional; can be generated before upload if client sends it
  const orderNumber = req.body.order_number || 'pending';

  const { path } = await storage.uploadPaymentProof({
    buffer: req.file.buffer,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    orderNumber,
  });

  res.json({ success: true, data: { path } });   // path, not public URL
});

exports.create = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.body);
  res.status(201).json({ success: true, data: order });
});

exports.track = asyncHandler(async (req, res) => {
  const order = await orderService.getByOrderNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
  res.json({
    success: true,
    data: {
      order_number: order.order_number,
      status: order.status,
      payment_method: order.payment_method,
      payment_status: order.payment_status,
      total_amount: order.total_amount,
      currency: order.currency_code,
      created_at: order.created_at,
    },
  });
});

exports.list = asyncHandler(async (_req, res) => {
  const orders = await orderService.listOrders();
  res.json({ success: true, count: orders.length, data: orders });
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.orderNumber, req.body.status);
  res.json({ success: true, data: order });
});