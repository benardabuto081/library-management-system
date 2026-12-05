# Library Hub

> **UN SDG 4 — Quality Education:** Expanding equitable access to books, study spaces, and digital library services for learners.

## Architecture & Team
- **Stack:** React 19 + Vite (`client/`), NestJS 11 + Prisma (`api/`), Neon PostgreSQL, JWT RBAC (`PATRON`, `LIBRARIAN`)
- **Bernard Abuto:** Lead / Architecture, Auth & JWT RBAC, Core Catalog & Borrow/Booking Engines, Migrations & Seeding, CI/CD & Deployment
- **Faith:** Reviews & Ratings, Persistent Reading List, Patron History & Cancellation, Route Guards & Workflow Hardening (16 suites / 238 unit tests)
- **Koketso:** Frontend Architecture, Public Catalog, Patron Dashboard, Reading List Sync, Reviews UI, Librarian Admin Portal & Mobile Responsive UI
- **Live Frontend (Vercel):** https://library-management-system-pi-murex.vercel.app
- **Live Backend API (Render):** https://library-hub-api-ugbt.onrender.com
- **Docs:** [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) · [`DEPLOYMENT.md`](DEPLOYMENT.md)

## Backend (`api/`)
```bash
cd api && npm install && cp .env.example .env && npx prisma generate && npx prisma migrate deploy && npx prisma db seed && npm run start:dev
```
- **Demo Librarian:** `librarian@library.org` / `Librarian123!` · **Demo Patron:** `patron@library.org` / `Patron123!`

## Frontend (`client/`)
The client is a React 19 single-page app built with Vite, React Router 7, plain CSS design tokens, and `oxlint` (no UI framework).
```bash
cd client && npm install && cp .env.example .env && npm run dev
```

### Access Control
| Route | Who |
| :--- | :--- |
| `/`, `/books/:id`, `/login`, `/register`, `/reading-list` | Everyone |
| `/dashboard` | Patrons |
| `/book-space` | Any logged-in user |
| `/admin`, `/admin/books` | Librarians |

### Screenshots

**Browsing**
| Catalog | Search and filter | Book page |
| :---: | :---: | :---: |
| <img src="docs/screenshots/01-catalog.png" width="300"> | <img src="docs/screenshots/02-catalog-filtered.png" width="300"> | <img src="docs/screenshots/03-book-detail.png" width="300"> |

**Accounts**
| Register | Log in | Access denied for patrons |
| :---: | :---: | :---: |
| <img src="docs/screenshots/04-register.png" width="300"> | <img src="docs/screenshots/05-login.png" width="300"> | <img src="docs/screenshots/13-access-denied.png" width="300"> |

**Patron Experience**
| Borrow request | Reading list | Reviews and ratings |
| :---: | :---: | :---: |
| <img src="docs/screenshots/06-borrow-request.png" width="300"> | <img src="docs/screenshots/08-reading-list.png" width="300"> | <img src="docs/screenshots/07-reviews.png" width="300"> |

| Dashboard: borrowing | Dashboard: bookings | Book a study space |
| :---: | :---: | :---: |
| <img src="docs/screenshots/09-dashboard-borrowing.png" width="300"> | <img src="docs/screenshots/10-dashboard-bookings.png" width="300"> | <img src="docs/screenshots/11-book-space.png" width="300"> |

<p align="center"><b>Double booking is rejected</b><br><img src="docs/screenshots/12-booking-conflict.png" width="420"></p>

**Librarian Experience**
| Admin dashboard | Manage books | Add or edit a book |
| :---: | :---: | :---: |
| <img src="docs/screenshots/14-admin-dashboard.png" width="300"> | <img src="docs/screenshots/15-admin-books.png" width="300"> | <img src="docs/screenshots/16-admin-books-form.png" width="300"> |

<p align="center"><b>Review moderation</b><br><img src="docs/screenshots/17-review-moderation.png" width="420"></p>

**On a Phone**
| Catalog | Menu | Dashboard | Admin tables |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/18-mobile-catalog.png" width="180"> | <img src="docs/screenshots/19-mobile-menu.png" width="180"> | <img src="docs/screenshots/20-mobile-dashboard.png" width="180"> | <img src="docs/screenshots/21-mobile-admin.png" width="180"> |

### Known Limitations
- No admin screen yet for managing study spaces (the API already supports it) or users
- No automated frontend tests; the frontend was checked by hand against the live API
- Reading list and review changes need a connection; there is no offline mode
