# API reference (`/api/v1`)

Success: `{ "success": true, "message": "...", "data": {}, "meta": {} }`
Error: `{ "success": false, "message": "...", "errorCode": "CODE", "details": [{"field","message"}], "requestId": "..." }`
Auth: `Authorization: Bearer <accessToken>`. Lists accept `page`, `limit` (≤100), `sort` (whitelisted fields, `-` prefix = descending), `q`.

## Auth
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | /auth/register | – | `{name,email,password,phone?}` → `{user,accessToken}` + refresh cookie. 409 `EMAIL_TAKEN` |
| POST | /auth/login | – | 401 `INVALID_CREDENTIALS` (same message for unknown email), 403 `ACCOUNT_DISABLED` |
| POST | /auth/refresh | cookie | Rotates the refresh token. 401 `REFRESH_REUSED` revokes the whole session family |
| POST | /auth/logout | cookie | Revokes the family |
| POST | /auth/forgot-password | – | Always 200 |
| POST | /auth/reset-password | – | `{token,password}`; revokes all sessions |
| GET/PATCH | /auth/me | user | |
| POST/DELETE | /auth/me/addresses[/:id] | user | |
| POST | /auth/me/wishlist/:productId | user | Toggle |

## Catalog
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /products | public | Filters `category,minPrice,maxPrice,featured,q`; staff also `all=true`, `lowStock=true`. `cost` hidden from non-staff |
| GET | /products/:slugOrId | public | |
| POST/PATCH/DELETE | /products[/:id] | `products:write` | DELETE archives. Stock changes are rejected here; use inventory |
| GET | /services | public | |
| POST/PATCH | /services[/:id] | `services:write` | |
| GET | /stylists | public | Names and titles only |

## Orders & POS
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | /orders | user | `{items:[{product,qty}],payment,address,note?}`; client prices ignored. 409 `INSUFFICIENT_STOCK` |
| GET | /orders/mine | user | |
| GET | /orders/:id | owner or staff | 404 for other customers' orders |
| POST | /orders/:id/cancel | owner | |
| GET | /orders | `orders:manage` | `status,source,q` |
| PATCH | /orders/:id/status | `orders:manage` | Cancelling restocks once |
| POST | /pos/sales | `pos:sell` | `{items,payment,discount?,client?}` |

## Bookings, people
| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /bookings | user | Customers see only their own. `from,to,stylist,status` |
| POST | /bookings | user | 409 `SLOT_TAKEN`, 400 `PAST_DATE` |
| PATCH | /bookings/:id/status | staff, or owner → `cancelled` | |
| PATCH | /bookings/:id/reschedule | `bookings:manage` | |
| GET | /clients | `clients:read` | |
| GET/POST/PATCH | /staff[/:id] | read: staff; write: `staff:manage` | Cannot disable or re-role yourself |

## Inventory, finance, dashboard
| Method | Path | Auth |
|---|---|---|
| POST | /inventory/adjust | `inventory:manage` (`{product,delta,reason}`; 409 if it would go below 0) |
| GET | /inventory/movements | `inventory:manage` |
| GET | /finance/summary?from&to | `finance:read` |
| GET/POST/DELETE | /finance/expenses[/:id] | `finance:read` |
| GET | /dashboard | `dashboard:read` |
| GET | /health | public (503 when the DB is down) |

## Error codes
`VALIDATION_ERROR, UNAUTHORIZED, TOKEN_INVALID, FORBIDDEN, NOT_FOUND, ROUTE_NOT_FOUND, DUPLICATE, EMAIL_TAKEN, INVALID_CREDENTIALS, REFRESH_REUSED, INSUFFICIENT_STOCK, PRODUCT_UNAVAILABLE, SLOT_TAKEN, PAST_DATE, RATE_LIMITED, PAYLOAD_TOO_LARGE, INVALID_JSON, TIMEOUT, INTERNAL_ERROR`.
