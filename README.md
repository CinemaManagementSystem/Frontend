# Cinematique Frontend

Cinematique is the React client for the Cinema Booking System. It provides the public movie-browsing and booking experience plus an authenticated administration console, in English and Khmer.

## Stack

- React 18, TypeScript, Vite
- React Router 6
- Zustand for feature state
- Axios for API access
- Tailwind CSS 4 and Motion for React
- i18next / react-i18next (English and Khmer)
- Recharts for dashboard charts
- Vitest and Testing Library

## Run locally

Requirements: Node.js 18+ and a running backend.

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite development server normally runs at `http://localhost:5173`.

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build for production |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | Backend base URL |
| `VITE_BOOKING_HOLD_MINUTES` | `5` | Seat-hold countdown; must match the backend `BOOKING_HOLD_TTL_MINUTES` |
| `VITE_GOOGLE_CLIENT_ID` | — | Enables Google sign-in on the login page (not yet listed in `.env.example`) |
| `VITE_GEMINI_API_KEY` | — | API key for the CinéBot chat widget |
| `VITE_AUDIT_LOG_API_PATH` | empty | Audit-log endpoint; leave empty to use the preview UI (see `src/docs/audit-log-api.md`) |

## Internationalization

Translations live in `src/locales/en.json` and `src/locales/km.json` and are loaded by `src/i18n.ts` (fallback language: English). Users switch language with the `LanguageSwitcher` in the site navbar, the auth pages and the admin top bar. When you add UI text, add the key to **both** locale files.

## Authentication

`src/store/authStore.ts` signs users in through `src/services/authService.ts`, which supports:

- email/password login and registration (`/auth/login`, `/auth/register`)
- Google sign-in (`/auth/google`)
- email one-time passcode (`/auth/otp/send`, `/auth/otp/verify`)
- logout (`/auth/logout`)

A successful login persists `token` (JWT access token), `refresh_token` and `auth_user` in `localStorage`. `src/services/apiClient.ts` sends `Authorization: Bearer <token>` and, when a request returns 401, refreshes the access token once through `/auth/refresh` before retrying.

## Routes

Public pages use `MainLayout`, authentication pages use `AuthLayout`, and administration pages use `DashboardLayout`. All routes are defined in `src/routes/AppRoutes.tsx`.

| Area | Routes |
|---|---|
| Public | `/`, `/movies`, `/movies/:id`, `/showcase`, `/cinemas`, `/cinemas/:cinemaId`, `/promotion`, `/promotion/:promotionId`, `/fnb`, `/premiere`, `/membership`, `/premiere-circle`, `/coming-soon` |
| Signed-in users | `/booking/:showtimeId`, `/history`, `/settings`, `/my-membership`, `/payment/:bookingId`, `/payment-gateway`, `/order-confirmation/:bookingId` |
| Auth | `/login`, `/register` |
| Admin | `/admin/dashboard`, `/admin/movie-categories`, `/admin/movies`, `/admin/locations`, `/admin/theaters`, `/admin/screens`, `/admin/seats`, `/admin/shows`, `/admin/bookings`, `/admin/booking-seats`, `/admin/orders`, `/admin/order-items`, `/admin/promotions`, `/admin/product-categories`, `/admin/products`, `/admin/payments`, `/admin/payment-transactions`, `/admin/membership-plans`, `/admin/membership-members`, `/admin/banners`, `/admin/users`, `/admin/audit-logs`, `/admin/settings` (most list pages also have a `/create` route; promotions also have `/:promotionId` and `/:promotionId/edit`) |
| Redirects | `/admin` → `/admin/dashboard`, `/admin/security` → `/admin/audit-logs`, `/offers` → `/promotion`, legacy `/en/*` admin paths → `/admin/dashboard` |

`AdminRoute` lets `ADMIN` and `STAFF` users into `/admin`. Signed-in admins and staff who open a public page are redirected to the dashboard. The backend remains the source of truth for permissions.

## Admin console

The admin console is driven by one navigation config, `src/layouts/adminNav.ts`. It defines every admin page's path, icon, label, singular name and allowed roles, and it feeds:

- the sidebar (`src/components/common/Sidebar/Sidebar.tsx`), which hides admin-only pages (Users, Audit Log, Membership) from `STAFF`, matching the backend rules
- the top bar title and breadcrumb (`src/layouts/useAdminPageMeta.ts`)
- the shared page header (`src/components/admin/PageHeader/AdminPageHeader.tsx`), used on every admin page so only the page name and actions change
- quick search, opened with **Ctrl+K** (or **⌘K**), for jumping to any page or "Add New" form

To add an admin page: add its route in `AppRoutes.tsx`, add an entry to `ADMIN_NAV` in `adminNav.ts`, add its label keys to both locale files, and render `<AdminPageHeader />` at the top of the page. List and create pages built with `CrudTable` or `CreateEntityPage` include the header automatically.

## Project documentation

- [Project structure](PROJECT_STRUCTURE.md)
- [Agent and developer guide](agent_guide.md)
- [API guide](api_guide.md)
- [Detailed frontend docs](src/docs/)
- [Admin dashboard UI reference](../docs/admin-dashboard-ui.md)
- [Backend documentation](../Backend/src/main/doc/README.md)

Documentation describes the current source tree. If a document conflicts with code, verify the corresponding route, service, store, controller, or DTO before changing behavior.
