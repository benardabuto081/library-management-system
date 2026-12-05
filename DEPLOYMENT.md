# Deployment Guide — Library Hub

- **Backend API (`api/`)**: NestJS + Prisma deployed on **Render** (Root: `api`, Build: `npm ci && npx prisma generate && npm run build`, Start: `npm run start:prod`)
- **Frontend SPA (`client/`)**: React 19 + Vite deployed on **Vercel** (Root: `client`, Build: `npm run build`, Output: `dist`, SPA rewrite in `client/vercel.json`)
- **Database**: Neon PostgreSQL (`npx prisma migrate deploy && npx prisma db seed`)

## Environment Variables
- **Render (`api`)**: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (Vercel URL), `PORT`
- **Vercel (`client`)**: `VITE_API_URL` (Render URL)

## Seeded Demo Accounts
- **Librarian:** `librarian@library.org` / `Librarian123!`
- **Patron:** `patron@library.org` / `Patron123!`
