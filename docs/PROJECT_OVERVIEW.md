# Project overview

## Purpose and users

| Role | Can do |
|---|---|
| customer | Shop, check out, manage account/wishlist/addresses, book and cancel own bookings, see own orders |
| cashier | POS sales, view/update online orders, bookings, clients |
| stylist | View calendar and clients, update booking status |
| manager | Everything operational: products, inventory, services, finance |
| admin | Everything, including staff accounts |

Permissions live in one map (`backend/src/constants/index.js`) and are enforced by `authorize()` on every route. The frontend only hides links; it is never the source of truth.

## Workflows

1. **Online order**: cart (browser) → `POST /orders` → server loads prices from DB → atomic stock reservation per line → order + stock movements + loyalty points. Failure at any line restores already-reserved stock.
2. **POS sale**: same service as above with `source: pos`, paid immediately, no shipping.
3. **Booking**: service + stylist + start time → end time computed from service duration → overlap check against the stylist's active bookings → 409 `SLOT_TAKEN` on conflict.
4. **Cancellation**: an order can be cancelled before shipping; stock returns exactly once (atomic claim on the status change).
5. **Finance**: revenue = non-cancelled order totals + completed booking prices; profit = revenue − cost of goods − expenses.

## Architecture decisions

- **Atomic updates instead of transactions** for stock. Conditional `updateOne({stock: {$gte: qty}}, {$inc})` is oversell-proof on any MongoDB (standalone, replica set, Atlas) and avoids the replica-set requirement. Trade-off: a crash mid-checkout can leave reserved stock without an order; the compensation handles errors but not a hard process kill. If you need strict all-or-nothing, run on a replica set and wrap `placeOrder` in `session.withTransaction`.
- **Access token in memory, refresh token in an HttpOnly cookie** with rotation and reuse detection.
- **Soft delete for products** so historical orders keep valid references.
- **Order lines snapshot name, price and cost** so later price edits never change history.

## Animation system

`frontend/src/animations/` holds tokens (`motionConfig`), variants, transitions and scroll helpers. Reusable components: `PageTransition`, `ScrollReveal`, `AnimatedSection`/`Item`, `AnimatedCard`, `AnimatedCounter`, `AnimatedButton`, `AnimatedModal`, `LoadingAnimation`. Only `transform` and `opacity` are animated; `MotionConfig reducedMotion="user"` plus a CSS media query honour reduced-motion settings.

## Pages

Storefront: `/`, `/shop`, `/product/:slug`, `/cart`, `/checkout`, `/order/:id`, `/book`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/account` (orders, bookings, wishlist, profile).
Admin: `/admin` (overview), `/admin/pos`, `/calendar`, `/orders`, `/products`, `/inventory`, `/services`, `/clients`, `/staff`, `/finance`.
