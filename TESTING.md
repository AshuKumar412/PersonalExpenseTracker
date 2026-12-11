# Personal Expense Tracker — End-to-End Testing Checklist

Run the backend (`cd backend && npm run dev`) and frontend (`cd frontend && npm run dev`), or import `backend/postman/expense-tracker.postman_collection.json` + `backend/postman/expense-tracker.postman_environment.json` into Postman.

| # | Category | Test Case | Expected Result | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- |
| 1 | Auth | Register new user (`POST /api/auth/register`) | `201 Created`, returns `{ token, user }` without `password` | | |
| 2 | Auth | Register duplicate email | `409 Conflict`, `{ "message": "Email already registered" }` | | |
| 3 | Auth | Register weak password (<8 chars) or >72 bytes | `400 Bad Request` with validation message | | |
| 4 | Auth | Login valid credentials (`POST /api/auth/login`) | `200 OK`, returns `{ token, user }` and sets `token` | | |
| 5 | Auth | Login wrong password or unknown email | `401 Unauthorized`, `{ "message": "Invalid email or password" }` | | |
| 6 | Auth | `GET /api/auth/me` with valid token | `200 OK`, returns current user | | |
| 7 | Auth | `GET /api/auth/me` missing or invalid token | `401 Unauthorized` | | |
| 8 | Budget | `PUT /api/auth/budget` with valid number (`>= 0`) | `200 OK`, updates `monthlyBudget` | | |
| 9 | Budget | `PUT /api/auth/budget` negative or non-numeric | `400 Bad Request` | | |
| 10 | Ownership | User A `GET /api/expenses` excludes User B's expenses | `200 OK`, User A sees only own records | | |
| 11 | Ownership | User A `PUT` or `DELETE` on User B's expense ID | `404 Not Found` | | |
| 12 | Ownership | Unauthenticated `GET /api/expenses` or `/api/summary` | `401 Unauthorized` | | |
| 13 | Validation | `POST /api/expenses` missing/blank title | `400 Bad Request` | | |
| 14 | Validation | `POST /api/expenses` `<= 0` or `> 2` decimal amount | `400 Bad Request` | | |
| 15 | Validation | `POST /api/expenses` invalid category or `2026-02-30` / numeric date | `400 Bad Request` | | |
| 16 | Validation | `PUT`/`DELETE` malformed MongoDB ID vs nonexistent valid ID | `400 Bad Request` for malformed, `404 Not Found` for missing | | |
| 17 | Filters & Sort | `GET /api/expenses?search=...&category=Food&from=...&to=...&sort=amount_desc` | `200 OK`, matching records in descending amount order | | |
| 18 | Pagination | `GET /api/expenses?page=1&limit=2` | `200 OK`, `data.length <= 2` with `{ page, limit, total, totalPages }` | | |
| 19 | Export | `GET /api/expenses/export` with active filters | `200 OK`, `Content-Type: text/csv`, downloads matching rows | | |
| 20 | Summary | `GET /api/summary?month=YYYY-MM` | `200 OK`, stats, `byCategory`, 6-month `monthlyTotals`, `allTimeTotal`, `budget` | | |
| 21 | UI Flow | Register & Login pages validate inputs and redirect to `/dashboard` | Inline validation errors on bad input; redirects when authenticated | | |
| 22 | UI Flow | Protected routes (`/dashboard`, `/expenses`) redirect when logged out | Redirects to `/login`; restores session on refresh when token is valid | | |
| 23 | UI Flow | Dashboard month picker, BudgetCard progress bar, Donut & Trend charts | Charts & cards update for selected month; bar turns green/orange/red by % | | |
| 24 | UI Flow | Expenses page filters (debounced search), modal add/edit, delete confirm, pagination, CSV export | Table updates, toasts appear, add resets to page 1, last-row delete clamps page | | |
| 25 | Rate Limit | Repeat failed login >20 times in 15 minutes | First 20 return `401`, subsequent requests return `429 Too Many Requests` | | |
