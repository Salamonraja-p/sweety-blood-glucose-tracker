# Sweety — Personal Glucose Care

A full-stack personal glucose log with private accounts, four daily meal slots,
reading history, calendar reports, charts, and Excel downloads. Built for the
Kenpath Junior Full Stack Developer assessment. This is a tracking product;
it does not diagnose conditions or classify readings clinically.

## Features

- Signup and login with bcrypt password hashing and JWT authentication.
- Signup returns to login with a confirmation; password visibility controls.
- Authentication rate limiting with a server-driven countdown and refresh persistence.
- Add, edit, view, and delete your own readings across four supported slots.
- Whole-number values from 40–600 mg/dl, date checks, duplicate protection,
  and a maximum of four readings per date. PostgreSQL enforces user/date/slot uniqueness.
- History with backend date/slot filters, stable pagination, card/table views,
  edit dialogs, and delete confirmation.
- Daily, month-to-date, and previous-calendar-month reports with highest, lowest,
  average to one decimal, total count, and empty states.
- Responsive daily-average charts and Excel `.xlsx` export of the selected report only.
- Reference-based plum/teal UI, loading/error states, keyboard focus styling,
  native dialog focus handling, and mobile layouts.

## Stack and architecture

React + Vite + React Router → Axios → Express → Prisma 6 → PostgreSQL.
Validation uses Zod and shared frontend utilities. Recharts and the Excel writer
load on demand. Vitest, Testing Library, Supertest, and Playwright verify behavior.

```text
BACKEND/
  prisma/             schema, migration history, repeatable seed
  src/config/         environment and reusable Prisma client
  src/middleware/     authentication and auth rate limiting
  src/routes/         REST endpoints
  src/services/       reading ownership and business rules
  src/validators/     input, date, ID, and filter validation
  src/utils/          calendar ranges and HTTP errors
  scripts/            database verification commands
  tests/              unit, API, and rollback database tests
FRONTEND/
  src/api/            shared Axios client
  src/components/     reference UI elements and lazy trend chart
  src/features/       authentication and reading history
  src/utils/          reading validation, countdown, workbook data
  e2e/                browser interaction and responsive checks
```

## Prerequisites

- Node.js 24 (the version used for verification) and npm.
- An existing PostgreSQL database and a role that can create application tables.
- The local development environment uses PostgreSQL 17 on port 5432.

## Installation and environment

Install each application separately:

```powershell
cd BACKEND
npm ci
cd ../FRONTEND
npm ci
```

Create `BACKEND/.env` using `BACKEND/.env.example`. Preserve your existing file
if it is already configured. All values below are examples, not working secrets:

```dotenv
DATABASE_URL="postgresql://username:password@localhost:5432/Sweet_Blood_Glucose_Tracker?schema=public"
JWT_SECRET="replace-with-a-long-random-private-value"
PORT=5000
CLIENT_URL="http://localhost:5173"
```

`DATABASE_URL` and `JWT_SECRET` are required. `PORT` defaults to 5000;
`CLIENT_URL` defaults to the development frontend origin. URL-encode special
characters in database credentials. Never place database credentials or JWT
secrets in a `VITE_` variable.

Create `FRONTEND/.env` using `FRONTEND/.env.example`:

```dotenv
VITE_API_URL="http://localhost:5000/api"
```

The frontend requires this variable and has no hardcoded API URL fallback.
Restart Vite after environment changes; rebuild before production preview.
`.env`, `node_modules`, build output, and test artifacts are ignored by Git.

## Existing PostgreSQL setup

Use your existing database. The application does not issue `CREATE DATABASE`,
reset, or drop commands. Inspect existing tables and review migration SQL before
applying it to a database containing data. Back up that database first.

For the intended Sweety schema, run:

```powershell
cd BACKEND
npm run prisma:validate
npm run prisma:generate
npx prisma migrate status
npx prisma migrate deploy
npm run seed
```

`migrate deploy` applies checked-in migrations without a shadow database.
For an unrelated or pre-existing schema, resolve compatibility/baselining before
applying migrations. Never accept a reset prompt to fix schema drift.

The seed only inserts missing demo data; reruns preserve existing passwords and
readings. Demo credentials:

```text
Email: demo@sweety.local
Password: SweetyDemo123!
```

Sample readings are on 20–22 December 2026. Select one of those dates to see
daily data, or select 22 December 2026 for a populated month-to-date report.

## Run locally

Start PostgreSQL, then use separate terminals:

```powershell
cd BACKEND
npm run dev
```

```powershell
cd FRONTEND
npm run dev
```

Open `http://localhost:5173`. Health check: `http://localhost:5000/api/health`.
Use `npm start` for the backend without watch mode. The API verifies its database
connection before listening.

## Tests

```powershell
cd BACKEND
npm test
npm run test:database
node scripts/verify-reports.js
```

`npm test` runs isolated validation, health, calendar, and rate-limit tests.
The database suite is skipped by default and runs explicitly with
`npm run test:database`. It exercises actual signup/login, bcrypt verification,
CRUD, ownership, filters, pagination, and report calculations against PostgreSQL.
All test users/readings are created inside one transaction that is deliberately
rolled back. Existing records are not edited or deleted. The read-only report
smoke check requires the documented demo seed.

```powershell
cd FRONTEND
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
```

Browser tests use the production build via an isolated preview server. Build
first. They cover auth controls, countdown expiry, layout geometry, navigation,
reading validation, history pagination/filter requests, mobile overflow, and
real `.xlsx` download generation. Browser fixtures are confined to tests.
Frontend unit tests cover signup confirmation, API error display, validation,
retry time parsing, and export field selection.

## API

All endpoints use the `/api` prefix. Protected endpoints require
`Authorization: Bearer <token>`. A reading body contains `readingDate` in
`YYYY-MM-DD`, `slot`, and integer `value`. Reading writes never use a supplied
`userId` for ownership.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Process health (startup separately checks PostgreSQL) |
| POST | `/auth/register` | Name, email, password; returns safe user and JWT |
| POST | `/auth/login` | Email/password; returns safe user and JWT |
| GET | `/auth/me` | Current account |
| GET | `/readings` | Paginated personal history |
| GET | `/readings/:id` | One owned reading |
| POST | `/readings` | Create a reading |
| PUT | `/readings/:id` | Change date, slot, or value |
| DELETE | `/readings/:id` | Delete an owned reading; HTTP 204 |
| GET | `/reports/daily?date=2026-10-15` | Selected date |
| GET | `/reports/month-to-date?date=2026-10-15` | 1–15 October inclusive |
| GET | `/reports/previous-month?date=2026-10-15` | Full September |
| GET | `/reports/dashboard` | All-time aggregates plus recent readings |

History accepts `page`, `limit` (1–100), `from`, `to` (inclusive), and `slot`:

```text
/api/readings?page=1&limit=8&from=2026-10-01&to=2026-10-15&slot=AFTER_LUNCH
```

Slots: `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.
List responses contain `readings` and `pagination: { page, limit, total, pages }`.
Reports contain `from`, exclusive `to`, `total`, `highest`, `lowest`, `average`,
and `readings`. Empty metrics are null, count is zero. Dates are stored as
PostgreSQL `DATE`; report queries use UTC midnight calendar boundaries.

Errors use `{ "error": "friendly message" }` with HTTP 400, 401, 404, 409,
429, or 500 as appropriate. Auth 429 responses also contain `retryAfter`
seconds and expose `Retry-After` through CORS. Login/signup currently share
10 requests per 15-minute IP window. A global limit covers other API traffic.

## Screenshots and demo

Run the browser suite to generate desktop/mobile captures in
`FRONTEND/test-results/` (ignored artifacts). These use labelled test fixtures.
For submission, record the actual seeded application: login, choose 22 December
2026, add/edit a reading, demonstrate validation, switch reports, download Excel,
and show history filters/card/table/pagination. Include screenshots or a
2–3 minute recording alongside the public repository link.

## Notes, assumptions, and limitations

- Monthly means the full calendar month before the selected date. Month-to-date
  includes the selected date. The current browser/server local date limits future input.
- Reference layouts use top navigation, rose/plum surfaces, 1280px content,
  seven/five columns, and Google Fonts/Material Symbols. Fonts need internet;
  system font fallbacks remain available. Static auth samples are clearly labelled.
- No clinical target band or safe/dangerous classification is assumed.
- Tokens currently live in localStorage and expire after seven days. Logout clears
  the browser token; it does not revoke already issued tokens. HTTPS, an HttpOnly
  cookie/session strategy, and revocation are future deployment work.
- Rate limits are in process memory and reset when the server restarts; a shared
  store is future work for multiple API instances.
- The dependency audit currently reports four high-severity findings in the Prisma
  6 CLI/config dependency chain. The suggested fix is a major Prisma upgrade.
  This remains an open issue; no forced major upgrade or incompatible override
  has been applied. Recheck with `npm audit` before deployment.
- Excel export contains the selected report only, with no user IDs, password
  hashes, or tokens. Export is optional bonus functionality.
- Hosting, public GitHub publication, real submission screenshots/video, and the
  email submission are not automated by this repository. No push is performed.

With more time: resolve the Prisma dependency upgrade, improve deployment/session
handling, host fonts locally, add CI, and expand browser edit/delete coverage.
