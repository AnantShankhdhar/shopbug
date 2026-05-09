# ShopBug — Buggy Shopping Cart

A deliberately broken shopping cart app split into a **frontend** (HTML/JS) and **backend** (Node.js/Express). Built for error-fixing agent testing.

---

## Project Structure

```
shopbug/
├── backend/
│   ├── server.js       ← Express API (all bugs live here)
│   └── package.json
└── frontend/
    └── index.html      ← UI (fetches from backend via REST)
```

---

## Quick Start

### 1. Start the backend
```bash
cd backend
npm install
node server.js
# Running on http://localhost:3001
```

### 2. Open the frontend
```bash
# Just open in browser — no build step needed
open frontend/index.html
# Or serve it:
npx serve frontend
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/products | List all products |
| GET | /api/cart | Get current cart state |
| POST | /api/cart/add | Add item `{ productId }` |
| PATCH | /api/cart/:id/qty | Change qty `{ delta: ±1 }` |
| DELETE | /api/cart/:id | Remove item |
| DELETE | /api/cart | Clear cart |
| POST | /api/coupon/apply | Apply coupon `{ code }` |
| GET | /api/cart/total | Get computed totals |
| POST | /api/checkout | Place order |

---

## Bug Manifest

All bugs are in `backend/server.js`.

| ID | Location | Bug | Fix |
|----|----------|-----|-----|
| BUG-01 | `getSubtotal` inline in routes | `item.price` used without `* item.qty` — qty ignored in all totals | Change to `item.price * item.qty` |
| BUG-02 | `POST /api/coupon/apply` | `discount +=` accumulates on every call instead of replacing | Change `+=` to `=` |
| BUG-03 | `GET /api/cart/total` | Tax computed on pre-discount `subtotal`, then added to `discounted` — mixed bases | Use `discounted * 0.18` for tax |
| BUG-04 | `POST /api/coupon/apply` | FLAT50 (type `'flat'`) runs percent math `subtotal * (50/100)` — 50% off instead of ₹50 | Use `discount = coupon.value` for flat type |
| BUG-05 | `POST /api/cart/add` | Always pushes a new cart row — never merges duplicates | Check if item exists, increment qty if so |

---

## Valid Coupons

| Code | Effect |
|------|--------|
| `SAVE10` | 10% off subtotal |
| `FLAT50` | ₹50 flat off (bugged: applies 50% instead) |
