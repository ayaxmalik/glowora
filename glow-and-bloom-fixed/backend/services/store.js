const MARKETS = [
  { code: 'PK', name: 'Pakistan', currency: 'PKR', symbol: 'Rs', active: true, shipping: 250 },
  { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', symbol: 'SAR', active: true, shipping: 25 },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', symbol: 'AED', active: true, shipping: 25 },
];

const CATEGORIES = [
  { id: 'skincare', name: 'Skincare', description: 'Serums, moisturizers & masks' },
  { id: 'fragrances', name: 'Fragrances', description: 'Eau de parfum & body mists' },
  { id: 'makeup', name: 'Makeup', description: 'Lips, eyes & complexion' },
  { id: 'haircare', name: 'Haircare', description: 'Shampoos, oils & treatments' },
  { id: 'wellness', name: 'Wellness', description: 'Supplements & self-care' },
  { id: 'accessories', name: 'Accessories', description: 'Bags, pouches & tools' },
];

const PRODUCTS = [
  { id:'p1', name:'Radiance Vitamin C Serum', sku:'GB-SK-001', category_id:'skincare', featured:true, is_new:true, best_seller:true, stock:42, discount:20, description:'Brightening vitamin C serum with hyaluronic acid.', short_description:'Glow-boosting daily serum.', images:['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600'], active:true, prices:{PK:4200,SA:135,AE:130} },
  { id:'p2', name:'Velvet Rose Eau de Parfum', sku:'GB-FR-002', category_id:'fragrances', featured:true, is_new:false, best_seller:true, stock:28, discount:15, description:'Long-lasting rose & oud fragrance.', short_description:'Signature rose scent.', images:['https://images.unsplash.com/photo-1541643600914-78b084683601?w=600'], active:true, prices:{PK:8900,SA:290,AE:280} },
  { id:'p3', name:'Matte Luxe Lipstick Set', sku:'GB-MU-003', category_id:'makeup', featured:true, is_new:true, best_seller:false, stock:60, discount:25, description:'Set of 5 velvet matte lipsticks.', short_description:'5-shade matte set.', images:['https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=600'], active:true, prices:{PK:3500,SA:115,AE:110} },
  { id:'p4', name:'Argan Repair Hair Oil', sku:'GB-HR-004', category_id:'haircare', featured:false, is_new:true, best_seller:true, stock:35, discount:10, description:'Cold-pressed argan oil.', short_description:'Nourishing hair oil.', images:['https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600'], active:true, prices:{PK:2800,SA:90,AE:88} },
  { id:'p5', name:'Calm Bloom Wellness Tea', sku:'GB-WL-005', category_id:'wellness', featured:true, is_new:false, best_seller:false, stock:50, discount:0, description:'Herbal blend for relaxation.', short_description:'Relaxing herbal tea.', images:['https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600'], active:true, prices:{PK:1900,SA:62,AE:60} },
  { id:'p6', name:'Bloom Cosmetic Pouch', sku:'GB-AC-006', category_id:'accessories', featured:false, is_new:true, best_seller:false, stock:80, discount:15, description:'Vegan leather pouch.', short_description:'Chic cosmetic pouch.', images:['https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600'], active:true, prices:{PK:2500,SA:82,AE:79} },
  { id:'p7', name:'Hydra Glow Moisturizer', sku:'GB-SK-007', category_id:'skincare', featured:true, is_new:false, best_seller:true, stock:30, discount:10, description:'48-hour hydration gel-cream.', short_description:'Deep hydration cream.', images:['https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600'], active:true, prices:{PK:3800,SA:120,AE:118} },
  { id:'p8', name:'Oud Royale Body Mist', sku:'GB-FR-008', category_id:'fragrances', featured:false, is_new:true, best_seller:false, stock:44, discount:20, description:'Warm oud & amber body mist.', short_description:'Warm oud mist.', images:['https://images.unsplash.com/photo-1594035910387-fea47794261f?w=600'], active:true, prices:{PK:2600,SA:85,AE:82} },
];

const BANK_SETTINGS = {
  bank_name: 'Meezan Bank',
  account_holder: 'Glow & Bloom',
  account_number: '0123-4567890123',
  iban: 'PK00MEZN0001234567890123',
  instructions: 'Transfer the exact order total, then upload your payment screenshot. Admin verifies manually.',
  active: true,
};

const orders = [];
const notifications = [];

module.exports = { MARKETS, CATEGORIES, PRODUCTS, BANK_SETTINGS, orders, notifications };