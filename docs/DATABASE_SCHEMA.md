# Database schema (MongoDB / Mongoose)

| Collection | Key fields | Indexes |
|---|---|---|
| `users` | name, email (unique, lowercase), passwordHash (select:false), role, phone, isActive, title, commissionPct, wishlist[≤200 → products], addresses[≤10], loyaltyPoints, resetTokenHash/resetExpires (select:false) | unique `email`, `role`, text(name,email) |
| `sessions` | user, family, tokenHash (unique, SHA-256 of refresh JWT), revoked, expiresAt | unique `tokenHash`, `user`, `family`, **TTL** on `expiresAt` |
| `products` | name, slug (unique), sku (unique sparse), category (enum), brand, description, price, compareAtPrice, cost, stock (≥0), lowStockThreshold, image, isActive, isFeatured | unique `slug`, `sku`; compound `{category,isActive,price}`; text(name,brand,description) |
| `orders` | number (unique), source web/pos, user, cashier, items[≤50]{product,name,price,cost,qty}, subtotal, discount, shipping, total, status, payment, address, note | unique `number`, `status`, `source`, `createdAt`, `{user,createdAt}` |
| `services` | name (unique), category, durationMin, price, isActive | unique `name` |
| `bookings` | client, service, stylist, start, end, price, status, note | `{stylist,start,end}`, `start`, `status`, `client` |
| `stockmovements` | product, delta, reason (restock/sale/adjustment/damage/return), ref, by | `product`, `createdAt` |
| `expenses` | title, category, amount, date, by | `date` |

## Relationships

`orders.user → users`, `orders.items.product → products`, `bookings.{client,stylist} → users`, `bookings.service → services`, `stockmovements.product → products`, `users.wishlist → products`.

## Rules

- Bounded arrays only (wishlist ≤ 200, addresses ≤ 10, order lines ≤ 50).
- Stock is changed only by conditional atomic `$inc`, never read-modify-write.
- Prices are copied onto order lines; products are soft-deleted (`isActive:false`).
- Indexes are created at startup with `createIndexes()` (additive only). There are no destructive migrations. Before any schema change that renames or removes a field, write a one-off script, run it on a restored backup first, then production, and record it in the PR.
- The seed script refuses to run when `NODE_ENV=production` and only inserts into empty collections.
