# API Contract — Library Management System

**Base URL:** `http://localhost:3000` (configured via `VITE_API_URL` in `client/.env`).
**Auth Header:** `Authorization: Bearer <access_token>` for all protected routes.
**Standard Error Shape (NestJS):** `{ "statusCode": 400|401|403|404|409, "message": "...", "error": "..." }`

## 1. Authentication & Profile (Owner: Bernard)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `POST` | `/auth/register` | Public | Body: `{ name, email, password }` -> `201` `{ access_token, user }` |
| **Existing** | `POST` | `/auth/login` | Public (5/min) | Body: `{ email, password }` -> `201` `{ access_token, user }` |
| **Existing** | `GET` | `/users/profile` | JWT (Any) | Header: Bearer -> `200` `{ id, email, role }` |

## 2. Catalog: Books & Genres (Owner: Bernard / Admin: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `GET` | `/books` | Public | Query: `genreId?, search?, page?, limit?` -> `200` paginated books |
| **Existing** | `GET` | `/books/:id` | Public | Param: `id` (UUID) -> `200` book detail (`404` if missing) |
| **Existing** | `POST` | `/books` | `LIBRARIAN` | Body: `{ title, author, isbn, publishedYear, totalCopies, genreId }` -> `201` |
| **Existing** | `PATCH` | `/books/:id` | `LIBRARIAN` | Body: partial book DTO -> `200` |
| **Existing** | `DELETE` | `/books/:id` | `LIBRARIAN` | Param: `id` -> `200` |
| **Existing** | `GET` | `/genres` | Public | `200` `Genre[]` |
| **Implemented** | `POST/PATCH/DELETE` | `/genres` | `LIBRARIAN` | Now guarded with `JwtAuthGuard, RolesGuard` (`401` no token, `403` PATRON). `GET /genres` and `GET /genres/:id` stay public. `DELETE /genres/:id` returns `409` if the genre still has books. |

## 3. Borrow Requests (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `POST` | `/borrow-requests` | `PATRON` | Body: `{ bookId, dueDate? }` -> `201` (`400` if `availableCopies < 1`, `409` if the patron already has a `PENDING` or `APPROVED` request for the same book) |
| **Existing** | `GET` | `/borrow-requests` | `LIBRARIAN` | `200` all requests with `user` & `book` |
| **Implemented** | `GET` | `/borrow-requests/me` | `PATRON` | Query: `page?` (default 1), `limit?` (default 10, max 50), `status?` (`PENDING`, `APPROVED`, `RETURNED`, `REJECTED`) -> `200` `{ data: [{ id, userId, bookId, status, dueDate, returnDate, fineAmount, createdAt, updatedAt, book }], meta: { total, page, limit, totalPages }, totalFines }` (`400` bad query, `401`, `403` LIBRARIAN). `totalFines` sums all the patron's requests and ignores the `status` filter. |
| **Implemented** | `PATCH` | `/borrow-requests/:id` | `LIBRARIAN` | Param: `id` (UUID). Body: `{ status: APPROVED|RETURNED|REJECTED, ratePerDay? }` -> `200` the request with `user` and `book`. Allowed transitions only: `PENDING->APPROVED` (stock -1), `PENDING->REJECTED`, `APPROVED->RETURNED` (stock +1, `returnDate` set once, fine calculated). Anything else returns `409`, as does approving when no copies are left or when another librarian changed the request first. (`400` bad id or body, `401`, `403` PATRON, `404` missing) |

## 4. Study Spaces & Bookings (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `GET` | `/bookings/spaces` | Authenticated | `200` `Space[]` |
| **Implemented** | `POST` | `/bookings/spaces` | `LIBRARIAN` | Body: `{ name: string (1-100 chars, trimmed), capacity?: integer 1..500 }` -> `201` space (`400` invalid, `401`, `403` PATRON, `409` name already exists) |
| **Implemented** | `PATCH` | `/bookings/spaces/:id` | `LIBRARIAN` | Body: `{ name?, capacity? }` (at least one) -> `200` space (`400` invalid, empty body or bad id, `401`, `403`, `404` missing, `409` name already exists) |
| **Implemented** | `DELETE` | `/bookings/spaces/:id` | `LIBRARIAN` | Param: `id` (UUID) -> `200` `{ id, deleted: true }` (`400` bad id, `401`, `403`, `404` missing, `409` the space still has `CONFIRMED` bookings; cancel them first) |
| **Implemented** | `POST` | `/bookings` | `PATRON` | Body: `{ spaceId (UUID), date ("YYYY-MM-DD", a real date), startTime, endTime (24-hour zero-padded "HH:MM", e.g. "09:00") }` -> `201` booking with `space` and `user`. Library time is Africa/Nairobi (UTC+3). `400` bad format, `endTime` not after `startTime`, a past date, or a start time that has already passed today; `401`; `403` LIBRARIAN; `404` space missing; `409` the slot overlaps a `CONFIRMED` booking (also returned when two simultaneous requests collide). |
| **Existing** | `GET` | `/bookings` | `LIBRARIAN` | `200` all bookings with `space` & `user` |
| **Implemented** | `GET` | `/bookings/me` | `PATRON` | Query: `page?` (default 1), `limit?` (default 10, max 50), `status?` (`CONFIRMED`, `CANCELLED`) -> `200` `{ data: [{ id, userId, spaceId, date, startTime, endTime, status, createdAt, updatedAt, space }], meta: { total, page, limit, totalPages } }`, ordered by date then startTime (`400` bad query, `401`, `403` LIBRARIAN) |
| **Implemented** | `PATCH` | `/bookings/:id/cancel` | `PATRON` (owner) or `LIBRARIAN` | Param: `id` (UUID) -> `200` the booking with `space`, `status: CANCELLED` (`400` bad id, `401`, `403` not the owner, `404` missing, `409` already cancelled). A cancelled slot becomes bookable again. |

## 5. Advanced Feature: Reviews & Ratings (Owner: Faith — Existing `Review` Model)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Implemented** | `GET` | `/books/:bookId/reviews` | Public | Query: `page?` (default 1), `limit?` (default 10, max 50) -> `200` `{ averageRating, reviewCount, reviews: [{ id, rating, comment, bookId, userId, createdAt, updatedAt, user: { id, name } }], meta: { total, page, limit, totalPages } }` (`400` bad id or query, `404` book missing) |
| **Implemented** | `POST` | `/books/:bookId/reviews` | `PATRON` | Body: `{ rating: integer 1..5, comment?: string up to 2000 chars }` -> `201` review (`400` invalid, `401` no or stale token, `403` LIBRARIAN, `404` book missing, `409` already reviewed) |
| **Implemented** | `GET` | `/reviews/:id` | Public | Param: `id` (UUID) -> `200` review with `user: { id, name }` (`400` bad id, `404` missing) |
| **Implemented** | `PATCH` | `/reviews/:id` | `PATRON` (author only) | Body: `{ rating?, comment? }` -> `200` review (`400` invalid or empty body, `401`, `403` not the author, `404` missing) |
| **Implemented** | `DELETE` | `/reviews/:id` | Author (`PATRON`) or `LIBRARIAN` | `200` `{ id, deleted: true }` (`400` bad id, `401`, `403` another patron's review, `404` missing) |

**Notes for Section 5 (frontend):**
- These routes go live only after `ReviewsModule` is registered in `app.module.ts`.
- The user id is never sent in a request body. It comes from the JWT (`req.user.id`).
- A `LIBRARIAN` gets `403` when posting or editing a review, but can delete any review.
- A patron can review each book once. A second attempt returns `409`.
- `averageRating` is rounded to one decimal and is `0` when a book has no reviews.
- Reviewers appear only as `{ id, name }`. Email is never returned.

## 6. Persistent Reading List & Admin Stats (Owner: Faith)

**Notes for the reading list (frontend):**
- These routes go live only after `ReadingListModule` is registered in `app.module.ts`.
- Both `PATRON` and `LIBRARIAN` have their own list. The user id comes from the JWT, never from the URL or body.
- Use `GET /reading-list/:bookId` to show whether a book is already saved.

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Implemented** | `GET` | `/reading-list` | Authenticated | `200` array of `{ id, userId, bookId, createdAt, book: { ...book, genre } }`, newest first |
| **Implemented** | `GET` | `/reading-list/:bookId` | Authenticated | Param: `bookId` (UUID) -> `200` `{ bookId, saved: true|false }` (`400` bad id, `401`) |
| **Implemented** | `POST` | `/reading-list` | Authenticated | Body: `{ bookId: UUID }` -> `201` item with `book` and `genre` (`400` invalid, `401`, `404` book missing, `409` already saved) |
| **Implemented** | `DELETE` | `/reading-list/:bookId` | Authenticated | `200` `{ bookId, removed: true }` (`400` bad id, `401`, `404` not on your list) |
| **Implemented** | `GET` | `/admin/stats` | `LIBRARIAN` | `200` `{ totalBooks, availableCopies, pendingBorrows, activeBookings, totalFines }`. `pendingBorrows` counts `PENDING` borrow requests, `activeBookings` counts `CONFIRMED` bookings dated today or later (library date), `totalFines` is rounded to 2 decimals. (`401`, `403` PATRON) |
| **Implemented** | `GET` | `/admin/users` | `LIBRARIAN` | Query: `page?` (default 1), `limit?` (default 10, max 50), `role?` (`PATRON`, `LIBRARIAN`), `search?` (name or email, max 100 chars) -> `200` `{ data: [{ id, name, email, role, createdAt }], meta: { total, page, limit, totalPages } }`. The password is never returned. (`400` bad query, `401`, `403`) |
| **Implemented** | `PATCH` | `/admin/users/:id/role` | `LIBRARIAN` | Param: `id` (UUID). Body: `{ role: PATRON|LIBRARIAN }` -> `200` `{ id, name, email, role, createdAt }`. (`400` bad id or role, `401`, `403` not a librarian, or changing your own role; `404` user missing). The new role applies when the user's token expires (1 day). |

**Notes for the admin routes (frontend):**
- These routes go live only after `AdminModule` is registered in `app.module.ts`.
- Review moderation uses `DELETE /reviews/:id`, which already allows a `LIBRARIAN` to remove any review.
- A user whose role changes keeps the old role until their token expires, so ask them to log in again.
<<<<<<< HEAD
| **Planned** | `PATCH` | `/bookings/:id/cancel` | Owner / Admin | `200` sets `status: CANCELLED` (`403` if not owner/librarian) |
=======

## 5. Advanced Feature: Reviews & Ratings (Owner: Faith — Existing `Review` Model)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
>>>>>>> origin/faith/booking-workflow
