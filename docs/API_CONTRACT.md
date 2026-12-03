# API Contract — Library Management System

**Base URL:** `http://localhost:3000` (configured via `VITE_API_URL` in `client/.env`).
**Auth Header:** `Authorization: Bearer <access_token>` for all protected routes.
**Standard Error Shape (NestJS):** `{ "statusCode": 400|401|403|404|409, "message": "...", "error": "..." }`

## 1. Authentication & Profile (Owner: Bernard)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `POST` | `/auth/register` | Public | Body: `{ name, email, password, role? }` -> `201` `{ access_token, user }` |
| **Existing** | `POST` | `/auth/login` | Public (5/min) | Body: `{ email, password }` -> `201` `{ access_token, user }` |
| **Existing** | `GET` | `/users/profile` | JWT (Any) | Header: Bearer -> `200` `{ userId, email, role }` |

## 2. Catalog: Books & Genres (Owner: Bernard / Admin: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `GET` | `/books` | Public | Query: `genreId?, search?, page?, limit?` -> `200` paginated books |
| **Existing** | `GET` | `/books/:id` | Public | Param: `id` (UUID) -> `200` book detail (`404` if missing) |
| **Existing** | `POST` | `/books` | `LIBRARIAN` | Body: `{ title, author, isbn, publishedYear, totalCopies, genreId }` -> `201` |
| **Existing** | `PATCH` | `/books/:id` | `LIBRARIAN` | Body: partial book DTO -> `200` |
| **Existing** | `DELETE` | `/books/:id` | `LIBRARIAN` | Param: `id` -> `200` |
| **Existing** | `GET` | `/genres` | Public | `200` `Genre[]` |
| **Requires Mod** | `POST/PATCH/DELETE` | `/genres` | `LIBRARIAN` | Currently unguarded; Faith/Bernard to add `JwtAuthGuard, RolesGuard` |

## 3. Borrow Requests (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `POST` | `/borrow-requests` | `PATRON` | Body: `{ bookId, dueDate? }` -> `201` (`400` if `availableCopies < 1`) |
| **Existing** | `GET` | `/borrow-requests` | `LIBRARIAN` | `200` all requests with `user` & `book` |
| **Planned** | `GET` | `/borrow-requests/me` | `PATRON` | `200` authenticated patron's borrow history & fines |
| **Existing** | `PATCH` | `/borrow-requests/:id` | `LIBRARIAN` | Body: `{ status: APPROVED|RETURNED|REJECTED, ratePerDay? }` -> `200` |

## 4. Study Spaces & Bookings (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Existing** | `GET` | `/bookings/spaces` | Authenticated | `200` `Space[]` |
| **Existing** | `POST` | `/bookings` | `PATRON` | Body: `{ spaceId, date, startTime, endTime }` -> `201` (`409` on overlap) |
| **Existing** | `GET` | `/bookings` | `LIBRARIAN` | `200` all bookings with `space` & `user` |
| **Planned** | `GET` | `/bookings/me` | `PATRON` | `200` authenticated patron's bookings |
| **Planned** | `PATCH` | `/bookings/:id/cancel` | Owner / Admin | `200` sets `status: CANCELLED` (`403` if not owner/librarian) |

## 5. Advanced Feature: Reviews & Ratings (Owner: Faith — Existing `Review` Model)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Planned** | `GET` | `/books/:bookId/reviews` | Public | `200` `{ averageRating, reviewCount, reviews: Review[] }` |
| **Planned** | `POST` | `/books/:bookId/reviews` | `PATRON` | Body: `{ rating: 1..5, comment? }` -> `201` (`409` duplicate user+book) |
| **Planned** | `PATCH` | `/reviews/:id` | Owner | Body: `{ rating?, comment? }` -> `200` (`403` if not author) |
| **Planned** | `DELETE` | `/reviews/:id` | Owner / Admin | `200` (`403` if not author or `LIBRARIAN`) |

## 6. Persistent Reading List & Admin Stats (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Planned** | `GET` | `/reading-list` | Authenticated | `200` user's saved books (requires `ReadingListItem` schema approval) |
| **Planned** | `POST` | `/reading-list` | Authenticated | Body: `{ bookId }` -> `201` (`409` if already saved) |
| **Planned** | `DELETE` | `/reading-list/:bookId` | Authenticated | `200` removes book from user's list |
| **Planned** | `GET` | `/admin/stats` | `LIBRARIAN` | `200` `{ totalBooks, availableCopies, pendingBorrows, activeBookings, totalFines }` |
| **Planned** | `PATCH` | `/bookings/:id/cancel` | Owner / Admin | `200` sets `status: CANCELLED` (`403` if not owner/librarian) |

## 5. Advanced Feature: Reviews & Ratings (Owner: Faith — Existing `Review` Model)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Planned** | `GET` | `/books/:bookId/reviews` | Public | `200` `{ averageRating, reviewCount, reviews: Review[] }` |
| **Planned** | `POST` | `/books/:bookId/reviews` | `PATRON` | Body: `{ rating: 1..5, comment? }` -> `201` (`409` duplicate user+book) |
| **Planned** | `PATCH` | `/reviews/:id` | Owner | Body: `{ rating?, comment? }` -> `200` (`403` if not author) |
| **Planned** | `DELETE` | `/reviews/:id` | Owner / Admin | `200` (`403` if not author or `LIBRARIAN`) |

## 6. Persistent Reading List & Admin Stats (Owner: Faith)

| Status | Method | Path | Auth / Role | Request / Response |
| :--- | :--- | :--- | :--- | :--- |
| **Planned** | `GET` | `/reading-list` | Authenticated | `200` user's saved books (requires `ReadingListItem` schema approval) |
| **Planned** | `POST` | `/reading-list` | Authenticated | Body: `{ bookId }` -> `201` (`409` if already saved) |
| **Planned** | `DELETE` | `/reading-list/:bookId` | Authenticated | `200` removes book from user's list |
| **Planned** | `GET` | `/admin/stats` | `LIBRARIAN` | `200` `{ totalBooks, availableCopies, pendingBorrows, activeBookings, totalFines }` |
