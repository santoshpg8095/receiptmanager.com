# AGENTS.md

## Project overview

This repository contains one PG receipt-management website with two separately
installed applications:

- `frontend/`: a React single-page app built with Create React App.
- `backend/`: a Node.js/Express JSON API backed by MongoDB through Mongoose.

There is no root `package.json`. Run package scripts from the corresponding
`frontend/` or `backend/` directory. The frontend calls the backend API; it
does not connect to MongoDB directly.

## Technologies and structure

### Frontend

- JavaScript and JSX (not TypeScript), React 18, `react-scripts` 5.
- React Router 6 for client-side routes.
- Tailwind CSS 3, configured in `frontend/tailwind.config.js`, with PostCSS
  and Autoprefixer.
- Axios for API calls, `react-hot-toast` for notifications, React Icons for
  icons, Chart.js / `react-chartjs-2` for charts, and `qrcode.react` for
  receipt QR codes.
- Main source directories:
  - `frontend/src/pages/`: routed screens.
  - `frontend/src/components/`: shared layouts, navigation, loaders,
    and receipt presentation.
  - `frontend/src/context/`: authentication and theme React contexts.
  - `frontend/src/api/`: shared Axios instance and profile API helpers.
  - `frontend/public/`: static app shell and browser assets.
  - `frontend/src/App.js`: active route definitions and authenticated layout.

### Backend

- JavaScript using CommonJS modules, Node.js (package engine `>=14`), Express
  4, and Mongoose 7.
- Main source directories:
  - `backend/server.js`: middleware, API mounts, health check, and server
    startup.
  - `backend/routes/`: Express route declarations and protection middleware.
  - `backend/controllers/`: HTTP handlers and business logic.
  - `backend/models/`: Mongoose schemas and MongoDB models.
  - `backend/middleware/`: JWT authentication, role checking, and rate
    limiting.
  - `backend/config/`: database connection.
  - `backend/utils/`: receipt hashes, amount words, QR codes, PDF generation,
    and the shared lazy Resend client provider.
  - `backend/fonts/`: the regular and bold Noto Sans fonts used by PDF
    generation.

MongoDB models include `User`, `Receipt`, `AuditLog`, `Room`, and `Tenant`.
Receipts are the existing payment and receipt-history records. Room and tenant
records are separate entities; a receipt may reference a tenant while retaining
its tenant name, phone, and room number fields. Tenants now also hold optional
bed assignments, embedded room-occupancy history, and private identity-document
metadata. Identity-document contents are stored in the
`tenantIdentityDocuments` MongoDB GridFS bucket, not in public static storage.
Receipts may carry optional payment type, tenant joining-date, and bed snapshots;
older receipts can lack these fields and must remain readable.

## Routes and page relationships

`frontend/src/App.js` places public routes outside the dashboard layout and
wraps authenticated screens in `ProtectedRoute` and the shared dashboard
layout. The dashboard layout is currently defined in `App.js` and combines
`Sidebar`, `Navbar`, and the page content. `components/Layout.jsx` also exists;
inspect its usage before changing or replacing either layout.

Current frontend routes:

| Route | Screen | Access |
| --- | --- | --- |
| `/` | Landing | Public |
| `/login`, `/register` | Authentication | Public |
| `/verify`, `/verify/:hash` | Receipt verification | Public |
| `/forgot-password`, `/reset-password` | Password recovery | Public |
| `/dashboard` | Dashboard and receipt statistics | Protected |
| `/receipts` | Redirect to Rooms and Payments | Protected |
| `/rooms` | Rooms, tenants, and tenant transaction history; record tenant payments and create receipts | Protected |
| `/receipts/:id` | Receipt details | Protected |
| `/receipts/edit/:id` | Edit a receipt | Protected |
| `/history` | Receipt history, search, filters, and exports | Protected |
| `/email` | Receipt email workflows | Protected |
| `/analytics` | Payment and tenant analytics | Protected |
| `/profile` | Profile, data export, and account options | Protected |

`Sidebar.jsx` and `Navbar.jsx` both provide navigation and have different link
sets. Keep both in sync when navigation changes; the authenticated dashboard
layout uses both. Sidebar navigation also provides the mobile menu and theme
toggle.

Backend API mounts are declared in `backend/server.js`:

- `/api/auth`: registration, login, profile, and admin user/role endpoints.
- `/api/receipts`: receipt create/read/update/delete, PDF download, and public
  verification.
- `/api/dashboard`: statistics, analytics, and tenant statistics.
- `/api/rooms`: room listing/creation, tenant assignment, and tenant-scoped
  transactions; room history; tenant detail, bed assignment, and vacating;
  private identity-document upload/download; and guarded occupancy-history
  deletion. Use `PUT /api/rooms/:roomId` for additive room-number, capacity,
  and rent edits; the backend rejects reductions below active or historical
  bed assignments.
- `/api/email`: receipt email, bulk email, status, and email statistics.
- `/api/profile`: data export, two-factor controls, and account deletion.
- `/api/password-reset`: reset request, OTP verification, and password reset.
- `/health`: API health response.

Check route middleware before relying on an endpoint being public or
authenticated. Receipt verification and password-reset routes are public;
most data and profile endpoints use `protect`.

## Frontend architecture and conventions

- Use the existing React Router setup and page layout. Add protected pages
  through the `ProtectedRoute`/dashboard layout pattern in `App.js`.
- Reuse components such as `ReceiptPreview`, `Loader` and the existing
  navigation/layout rather than creating duplicate site-wide components.
- `AuthContext` (`useAuth`) owns the shared logged-in user and authentication
  actions. `ThemeContext` (`useTheme`) owns theme selection. Most page data is
  currently loaded into page-local React state with hooks; there is no Redux,
  React Query, or global server-state cache.
- Use the shared Axios instance from `frontend/src/api/api.js`. Its base URL
  comes from `REACT_APP_API_URL` (fallback: `http://localhost:5000/api`); its
  request interceptor adds the stored bearer token, and its response
  interceptor handles common HTTP/network errors. Do not create a second
  Axios client for ordinary API work.
- Follow the existing function-component, hooks, and JSX patterns. Keep data
  fetching and mutations explicit, show loading/error/empty states, and use
  `react-hot-toast` for user feedback. Only show mutation success after the
  API confirms success.
- Styling uses Tailwind utility classes, with paired `dark:` styles. Dark mode
  is class-based and managed by `ThemeContext` on the document root. Use
  existing spacing, color, typography, responsive breakpoints, rounded cards,
  and button patterns; preserve mobile layouts.
- Use React Router links/navigation instead of full-page navigation for normal
  in-app transitions. Retain the query-string selection behavior in Rooms
  where relevant so room/tenant context survives selection and back navigation.
- Avoid adding dependencies for behavior available in the installed
  dependencies or existing helpers.

## Backend, data, and API conventions

- Keep HTTP route declarations in `backend/routes/`, handlers in
  `backend/controllers/`, and persistence schemas in `backend/models/`.
  Mount new route modules in `backend/server.js`.
- Use Mongoose models and existing controller patterns. There is no SQL
  database, Supabase setup, migration framework, or ORM other than Mongoose.
  Mongoose schemas/indexes are the database schema definition.
- Scope every private read, update, and delete by the authenticated owner
  (`req.user.id`). For cross-document operations, verify that each referenced
  room, tenant, receipt, or user belongs to that owner; do not trust IDs or
  ownership fields supplied by the browser.
- Keep receipts as the payment ledger. `Receipt` carries rent/billing period,
  payment method, reference, dates, charges, amount paid, balance, verification,
  and email state. Use existing receipt creation and calculation logic rather
  than introducing a duplicate payment store or inconsistent payment totals.
- When a tenant is selected, tenant transaction queries must filter by its
  `tenant` ObjectId and authenticated owner. Do not mix receipts without a
  tenant reference into an individual tenant's history based only on matching
  name, phone, or room; those older receipts remain available through the
  separate legacy-contact path and shared receipt history.
- Bed labels are derived from a room's `capacity`; do not add a competing bed
  inventory. Legacy active tenants may have no bed assignment, so preserve the
  existing explicit assignment flow and avoid presenting an unverified bed as
  vacant.
- Occupancy periods are embedded in `Tenant.occupancyHistory`. Vacating must
  preserve the tenant and all receipts; deleting a past occupancy record must
  not delete tenant identity data or payment records.
- Identity documents are optional. Keep uploads authenticated, owner-scoped,
  size/type-limited, signature-validated, and private; never return a public
  GridFS URL or expose document contents in tenant-list responses.
- Dashboard, history, analytics, email, receipt details, and exports use the
  same receipt documents. When changing receipt behavior, inspect these
  consumers and keep API response fields compatible.
- Validate and normalize request data on the server as well as in the UI.
  Return suitable HTTP error codes/messages and log unexpected failures using
  surrounding controller conventions; do not silently turn failures into
  successful responses.
- Use `protect` for authenticated routes and `roleCheck(...)` for
  role-restricted routes. Use the existing limiters for login and receipt
  generation when adding equivalent endpoints.
- `backend/config/db.js` uses `MONGO_URI` or falls back to
  `mongodb://localhost:27017/pg_receipt`. The server also reads settings such
  as `JWT_SECRET`, `PORT`, `FRONTEND_URL`, and email-provider credentials from
  the environment. Never expose or copy environment-file values into source,
  logs, documentation, or client code. The frontend API URL is a
  `REACT_APP_*` build-time setting, not a place for secrets.
- Preserve the existing security middleware in `server.js` (Helmet, CORS,
  JSON/body parsing, rate limiting) and the existing owner checks and receipt
  verification behavior. Avoid changing CORS, authentication, rate limiting,
  or JWT behavior as an incidental part of unrelated work.

## Authentication and authorization

- `AuthContext` restores the user and token from `localStorage`, sends login
  and registration to `/api/auth`, and clears stored state on logout.
- The Axios request interceptor sends `Authorization: Bearer <token>`.
  `backend/middleware/authMiddleware.js` verifies JWTs and loads the user.
- The backend signs tokens using `JWT_SECRET`; do not add secrets to the
  frontend or commit credentials.
- Admin routes use `roleCheck('admin')`. Do not assume all authenticated users
  are admins; respect existing role checks and user-scoped document access.
- The API interceptor clears the local session and redirects on HTTP 401.
  Preserve this shared behavior when handling authentication failures.

## Feature development and change safety

Before making changes:

1. Inspect the target files, their callers, routes, models, and tests. Confirm
   the real data source and existing user-visible behavior rather than
   inferring it from a page name.
2. Trace how data flows among the UI, shared Axios client, route middleware,
   controller, Mongoose model, and downstream pages.
3. Reuse existing components, validation, model fields, APIs, helpers, and
   state patterns wherever possible.

When implementing:

- Make small, focused changes that fit the existing architecture. Avoid
  unrelated redesigns, broad refactors, duplicate screens, duplicate APIs,
  duplicate records, or competing state systems.
- Keep route names, JSON response contracts, existing receipt fields, and
  public verification behavior compatible unless a requested change requires
  otherwise.
- Do not destructively drop, overwrite, or bulk-rewrite database data. Add
  backward-compatible optional fields or indexes where needed; explain any
  required data operation before performing it.
- Do not modify environment files, deployment configuration, dependencies, or
  lockfiles unless the requested feature requires it.
- Treat user data, secrets, and IDs as untrusted. Never log passwords, tokens,
  API keys, or full environment configuration.
- Check the final diff and ensure only task-related files changed.

## Verification commands

Run commands in their package directory:

```sh
# Install dependencies
cd frontend && npm ci
cd backend && npm ci

# Frontend development server
cd frontend && npm start

# Frontend production build
cd frontend && npm run build

# Frontend tests (Create React App/Jest)
cd frontend && CI=true npm test -- --watchAll=false

# Run a focused frontend test
cd frontend && CI=true npm test -- --watchAll=false --runTestsByPath src/pages/Rooms.test.jsx

# Backend development server
cd backend && npm run dev

# Backend production/start command
cd backend && npm start
```

The backend `npm test` script is currently a placeholder that exits with
“Error: no test specified”; do not report it as a working test suite. There is
no root-level test/build command and no dedicated lint script. Frontend
`react-scripts build` runs the configured ESLint checks and may print existing
warnings in unrelated files. For focused linting, use the installed ESLint
from `frontend/`, for example `npx eslint src/pages/Rooms.jsx`.

Backend verification can include `node --check` on changed JavaScript files
and an authenticated API smoke test when MongoDB and the required environment
configuration are available. The backend needs a reachable MongoDB instance
and appropriate environment values, including `JWT_SECRET`; do not claim an
API integration test succeeded if these services are unavailable. The frontend
build output is `frontend/build/`; no preview script is defined in either
package manifest.

After implementation, report the files changed, behavior and architectural
relationships affected, and the exact tests/build checks run with their
results. State any unavailable integration checks or manual configuration
steps explicitly.
