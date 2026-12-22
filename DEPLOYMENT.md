# FinTrack Production Deployment Guide

This guide walks you through connecting **MongoDB Atlas**, verifying environment variables safely, seeding the demo account, and deploying the **FinTrack** backend (**Render**) and frontend (**Vercel** or **Netlify**).

> **Security rule:** Never commit `.env` files or paste your MongoDB password or `JWT_SECRET` into source code or public chats.

---

## Step 1: Configure MongoDB Atlas

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0 Shared** cluster (choose the region closest to your users, e.g., **Mumbai `ap-south-1`** for India).
2. **Create a Database User** (*Database Access → Add New Database User*):
   - Choose **Password** authentication.
   - Use a strong password without special URL characters (or URL-encode them).
   - Role: **Read and write to any database**.
3. **Allow Network Access** (*Network Access → Add IP Address*):
   - For local testing, click **Add Current IP Address**.
   - For cloud hosting (Render/Railway), allow `0.0.0.0/0` (*Allow Access From Anywhere*) or your host's outbound IP ranges.
4. **Copy the Connection String** (*Database → Connect → Drivers → Node.js*):
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/fintrack?retryWrites=true&w=majority
   ```
   *(Make sure `/fintrack` is included right before `?retryWrites=true` so data goes into the `fintrack` database.)*

---

## Step 2: Update `server/.env` & Verify Connection

Edit `server/.env` locally (this file is gitignored):

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/fintrack?retryWrites=true&w=majority
USE_IN_MEMORY_DB_FALLBACK=false
JWT_SECRET=<keep-your-generated-64-char-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ALLOW_DEV_RESET_PREVIEW=false
```

Run the built-in readiness check (never prints secrets):

```bash
npm run check:prod
```

Confirm you see:
- `[OK  ] MONGODB_URI` — MongoDB Atlas SRV URI configured
- `[OK  ] USE_IN_MEMORY_DB_FALLBACK` — `false`
- `[OK  ] JWT_SECRET` — Configured securely
- `[OK  ] DB_CONNECT` — Connected & ping succeeded

---

## Step 3: Seed the Demo Account (INR)

Once `npm run check:prod` connects successfully, populate the MongoDB Atlas database with the realistic **INR** demo account (`demo@fintrack.app` / `Password123`):

```bash
npm run seed
```

Re-run `npm run check:prod` to confirm:
- `[OK  ] DEMO_ACCOUNT` — `Present (currency: INR)`

*(Note: `seed.js` is idempotent — running it again will not duplicate transactions.)*

---

## Step 4: Push Code to GitHub

Before deploying, confirm no `.env` files are staged:

```bash
git status
```

Only `.env.example` files should ever appear — never `server/.env` or `client/.env`.

---

## Step 5: Deploy Backend to Render

The repository includes [render.yaml](render.yaml) pre-configured with:
- `rootDir: server`
- `buildCommand: npm install --omit=dev` *(skips downloading `mongodb-memory-server` in production)*
- `startCommand: npm start`
- `healthCheckPath: /api/health` *(checks both API and MongoDB connection)*

1. Push your repo to GitHub.
2. In [Render Dashboard](https://dashboard.render.com/), click **New → Blueprint** (or **New → Web Service**).
3. Select your repository and apply `render.yaml` (or enter the settings manually above).
4. Set the **Environment Variables** in Render:
   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` |
   | `PORT` | `5000` (or leave Render default) |
   | `MONGODB_URI` | Your MongoDB Atlas `mongodb+srv://...` string |
   | `JWT_SECRET` | Strong random 32+ char string (Render auto-generates if using Blueprint) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_URL` | Your deployed frontend URL (update in Step 7, no trailing slash) |
   | `USE_IN_MEMORY_DB_FALLBACK` | `false` |
   | `ALLOW_DEV_RESET_PREVIEW` | `false` |
5. Wait for deployment and verify `https://<your-render-url>/api/health` returns:
   ```json
   { "status": "ok", "service": "FinTrack API", "database": "connected" }
   ```

---

## Step 6: Deploy Frontend to Vercel (or Netlify)

### Option A: Vercel (recommended)
[client/vercel.json](client/vercel.json) is already configured with SPA rewrites and security headers.

1. Go to [Vercel](https://vercel.com/) → **Add New Project** → import your repo.
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-render-backend-url>` *(no trailing `/api` or slash)*
4. Click **Deploy**.

### Option B: Netlify
[client/netlify.toml](client/netlify.toml) is already configured with SPA redirects and security headers.

1. Go to [Netlify](https://www.netlify.com/) → **Add new site → Import an existing project**.
2. Set **Base directory** to `client` (build command `npm run build` and publish dir `dist` are read from `netlify.toml`).
3. Add Environment Variable: `VITE_API_URL` = `https://<your-render-backend-url>`.
4. Click **Deploy site**.

---

## Step 7: Connect CORS & Run Final Smoke Check

1. Copy your deployed frontend URL (e.g., `https://fintrack.vercel.app`).
2. In Render → Backend Service → **Environment**, set `CLIENT_URL` to that exact HTTPS URL (you can comma-separate multiple origins if needed).
3. Save (Render will redeploy automatically).
4. Open your deployed site and verify:
   - Landing page loads with `₹ INR` preview metrics.
   - **Explore Live Demo** signs into `demo@fintrack.app` and shows seeded INR data.
   - Registering a new account persists across page refreshes (confirms Atlas write).
   - Adding/editing/deleting an expense updates Dashboard & Budgets.
   - Exporting **CSV** and **PDF** reports from Analytics downloads cleanly.
   - Light/dark mode toggle persists.
   - Check `/api/health` returns `200` with `"database": "connected"`.

---

## Production Security Checklist

- [x] `USE_IN_MEMORY_DB_FALLBACK=false` (enforced automatically when `NODE_ENV=production`)
- [x] `ALLOW_DEV_RESET_PREVIEW=false` (ignored automatically when `NODE_ENV=production`)
- [x] `MONGODB_URI` rejects localhost URIs in production
- [x] `JWT_SECRET` enforces 32+ characters in production (fails fast on startup)
- [x] `app.set('trust proxy', 1)` enabled in production for accurate rate limiting
- [x] Strict CORS allowlist using `CLIENT_URL` (trailing-slash normalized, returns `403`)
- [x] `/api/health` verifies live MongoDB connectivity (`200` connected / `503` degraded)
- [x] Passwords hashed with `bcryptjs`; sensitive fields excluded from API responses
- [x] Security headers (`helmet` on API, `X-Frame-Options` / `X-Content-Type-Options` / `Referrer-Policy` on frontend)
- [x] `.env` files gitignored and absent from version control
