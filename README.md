# FinTrack — Smart Expense Tracker & Personal Finance Management System

A full-stack fintech SaaS web application built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB (Mongoose)** on the backend.

## Features

- **Authentication & Security**: Registration, login, demo workspace login, forgot/reset password flow, profile management, password change, bcrypt hashing, JWT auth middleware, Zod validation, Helmet security headers, rate limiting, and strict per-user data isolation.
- **Dashboard**: Total balance, total income, total expenses, monthly savings rate, 6-month Income vs Expenses bar chart, monthly spending donut chart, recent transactions, budget progress alerts, and savings goal snapshot.
- **Income Management**: Full CRUD operations, category breakdown chips, search, category/date filters, and automatic balance recalculation.
- **Expense Management**: Full CRUD operations, categories (`Food`, `Shopping`, `Travel`, `Education`, `Bills`, `Entertainment`, `Health`, `Housing`, `Transport`, `Other`), live search, sorting, date-range filtering, and date-wise transaction history.
- **Budget Management**: Monthly overall & category budgets, customizable alert thresholds, real-time usage percentages, warning/exceeded indicators, and remaining budget tracking.
- **Analytics & Reports**: Weekly (7 days), monthly (6 months), and yearly (12 months) views with interactive Recharts visualizations, category breakdowns, and one-click **CSV** and **PDF** report exports.
- **Savings Goals**: Create goals with target amounts/dates/colors, track completion percentages, view days remaining, and log contributions with history.
- **Profile & Settings**: Edit profile details, change password, toggle light/dark mode, choose display currency (`USD`, `EUR`, `GBP`, `INR`, `CAD`, `AUD`, `JPY`), and manage notification preferences.

## Project Structure

```
Smart Expense/
├── package.json              # Root scripts (dev, build, seed, test)
├── server/
│   ├── .env.example          # Backend environment template
│   ├── src/
│   │   ├── config/db.js      # MongoDB connection (plus opt-in dev fallback)
│   │   ├── models/           # User, Transaction, Budget, SavingsGoal
│   │   ├── controllers/      # REST business logic & PDF/CSV exporters
│   │   ├── routes/           # Express API routes
│   │   ├── middleware/       # JWT auth, Zod validator, error handler
│   │   ├── validators/       # Zod request schemas
│   │   ├── utils/            # JWT/reset tokens, categories, sample seeder
│   │   ├── scripts/seed.js   # Standalone demo seed CLI
│   │   ├── app.js            # Express app definition
│   │   └── server.js         # Entry point
│   └── tests/api.test.js     # Automated end-to-end API tests
└── client/
    ├── .env.example          # Frontend environment template
    ├── vite.config.js        # Dev server proxy (/api -> localhost:5000)
    ├── tailwind.config.js    # Class-based dark mode & fintech palette
    └── src/
        ├── api/client.js     # Axios instance with JWT interceptor
        ├── context/          # Auth, Theme, Toast contexts
        ├── components/       # Reusable UI, layout, and feature modals
        ├── pages/            # All 10+ complete application pages
        └── utils/            # Currency/date formatting, categories, export
```

## Prerequisites

- **Node.js** 18+ (tested on v22)
- **npm** 9+
- **MongoDB** (local MongoDB Community Server or a free MongoDB Atlas cluster)

## Quick Start (Local Development)

### 1. Install Dependencies

From the project root:

```bash
npm install
npm run install:all
```

### 2. Configure Environment Variables

Copy the example files:

```bash
# Windows PowerShell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server/.env`:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/fintrack
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
USE_IN_MEMORY_DB_FALLBACK=false
ALLOW_DEV_RESET_PREVIEW=true
```

> **Don't have local MongoDB installed yet?** For quick local evaluation, you can set `USE_IN_MEMORY_DB_FALLBACK=true` in `server/.env`. FinTrack will automatically start an in-memory MongoDB instance with seeded sample data when `MONGODB_URI` is unreachable. Keep this `false` in production.

### 3. Seed Sample Demo Data (Optional)

```bash
npm run seed
```

Demo credentials:
- **Email:** `demo@fintrack.app`
- **Password:** `Password123`

*(You can also click **Explore Live Demo** on the Landing Page or **Continue with Demo Account** on the Login Page.)*

### 4. Run Both Frontend & Backend

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
- Health Check: `http://localhost:5000/api/health`

## Testing & Verification

Run the automated end-to-end API test suite (runs against an isolated MongoDB instance):

```bash
npm test
```

Build the production frontend bundle:

```bash
npm run build
```

## REST API Endpoints

| Group | Method | Endpoint | Description |
| --- | --- | --- | --- |
| Auth | POST | `/api/auth/register` | Register new user |
| Auth | POST | `/api/auth/login` | Sign in with email & password |
| Auth | POST | `/api/auth/demo` | Sign into seeded demo workspace |
| Auth | POST | `/api/auth/forgot-password` | Generate password reset token |
| Auth | POST | `/api/auth/reset-password` | Reset password using token |
| Auth | GET | `/api/auth/me` | Get authenticated user profile |
| Auth | PUT | `/api/auth/profile` | Update profile, currency, theme, notifications |
| Auth | PUT | `/api/auth/change-password` | Update password |
| Dashboard | GET | `/api/dashboard` | KPIs, charts, recent activity, alerts |
| Transactions | GET | `/api/transactions` | List with type, category, search, date range, sort |
| Transactions | POST | `/api/transactions` | Create income or expense |
| Transactions | PUT | `/api/transactions/:id` | Update transaction |
| Transactions | DELETE | `/api/transactions/:id` | Delete transaction |
| Budgets | GET | `/api/budgets?month=YYYY-MM` | Monthly budgets with usage & alert statuses |
| Budgets | POST | `/api/budgets` | Create monthly budget |
| Budgets | PUT | `/api/budgets/:id` | Update monthly budget |
| Budgets | DELETE | `/api/budgets/:id` | Delete monthly budget |
| Savings | GET | `/api/savings` | List goals with completion % & summary |
| Savings | POST | `/api/savings` | Create savings goal |
| Savings | PUT | `/api/savings/:id` | Update savings goal |
| Savings | POST | `/api/savings/:id/contributions` | Add contribution to goal |
| Savings | DELETE | `/api/savings/:id` | Delete savings goal |
| Analytics | GET | `/api/analytics?period=weekly\|monthly\|yearly` | Cashflow & category analytics |
| Analytics | GET | `/api/analytics/export/csv?period=...` | Export transactions as CSV |
| Analytics | GET | `/api/analytics/export/pdf?period=...` | Export financial report as PDF |

## Deployment Guide

### Database (MongoDB Atlas)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and configure network access.
3. Copy your `mongodb+srv://...` connection string into the backend `MONGODB_URI` variable.

### Backend (Render / Railway / Fly.io)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Required Env Vars:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://your-frontend-domain.com`, `USE_IN_MEMORY_DB_FALLBACK=false`, `ALLOW_DEV_RESET_PREVIEW=false`

### Frontend (Vercel / Netlify)
- **Root Directory:** `client`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Required Env Var:** `VITE_API_URL=https://your-backend-domain.com`
- Add a SPA rewrite rule so client routes resolve to `/index.html`.
