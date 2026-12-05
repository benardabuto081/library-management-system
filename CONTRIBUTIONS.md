# Individual Contributions — Library Hub

## Bernard Abuto (`@benardabuto081`) — Team Lead, Backend Architecture & DevOps
- Designed the system architecture, Prisma database schema (`User`, `Book`, `Genre`, `BorrowRequest`, `ReadingListItem`, `StudySpace`, `SpaceBooking`, `Review`), migrations, and deterministic seed script (`api/prisma/`).
- Implemented JWT authentication, role-based access guards (`PATRON` / `LIBRARIAN`), core Books & Genres CRUD, Borrow Request lifecycle & overdue fine calculation, and initial Study Space booking endpoints.
- Managed GitHub repository governance, reviewed and merged 15 pull requests across the team, configured GitHub Actions CI (`.github/workflows/ci.yml`), authored `DEPLOYMENT.md` and `README.md`, and deployed the NestJS API on Render and React frontend on Vercel.

## Faith (`@Msfay254`) — Backend Features, Hardening & Unit Test Suite
- Implemented the Reviews & Ratings module (`api/src/reviews/`) with one-review-per-book enforcement, average rating aggregation, and librarian review moderation.
- Built persistent Reading List endpoints (`api/src/reading-list/`), patron history endpoints (`/borrow-requests/me`, /bookings/me`), booking cancellation, and study-space management endpoints.
- Hardened borrow status transitions with atomic `$transaction` stock checks, implemented strict calendar/time booking validation inside `Serializable` transactions, and authored 16 unit test suites (238 passing tests).

## Koketso (`@tweety-KM`) — Frontend Architecture, UI/UX & Documentation
- Architected and built the complete React 19 + Vite frontend (`client/src/`) with custom CSS design tokens, centralized API client (`services/api.js`), and role-aware navigation.
- Implemented the public catalog, book detail and review UI, guest-to-account reading list synchronization, patron dashboard, study-space booking clash flow, and librarian admin dashboard and book management views.
- Built mobile-responsive layouts, captured 21 desktop and mobile screenshots (`docs/screenshots/`), and authored the team demo script and frontend documentation.
