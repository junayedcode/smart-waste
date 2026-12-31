# smart-waste-server

Express + TypeScript + MongoDB REST API for the VerdantWaste platform. See the [root README](../README.md) for the full environment, API and deployment guide.

## Setup

```bash
npm install
cp .env.example .env        # set BETTER_AUTH_SECRET, JWT_SECRET and credentials
npm run seed                # idempotent categories, service areas, optional admin
npm run dev                 # http://localhost:5000
```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | `tsx watch src/server.ts` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled `dist/server.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run seed` | Seed categories, service areas and optional first admin |
| `npm test` | `tsx --test tests/*.test.ts` |

## Architecture

```
src/
├── config/        env, MongoDB connection, Better Auth, Cloudinary, SSLCommerz, Gemini
├── models/        Mongoose schemas (User mirrors Better Auth `user` collection)
├── middlewares/   JWT/session auth, role guard, Zod validation, Multer upload, error handler
├── validations/   Zod request/response schemas
├── services/      Business rules: workflow transitions, server-side fee calculation, gateway checks
├── controllers/   Thin HTTP adapters
├── routes/        Express routers
├── utils/         domain (fees/transitions), apiResponse, apiError, asyncHandler
└── types/         shared auth types
```

Key guarantees:
- Public sign-up/set role is impossible (`input: false` on Better Auth `role` and `isActive`).
- Fees use the `pricePerKg` snapshotted on the request item at creation time.
- Recycling requires `recyclableKg + nonRecyclableKg === actualKg` per category; completion requires a verified SSLCommerz `PAID` payment.
- Only server-side gateway validation (`val_id`) or a validated IPN marks a payment `PAID`.
