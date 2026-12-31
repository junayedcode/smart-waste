# VerdantWaste — Smart Waste Collection & Recycling Platform

A full-stack, role-based platform for scheduling waste pickups, weighing collections, verifying SSLCommerz payments, and recording recycling outcomes. The repository contains **two independent applications** (no parent project):

| App | Stack | Default URL |
| --- | --- | --- |
| `smart-waste-client` | Next.js 15 App Router, TypeScript, Tailwind CSS, ShadCN UI, Framer Motion, React Hook Form, Zod, Recharts | `http://localhost:3000` |
| `smart-waste-server` | Node.js, Express, TypeScript, MongoDB/Mongoose, Better Auth, Zod | `http://localhost:5000` |

## Features

- **Three roles with strict RBAC** — Customer, Operator, Admin. Public sign-up creates only `customer` accounts; only an admin can create operators; users can never change their own role. Role-specific dashboards redirect automatically.
- **Exact 9-step request workflow** — `REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED`, plus `REJECTED` and `CANCELLED` (only before collection). Payment status (`UNPAID`, `PENDING`, `PAID`, `FAILED`) is tracked separately.
- **Server-side pricing & validation** — category `pricePerKg` is snapshotted on each request item; estimated fee and final fee are always computed in the backend. Recycling requires `recyclableKg + nonRecyclableKg === actualKg` per category and all categories processed; completion requires a verified `PAID` payment.
- **Real SSLCommerz integration** — backend-created checkout session, success/fail/cancel/IPN callbacks, server-side `val_id` validation, duplicate prevention, and retry. No simulated payments.
- **Better Auth + Google OAuth** — email/password and optional Google sign-in, MongoDB adapter, same-origin Next.js auth proxy, JWT/session verification on every protected API.
- **Cloudinary uploads** — category, profile, waste-photo and collection-proof folders.
- **Gemini AI assistant** — backend endpoint grounded in live active categories/areas and the platform workflow; explicitly forbidden from inventing user records, payments or statistics.
- **Production UI** — responsive public site and dashboards, Recharts analytics, notifications, confirmation dialogs, search/filter/sort/pagination, and custom 404/500/unauthorized/access-denied screens.

## Folder Structure

```
smart-waste/
├── smart-waste-client/
│   ├── public/images/               # Hand-crafted local SVG illustrations
│   └── src/
│       ├── app/
│       │   ├── (public)/            # Home, About, Services, Categories, Login, Register, /auth/callback
│       │   ├── dashboard/           # Customer overview, request-pickup, requests/[id], payments/*, profile
│       │   ├── operator/            # Overview, assigned requests/[id], recycling log
│       │   ├── admin/               # Overview, requests/[id], categories, operators, areas
│       │   ├── api/auth/[...all]/   # Better Auth same-origin proxy
│       │   ├── api/payments/return/ # SSLCommerz POST return normalizer
│       │   ├── not-found.tsx, error.tsx, loading.tsx, unauthorized/, access-denied/
│       ├── components/
│       │   ├── ui/                  # ShadCN UI primitives
│       │   ├── shared/              # Badges, charts, dialogs, states, pagination, uploader, AI widget
│       │   ├── layout/              # Public shell, dashboard shell, navbar, footer, notification bell
│       │   ├── public/              # Hero, category explorer, pricing, awareness, auth shell
│       │   └── dashboard/           # Forms, tables, detail views and role-specific action panels
│       ├── lib/                     # api.ts, server-api.ts, types.ts, format.ts, auth-client.ts, utils.ts
│       └── middleware.ts            # Server-side auth & role gate for protected routes
└── smart-waste-server/
    ├── scripts/seed.ts              # Idempotent category/area/admin seed
    ├── tests/                       # Domain & validation unit tests (node:test via tsx)
    └── src/
        ├── config/                  # env, db, auth, cloudinary, sslcommerz, gemini
        ├── models/                  # User, Category, ServiceArea, PickupRequest, Payment, Notification
        ├── middlewares/             # auth, validate, upload, error
        ├── validations/             # Zod schemas
        ├── services/                # Business logic (request, payment, operator, stats, ai, upload, ...)
        ├── controllers/             # HTTP handlers
        ├── routes/                  # Express routers
        ├── utils/                   # domain (fees/transitions), apiResponse, apiError, asyncHandler
        ├── types/                   # AuthUser and shared types
        ├── app.ts, server.ts
```

## Quick Start

### 1. Prerequisites
- Node.js 20+
- MongoDB 6+ (`mongod` running on `127.0.0.1:27017`, or a MongoDB Atlas connection string)
- External credentials (see [External Configuration](#external-configuration)) — optional for browsing, required for uploads, Google login, payments and AI chat.

### 2. Configure environment
```bash
cp smart-waste-server/.env.example smart-waste-server/.env
cp smart-waste-client/.env.example smart-waste-client/.env.local
```
Set at minimum `BETTER_AUTH_SECRET` and `JWT_SECRET` in `smart-waste-server/.env` (generate each with `openssl rand -base64 32`).

### 3. Install & seed
```bash
cd smart-waste-server && npm install && npm run seed
cd ../smart-waste-client && npm install
```
To create the first admin automatically during seeding, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and optional `SEED_ADMIN_NAME` in `smart-waste-server/.env` before running `npm run seed`. Afterwards, admins can be used to provision operators at `/admin/operators`.

### 4. Run both apps (two terminals)
```bash
cd smart-waste-server && npm run dev
cd smart-waste-client && npm run dev
```
Open `http://localhost:3000`.

### 5. Verify builds & tests
```bash
cd smart-waste-server && npm run typecheck && npm run build && npm test
cd smart-waste-client && npm run typecheck && npm run build
```

## Environment Variables

### `smart-waste-server/.env` (see `.env.example`)
| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No (5000) | API port |
| `NODE_ENV` | No | `development` / `production` (sets secure cookies) |
| `CLIENT_URL` | Yes | Frontend origin used in payment callback URLs and CORS |
| `API_URL` | Yes | Backend public origin used for IPN URL |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB` | No | Database name (defaults to URI path) |
| `BETTER_AUTH_SECRET` | Yes | Better Auth signing secret |
| `BETTER_AUTH_URL` | Yes | Browser-facing origin (`http://localhost:3000`) |
| `JWT_SECRET` | Yes | Bearer JWT signing secret |
| `JWT_EXPIRES_IN` | No (`1d`) | Bearer token lifetime |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | For Google login | OAuth credentials |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For uploads | Cloudinary credentials |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD` | For payments | SSLCommerz store credentials |
| `SSLCOMMERZ_MODE` | No (`sandbox`) | `sandbox` or `production` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | For AI chat | Google AI Studio key and model (default `gemini-2.5-flash`) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | For first admin | Used only by `npm run seed` |

### `smart-waste-client/.env.local` (see `.env.example`)
| Variable | Purpose |
| --- | --- |
| `BACKEND_URL` | Server-side API base for middleware, auth proxy and server components |
| `NEXT_PUBLIC_API_URL` | Browser-side API base |
| `NEXT_PUBLIC_SITE_URL` | Public site origin |

## External Configuration

- **MongoDB** — required for all data, auth sessions and aggregations. Seed creates 6 categories (local `/images/category-*.svg` illustrations) and 7 active service areas.
- **Cloudinary** — create an account, copy the three credentials, and upload images through `POST /api/upload?type=categories|profiles|waste|proof`. Without credentials the endpoint returns `503` with a clear message.
- **Google OAuth** — create a Web OAuth client in Google Cloud Console with authorized redirect URI `${BETTER_AUTH_URL}/api/auth/callback/google`. The login/register page shows the Google button automatically when both credentials are configured.
- **SSLCommerz** — register for a sandbox store at [developer.sslcommerz.com](https://developer.sslcommerz.com), set the store ID/password, and configure these callback URLs in the merchant panel:
  - Success: `${CLIENT_URL}/api/payments/return?type=success`
  - Fail: `${CLIENT_URL}/api/payments/return?type=failed`
  - Cancel: `${CLIENT_URL}/api/payments/return?type=cancelled`
  - IPN: `${API_URL}/api/payments/ipn`
  
  Only `POST /api/payments/verify` (which calls SSLCommerz order validation with `val_id`) or a validated IPN can mark a payment `PAID`. Sandbox URLs are used unless `SSLCOMMERZ_MODE=production`.
- **Gemini** — create an API key in [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY`.

## API Summary

All routes are prefixed with `/api`. Protected routes accept Better Auth session cookies or `Authorization: Bearer <token>` (`GET /api/me/token` issues a JWT for the current session).

| Group | Endpoints |
| --- | --- |
| Health / Config | `GET /health`, `GET /config/auth` |
| Auth (Better Auth) | `/api/auth/*` (sign-up, sign-in, social, session, sign-out) |
| Identity | `GET /me`, `GET /me/token`, `PATCH /me/profile` |
| Public | `GET /public/categories`, `GET /public/areas`, `GET /public/services`, `GET /public/impact`, `POST /public/ai/chat` |
| Categories (admin) | `GET/POST /categories`, `GET/PUT/DELETE /categories/:id` |
| Areas (admin) | `GET/POST /areas`, `GET/PUT/DELETE /areas/:id` |
| Operators (admin) | `GET/POST /operators`, `GET /operators/active`, `GET/PUT /operators/:id` |
| Requests | `GET/POST /requests`, `GET /requests/:id`, `POST /requests/:id/cancel` |
| Request workflow | `POST /requests/:id/approve`, `/reject`, `/reassign` (admin); `/schedule`, `/collect`, `/request-payment`, `/complete`, `PUT /requests/:id/recycling` (operator) |
| Payments | `GET /payments`, `GET /payments/:id`, `POST /payments/initiate`, `POST /payments/verify`, `POST /payments/failed`, `POST /payments/ipn` |
| Stats / Notifications / Upload | `GET /stats`, `GET /stats/admin`, `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `POST /upload?type=...` |

List endpoints support `page`, `limit`, `search`, `sort`, `status`, `paymentStatus`, `active`, `categoryId`, `areaId`, `operatorId`, `customerId`, `from`, `to` where relevant, and return `{ success, data, meta }`.

## Deployment

1. **Database**: provision MongoDB Atlas (or a managed MongoDB instance) and set `MONGODB_URI`. Run `npm run seed` against it once.
2. **API**: deploy `smart-waste-server` (Render, Railway, Fly.io, etc.) with all server env vars. Set `CLIENT_URL` and `API_URL` to the deployed origins and `NODE_ENV=production`. Expose port `PORT` (default 5000).
3. **Client**: deploy `smart-waste-client` to Vercel or any Node host. Set `BACKEND_URL`, `NEXT_PUBLIC_API_URL` to the deployed API URL, and `NEXT_PUBLIC_SITE_URL` to the deployed client URL.
4. **Auth**: update `BETTER_AUTH_URL` on the server to the deployed client origin. Add the deployed client origin to CORS (`CLIENT_URL`) and to the Google OAuth authorized origins/redirect URIs.
5. **Payments**: update SSLCommerz callback URLs to the deployed domains and switch `SSLCOMMERZ_MODE=production` only with live store credentials.
6. **HTTPS**: required in production so Better Auth session cookies (`secure: true`) and SSLCommerz callbacks work correctly.

### Vercel backend project

Deploy `smart-waste-server` as a separate Vercel project from this repository. Set the Vercel project's **Root Directory** to `smart-waste-server` and its Framework Preset to Express. The server's `src/app.ts` exports the Express app for Vercel; MongoDB is connected lazily and reused by warm function instances. Keep `npm run dev` for local server development.

Set these server project variables in Vercel (Production and Preview as appropriate):

- `NODE_ENV=production`
- `MONGODB_URI`, optional `MONGODB_DB`
- `BETTER_AUTH_SECRET`, `JWT_SECRET` (different random secrets, at least 32 characters), optional `JWT_EXPIRES_IN`
- `CLIENT_URL` and `BETTER_AUTH_URL` to the same deployed frontend origin
- `API_URL` to the deployed backend origin
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google OAuth
- Optional `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Optional `GEMINI_API_KEY`, `GEMINI_MODEL`
- Optional `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWD`, `SSLCOMMERZ_MODE`

Set these frontend project variables in Vercel:

- `BACKEND_URL` and `NEXT_PUBLIC_API_URL` to the deployed backend origin
- `NEXT_PUBLIC_SITE_URL` to the deployed frontend origin

Browser API requests use the frontend's same-origin `/api/backend/*` proxy so the host-only Better Auth session cookie is forwarded safely when the frontend and backend are separate Vercel projects. Server-rendered requests use `BACKEND_URL` directly.

In Google Cloud Console, set the authorized JavaScript origin to the deployed frontend origin and the authorized redirect URI to `${BETTER_AUTH_URL}/api/auth/callback/google`. Do not put OAuth secrets in frontend variables. MongoDB Atlas must allow connections from Vercel (or use an appropriate network access policy).

## Results

- `smart-waste-server`: `npm run typecheck` ✓, `npm run build` ✓, `npm test` ✓ (16 unit tests)
- `smart-waste-client`: `npm run typecheck` ✓, `npm run build` ✓ (all public and role-based dashboard routes compiled)
- Live end-to-end workflow verification requires a running MongoDB instance and external credentials; none were available in the build environment, so integration plumbing is documented above and ready to run once configured.
