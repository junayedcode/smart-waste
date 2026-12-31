# smart-waste-client

Next.js 15 App Router + TypeScript + Tailwind CSS + ShadCN UI frontend for VerdantWaste. See the [root README](../README.md) for the full environment, API and deployment guide.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev                 # http://localhost:3000
```

Set `BACKEND_URL` and `NEXT_PUBLIC_API_URL` to the API origin (`http://localhost:5000` locally).

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Run production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | Next.js lint |

## Routes

- **Public**: `/`, `/about`, `/services`, `/categories`, `/login`, `/register`, `/auth/callback`
- **Customer**: `/dashboard`, `/dashboard/request-pickup`, `/dashboard/requests`, `/dashboard/requests/[id]`, `/dashboard/payments`, `/dashboard/payments/[id]`, `/dashboard/payments/{success,failed,cancelled}`, `/dashboard/profile`
- **Operator**: `/operator/dashboard`, `/operator/requests`, `/operator/requests/[id]`, `/operator/recycling`
- **Admin**: `/admin/dashboard`, `/admin/requests`, `/admin/requests/[id]`, `/admin/categories`, `/admin/operators`, `/admin/areas`
- **System**: `/unauthorized`, `/access-denied`, `not-found.tsx`, `error.tsx`

`src/middleware.ts` verifies the session with the backend and enforces role-based route access before rendering. `src/app/api/auth/[...all]/route.ts` proxies Better Auth requests to the backend while preserving cookies, and `src/app/api/payments/return/route.ts` normalizes SSLCommerz POST callbacks into redirects to the payment result pages.
