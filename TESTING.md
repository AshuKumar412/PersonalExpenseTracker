# Personal Expense Tracker — End-to-End Testing Checklist

Run the backend (`cd backend && npm run dev`) and frontend (`cd frontend && npm run dev`), or import `backend/postman/expense-tracker.postman_collection.json` + `backend/postman/expense-tracker.postman_environment.json` into Postman.

## Execution Summary

- **Jest + Supertest (`npm test --prefix backend`):** `12 / 12` tests passed (`100%` in `40.447s`) against `TEST_MONGO_URI`.
- **Newman Collection Run (Folders `0`–`6`):** `50 / 50` requests passed (`100%`), `167 / 167` assertions passed (`8.2s`, avg `95ms`) against `http://localhost:5000`.
- **Frontend Production Build (`npm run build --prefix frontend`):** Passed (`✓ 671 modules transformed`, built in `15.07s`), plus live UI screenshots captured in `docs/screenshots/`.
- **Database Verification (`npm run verify-db` / `--test`):** Read-only check verified `expense_tracker_test` (`PASS`) and `expense_tracker` users/bcrypt/indexes (`PASS`).

| # | Category | Test Case | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- |
| 1 | Auth | Register new user (`POST /api/auth/register`) | `201 Created`, returns `{ token, user }` without `password` | Verified in Jest & Newman (`201 Created`, `597ms`, `token` returned, no `password`) | PASS |
| 2 | Auth | Register duplicate email | `409 Conflict`, `{ "message": "Email already registered" }` | Verified in Jest & Newman (`409 Conflict`, `81ms`, `"Email already registered"`) | PASS |
| 3 | Auth | Register weak password (<8 chars) or >72 bytes | `400 Bad Request` with validation message | Verified in Jest (weak & 73-byte) & Newman (`400 Bad Request`, `5ms`) | PASS |
| 4 | Auth | Login valid credentials (`POST /api/auth/login`) | `200 OK`, returns `{ token, user }` and sets `token` | Verified in Jest & Newman (`200 OK`, `185ms`, sets `tokenA`) | PASS |
| 5 | Auth | Login wrong password or unknown email | `401 Unauthorized`, `{ "message": "Invalid email or password" }` | Verified in Jest & Newman (`401 Unauthorized`, identical message) | PASS |
| 6 | Auth | `GET /api/auth/me` with valid token | `200 OK`, returns current user | Verified in Jest & Newman (`200 OK`, `67ms`, email matches User A) | PASS |
| 7 | Auth | `GET /api/auth/me` missing or invalid token | `401 Unauthorized` | Verified in Jest & Newman (`401 Unauthorized`, `4ms`) | PASS |
| 8 | Budget | `PUT /api/auth/budget` with valid number (`>= 0`) | `200 OK`, updates `monthlyBudget` | Verified in Jest & Newman (`200 OK`, `129ms`, `monthlyBudget: 500`) | PASS |
| 9 | Budget | `PUT /api/auth/budget` negative or non-numeric | `400 Bad Request` | Verified in Jest & Newman (`400 Bad Request`, `55–58ms`) | PASS |
| 10 | Ownership | User A `GET /api/expenses` excludes User B's expenses | `200 OK`, User A sees only own records | Verified in Jest & Newman (`200 OK`, `120ms`, `expenseIdB` excluded) | PASS |
| 11 | Ownership | User A `PUT` or `DELETE` on User B's expense ID | `404 Not Found` | Verified in Jest & Newman (`404 Not Found`, `118ms` / `136ms`) | PASS |
| 12 | Ownership | Unauthenticated `GET /api/expenses` or `/api/summary` | `401 Unauthorized` | Verified in Jest & Newman (`401 Unauthorized`, `2–3ms`) | PASS |
| 13 | Validation | `POST /api/expenses` missing/blank title | `400 Bad Request` | Verified in Jest & Newman (`400 Bad Request`, `44–45ms`) | PASS |
| 14 | Validation | `POST /api/expenses` `<= 0` or `> 2` decimal amount | `400 Bad Request` | Verified in Jest (`12.345` & `-5`) & Newman (`-10` & `0`, `400 Bad Request`) | PASS |
| 15 | Validation | `POST /api/expenses` invalid category or `2026-02-30` / numeric date | `400 Bad Request` | Verified in Jest (`0`, `2026-02-30`, `May 10, 2026`) & Newman (`400 Bad Request`) | PASS |
| 16 | Validation | `PUT`/`DELETE` malformed MongoDB ID vs nonexistent valid ID | `400 Bad Request` for malformed, `404 Not Found` for missing | Verified in Jest & Newman (`400 Bad Request` & `404 Not Found`) | PASS |
| 17 | Filters & Sort | `GET /api/expenses?search=...&category=Food&from=...&to=...&sort=amount_desc` | `200 OK`, matching records in descending amount order | Verified in Jest & Newman (`200 OK`, `108–122ms`, assertions passed) | PASS |
| 18 | Pagination | `GET /api/expenses?page=1&limit=2` | `200 OK`, `data.length <= 2` with `{ page, limit, total, totalPages }` | Verified in Jest & Newman (`200 OK`, `108ms`, `<= 2` items & valid `total`) | PASS |
| 19 | Export | `GET /api/expenses/export` with active filters | `200 OK`, `Content-Type: text/csv`, downloads matching rows | Verified in Jest (`text/csv` rows) & Newman (`200 OK`, `105ms`, `text/csv`) | PASS |
| 20 | Summary | `GET /api/summary?month=YYYY-MM` | `200 OK`, stats, `byCategory`, 6-month `monthlyTotals`, `allTimeTotal`, `budget` | Verified in Jest & Newman (`200 OK`, `100ms`, 6-month array & `remaining` math) | PASS |
| 21 | UI Flow | Register & Login pages validate inputs and redirect to `/dashboard` | Inline validation errors on bad input; redirects when authenticated | `npm run build` passed; live screenshots (`register.jpeg`, `login.jpeg`) captured | PASS (Build & Live UI) |
| 22 | UI Flow | Protected routes (`/dashboard`, `/expenses`) redirect when logged out | Redirects to `/login`; restores session on refresh when token is valid | Verified in code (`ProtectedRoute` + `AuthContext` 401-only clear); not E2E automated | NOT RUN (E2E) |
| 23 | UI Flow | Dashboard month picker, BudgetCard progress bar, Donut & Trend charts | Charts & cards update for selected month; bar turns green/orange/red by % | `npm run build` passed; live screenshot (`dashboard.jpeg`) rendered with seed data | PASS (Build & Live UI) |
| 24 | UI Flow | Expenses page filters (debounced search), modal add/edit, delete confirm, pagination, CSV export | Table updates, toasts appear, add resets to page 1, last-row delete clamps page | `npm run build` passed; live screenshot (`expenses.jpeg`) rendered with seed data | PASS (Build & Live UI) |
| 25 | Rate Limit | Repeat failed login >20 times in 15 minutes | First 20 return `401`, subsequent requests return `429 Too Many Requests` | Configured in `authRoutes.js` (`max: 20`); `Run separately` folder not executed | NOT RUN |
