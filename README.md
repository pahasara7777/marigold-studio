# Marigold Studio: Salon ERP + POS + Storefront (MERN)

One application with three faces on a single API and database:

- **Storefront** (customers): shop, product pages, cart, checkout, accounts, wishlist, order history, online booking.
- **Admin / ERP** (staff): dashboard, bookings calendar, clients, services, staff and roles, products, inventory with an audit trail, online orders, finance (revenue, cost of goods, expenses, profit).
- **POS** (cashiers): ring up retail sales with stock deducted atomically.

Palette: sage `#9CAF88`, off-white `#F7F5EF`, tomato red `#E8412C` (plus a derived dark ink `#232B1F` for text).

## Stack

Frontend: React 19, Vite, Tailwind CSS 4, React Router, Axios, React Hook Form + Zod, Motion for React, Lucide.
Backend: Node 22, Express 5-style ES modules, Mongoose, JWT (access + rotating refresh), bcryptjs, Helmet, rate limiting, Zod validation.
Database: MongoDB (Atlas or local). Tests: Vitest, Supertest, React Testing Library.

## Structure

```
backend/   src/{config,controllers,services,models,routes,middleware,validators,utils,constants,scripts,tests}
frontend/  src/{api,animations,components,contexts,hooks,pages,routes,services,validations,utils,styles,tests}
docs/      overview, schema, API, security, deployment, testing
```

Request flow: `routes → middleware (auth, RBAC, validation) → controllers → services → models → MongoDB`.

## Run it

```bash
# 1. Backend
cd backend && cp .env.example .env     # set MONGODB_URI and two long random JWT secrets
npm install
npm run seed                           # dev only; refuses to run in production, never overwrites data
npm run dev                            # http://localhost:5000/api/v1/health

# 2. Frontend (new terminal)
cd frontend && npm install
npm run dev                            # http://localhost:5173 (proxies /api to :5000)
```

The seed prints one-time passwords for `admin@`, `manager@`, `sana@` (stylist), `cashier@` and `customer@marigold.test`. Set `SEED_ADMIN_PASSWORD` etc. to choose your own.

## Tests

```bash
cd backend  && npm test                                   # 24 tests, no database needed
cd backend  && MONGODB_TEST_URI=mongodb://127.0.0.1:27017/marigold_test npm test   # adds 21 database integration tests
cd frontend && npm test
```

The integration suite drops the database named in `MONGODB_TEST_URI` and refuses to run unless the name ends in `_test`.

## Status and honest limits

See `docs/TESTING.md` for exactly what was executed. Payments are recorded, not processed: connect a provider (Stripe, PayHere) before taking real money. Password-reset emails are logged in development; plug a mailer into `auth.controller.js`.
