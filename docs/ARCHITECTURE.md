# System Architecture — Library Management System

- **Frontend (`client/`):** React 19, Vite, React Router 7. Communicates with `api/` over REST (`VITE_API_URL`) with `Authorization: Bearer <token>`.
- **Backend (`api/`):** NestJS 12 modular API with global `ValidationPipe` and `ThrottlerGuard`, with controller-level `JwtAuthGuard` and `RolesGuard` (`PATRON` vs `LIBRARIAN`).
- **Database (`api/prisma/`):** Prisma 7 + Neon PostgreSQL (`User`, `Genre`, `Book`, `Review`, `BorrowRequest`, `Space`, `Booking`).

## Strict File Ownership Boundaries
- **Bernard (CTO / Team Lead):** `api/src/app.module.ts`, `api/src/main.ts`, `api/src/auth/`, `api/prisma/`, `docs/`, `README.md`, `.gitignore`, PR reviews.
- **Koketso (Frontend):** `client/src/**` (UI design system, pages, components, services, routing).
- **Faith (Backend):** `api/src/reviews/`, `api/src/reading-list/`, `api/src/borrow-requests/`, `api/src/bookings/`, `api/src/admin/`, module tests.

## Database Coordination
Faith proposes Prisma schema changes (e.g., `ReadingListItem`, unique `(userId, bookId)` on `Review`) for Bernard's approval before running `npx prisma migrate dev`.
