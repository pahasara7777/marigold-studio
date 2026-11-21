# Testing: what was actually run

| Suite | Command | Result in the build session |
|---|---|---|
| Backend, no DB (routing, envelope, validation, auth gates, JWT forgery, `alg:none`, CSRF origin, NoSQL operator stripping, pagination) | `cd backend && npm test` | **24 passed** |
| Frontend (cart reducer, Zod schemas, error parsing, route guards, StateView states, login form validation) | `cd frontend && npm test` | **15 passed** |
| Frontend production build | `cd frontend && npm run build` | **succeeded**, route-split chunks |
| Backend DB integration (21 tests) | `MONGODB_TEST_URI=mongodb://127.0.0.1:27017/marigold_test npm test` | **written, NOT executed**: the build sandbox had no MongoDB and could not download one |

The integration suite covers: duplicate registration, bad credentials, refresh rotation and re-use detection, HttpOnly cookie, RBAC (customer/cashier denied), cost hidden from public, product CRUD and archive, server-side pricing, shipping threshold, oversell refusal, **6 concurrent buyers for 3 units (exactly 3 succeed)**, double-cancel restocking once, order ownership, POS sale, stock never negative, double-booking prevention, past dates, dashboard and finance.

**Run it before trusting the checkout, booking and refresh-token logic.** Anything it exposes is a bug in code that has only been type-checked by reading, not exercised against a real database.

Not covered by any automated test: the browser UI end-to-end (no Playwright/Cypress), animations, visual responsiveness, and the Atlas deployment. These were not manually verified either.
