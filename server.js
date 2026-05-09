/**
 * ShopBug — Express Backend
 *
 * INTENTIONAL BUGS (for agent testing):
 *  BUG-01 [/api/cart/total]   Subtotal ignores qty — uses price once per item regardless of quantity
 *  BUG-02 [/api/coupon/apply] Discount accumulates on every call instead of being idempotent
 *  BUG-03 [/api/cart/total]   Tax calculated on pre-discount subtotal, then added to discounted base
 *  BUG-04 [/api/coupon/apply] FLAT50 coupon uses percentage math instead of flat deduction
 *  BUG-05 [/api/cart/add]     Duplicate items not merged — same product added as new row each time
 */

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ── In-memory store ──────────────────────────────────────────────────────────
let cart = [];       // [{ id, name, emoji, price, qty }]
let discount = 0;    // BUG-02: never reset between coupon applications
let appliedCoupon = null;

const PRODUCTS = [
  { id: 1, name: 'Mechanical Keyboard',      emoji: '⌨️',  price: 4999 },
  { id: 2, name: 'Noise-Cancel Headphones',  emoji: '🎧', price: 7499 },
  { id: 3, name: 'USB-C Hub 7-in-1',         emoji: '🔌', price: 2299 },
  { id: 4, name: 'Webcam 4K',                emoji: '📷', price: 5499 },
  { id: 5, name: 'Ergonomic Mouse',          emoji: '🖱️',  price: 1899 },
  { id: 6, name: 'Desk Mat XL',              emoji: '🖥️',  price:  999 },
];

const COUPONS = {
  SAVE10: { type: 'percent', value: 10 },
  FLAT50: { type: 'flat',    value: 50  },
};

// ── Routes ───────────────────────────────────────────────────────────────────

// GET /api/products
app.get('/api/products', (req, res) => {
  res.json(PRODUCTS);
});

// GET /api/cart
app.get('/api/cart', (req, res) => {
  res.json({ cart, discount, appliedCoupon });
});

// POST /api/cart/add   body: { productId }
app.post('/api/cart/add', (req, res) => {
  const { productId } = req.body;
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  // BUG-05: always pushes a new entry — never checks if item already exists
  cart.push({ ...product, qty: 1 });

  res.json({ cart });
});

// PATCH /api/cart/:id/qty   body: { delta: +1 | -1 }
app.patch('/api/cart/:id/qty', (req, res) => {
  const id = parseInt(req.params.id);
  const { delta } = req.body;
  const item = cart.find(i => i.id === id);
  if (!item) return res.status(404).json({ error: 'Item not in cart' });

  item.qty = Math.max(1, item.qty + delta);
  res.json({ cart });
});

// DELETE /api/cart/:id
app.delete('/api/cart/:id', (req, res) => {
  const id = parseInt(req.params.id);
  cart = cart.filter(i => i.id !== id);
  res.json({ cart });
});

// DELETE /api/cart  (clear all)
app.delete('/api/cart', (req, res) => {
  cart = [];
  discount = 0;
  appliedCoupon = null;
  res.json({ cart, discount });
});

// POST /api/coupon/apply   body: { code }
app.post('/api/coupon/apply', (req, res) => {
  const code = (req.body.code || '').trim().toUpperCase();
  const coupon = COUPONS[code];
  if (!coupon) return res.status(400).json({ error: 'Invalid coupon code' });

  // BUG-01: subtotal ignores qty for the discount base calculation
  const subtotal = cart.reduce((sum, item) => sum + item.price, 0); // BUG-01

  appliedCoupon = code;

  if (coupon.type === 'percent') {
    // BUG-02: += accumulates; should be = (assignment)
    discount += subtotal * (coupon.value / 100);
  } else {
    // BUG-04: FLAT50 should add coupon.value (50) but instead applies percent math
    discount += subtotal * (coupon.value / 100); // 50/100 = 50% off — wildly wrong
  }

  res.json({ discount: parseFloat(discount.toFixed(2)), appliedCoupon });
});

// GET /api/cart/total
app.get('/api/cart/total', (req, res) => {
  // BUG-01: subtotal ignores qty — counts each product once regardless of quantity
  const subtotal = cart.reduce((sum, item) => sum + item.price, 0);

  const discounted = subtotal - discount;

  // BUG-03: tax base is original subtotal, not discounted price
  const tax = parseFloat((subtotal * 0.18).toFixed(2)); // should be discounted * 0.18

  // BUG-03: total mixes bases — discounted price + tax-on-undiscounted price
  const total = parseFloat((discounted + tax).toFixed(2));

  res.json({
    subtotal: parseFloat(subtotal.toFixed(2)),
    discount: parseFloat(discount.toFixed(2)),
    discounted: parseFloat(discounted.toFixed(2)),
    tax,
    total,
  });
});

// POST /api/checkout
app.post('/api/checkout', (req, res) => {
  if (cart.length === 0) return res.status(400).json({ error: 'Cart is empty' });
  const orderId = 'ORD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  cart = [];
  discount = 0;
  appliedCoupon = null;
  res.json({ success: true, orderId });
});

// ── Start ────────────────────────────────────────────────────────────────────
const PORT = 3001;
app.listen(PORT, () => {
  console.log(`ShopBug backend running on http://localhost:${PORT}`);
  console.log('Bugs active: BUG-01 through BUG-05');
});
