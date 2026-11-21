# Deployment

## MongoDB Atlas
1. Create a cluster (M10+ for production, which includes continuous cloud backups), a database user with `readWrite` on `marigold`, and an IP allow-list for your API host.
2. Connection string → `MONGODB_URI`.
3. Enable **Cloud Backup** with point-in-time restore. Self-managed alternative: nightly `mongodump --uri "$MONGODB_URI" --gzip --archive=marigold-$(date +%F).gz` to off-site storage, retained 14+ days.
4. **Test restores quarterly**: `mongorestore --uri "<scratch cluster>" --gzip --archive=file.gz --nsInclude 'marigold.*'`, then run the API against it and check `/health` and the dashboard.

## Backend (Render, Railway, Fly, VPS)
Environment: `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (each `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`), `CLIENT_URL` (exact origin of the frontend, https), optional `FREE_SHIPPING_FROM`, `SHIPPING_FEE`.
Start: `npm ci --omit=dev && npm start`. Health check: `GET /api/v1/health` (503 if the DB is down).
The process exits on unhandled errors and on SIGTERM after draining; run it under a supervisor that restarts it (Render/Railway/Fly do; on a VPS use `pm2 start src/server.js -i max` or systemd `Restart=always`).
Behind a proxy/CDN, `trust proxy` is enabled in production so rate limits see real client IPs.

## Frontend (Netlify, Vercel, Cloudflare Pages, nginx)
`cd frontend && npm ci && npm run build` → serve `dist/`. Add an SPA fallback to `index.html`.
The app calls `/api/v1` on the **same origin**, so either reverse-proxy `/api` to the backend (recommended: cookies stay first-party and `SameSite=Strict` works) or host both under one domain. nginx sketch:

```
location /api/ { proxy_pass http://127.0.0.1:5000; proxy_set_header X-Forwarded-For $remote_addr; }
location / { try_files $uri /index.html; }
```

## First production run
Do **not** run the seed. Create the first admin by running the seed once against a private staging DB, or insert one admin with a bcrypt hash via a one-off script, then add staff from `/admin/staff`.

## Rollout checklist
HTTPS everywhere · secrets set · `CLIENT_URL` exact · backups enabled and a restore tested · `npm audit` clean · payments provider integrated · email sender integrated · monitoring on `/health`.
