# Personal Expense Tracker — Testing Checklist

Every row below matches a real request in `backend/postman/expense-tracker.postman_collection.json` or a real Jest test in `backend/tests/expenses.test.js`. Fill in `Actual Result` and `Pass/Fail` after running your own tests.

| # | Source | Folder / Suite | Test Case / Request Name | Expected Status | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Jest | Health check (/health) | `returns 200 { status: "ok" } without auth` | `200` | | |
| 2 | Postman | 0. Setup | `GET Setup unique emails (401)` | `401` | | |
| 3 | Postman / Jest | 1. Auth | `POST Register user A (201)` | `201` | | |
| 4 | Postman | 1. Auth | `POST Register user B (201)` | `201` | | |
| 5 | Postman / Jest | 1. Auth | `POST Register duplicate email (409)` | `409` | | |
| 6 | Postman / Jest | 1. Auth | `POST Register weak password (400)` | `400` | | |
| 7 | Jest | Auth endpoints | `rejects 73-byte password on register and login` | `400` | | |
| 8 | Postman | 1. Auth | `POST Register invalid email (400)` | `400` | | |
| 9 | Postman | 1. Auth | `POST Register missing name (400)` | `400` | | |
| 10 | Postman / Jest | 1. Auth | `POST Login user A (200)` | `200` | | |
| 11 | Postman / Jest | 1. Auth | `POST Login wrong password (401)` | `401` | | |
| 12 | Postman / Jest | 1. Auth | `POST Login unknown email (401)` | `401` | | |
| 13 | Postman / Jest | 1. Auth | `GET /me with token (200)` | `200` | | |
| 14 | Postman / Jest | 1. Auth | `GET /me without token (401)` | `401` | | |
| 15 | Postman / Jest | 1. Auth | `GET /me with malformed token (401)` | `401` | | |
| 16 | Postman / Jest | 2. Budget | `PUT Budget valid (200)` | `200` | | |
| 17 | Postman / Jest | 2. Budget | `PUT Budget negative (400)` | `400` | | |
| 18 | Postman / Jest | 2. Budget | `PUT Budget non-numeric (400)` | `400` | | |
| 19 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Valid expense (201)` | `201` | | |
| 20 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Missing title (400)` | `400` | | |
| 21 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Blank title (400)` | `400` | | |
| 22 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Negative amount (400)` | `400` | | |
| 23 | Postman | 3. Expenses CRUD (token A) | `POST Zero amount (400)` | `400` | | |
| 24 | Jest | Expenses CRUD | `rejects amount with more than 2 decimals (12.345)` | `400` | | |
| 25 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Invalid category (400)` | `400` | | |
| 26 | Postman / Jest | 3. Expenses CRUD (token A) | `POST Invalid date (400)` | `400` | | |
| 27 | Postman | 3. Expenses CRUD (token A) | `POST Empty body (400)` | `400` | | |
| 28 | Jest | Expenses CRUD | `rejects malformed JSON body (400) and oversized body (413)` | `400` / `413` | | |
| 29 | Postman / Jest | 3. Expenses CRUD (token A) | `GET All expenses (200)` | `200` | | |
| 30 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Search by title (200)` | `200` | | |
| 31 | Postman | 3. Expenses CRUD (token A) | `GET Filter category Food (200)` | `200` | | |
| 32 | Postman | 3. Expenses CRUD (token A) | `GET Invalid category (400)` | `400` | | |
| 33 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Date range valid (200)` | `200` | | |
| 34 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Date range invalid (400)` | `400` | | |
| 35 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Sort amount_desc (200)` | `200` | | |
| 36 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Pagination page=1&limit=2 (200)` | `200` | | |
| 37 | Postman / Jest | 3. Expenses CRUD (token A) | `PUT Update valid expense (200)` | `200` | | |
| 38 | Postman | 3. Expenses CRUD (token A) | `PUT Invalid ID format (400)` | `400` | | |
| 39 | Postman | 3. Expenses CRUD (token A) | `PUT Nonexistent ID (404)` | `404` | | |
| 40 | Postman / Jest | 3. Expenses CRUD (token A) | `GET Export CSV (200)` | `200` | | |
| 41 | Postman / Jest | 4. Ownership isolation | `POST Expense as user B (201)` | `201` | | |
| 42 | Postman / Jest | 4. Ownership isolation | `GET User A list excludes user B expense (200)` | `200` | | |
| 43 | Postman / Jest | 4. Ownership isolation | `PUT User A updates user B expense (404)` | `404` | | |
| 44 | Postman / Jest | 4. Ownership isolation | `DELETE User A deletes user B expense (404)` | `404` | | |
| 45 | Postman | 4. Ownership isolation | `GET User B expenses list (200)` | `200` | | |
| 46 | Postman / Jest | 4. Ownership isolation | `GET /api/expenses without token (401)` | `401` | | |
| 47 | Postman / Jest | 5. Summary | `GET /api/summary (200)` | `200` | | |
| 48 | Postman | 5. Summary | `GET /api/summary?month=2025-01 (200)` | `200` | | |
| 49 | Postman | 5. Summary | `GET /api/summary?month=invalid (400)` | `400` | | |
| 50 | Postman / Jest | 5. Summary | `GET /api/summary without token (401)` | `401` | | |
| 51 | Postman / Jest | 6. Cleanup | `DELETE expenseId (204)` | `204` | | |
| 52 | Postman / Jest | 6. Cleanup | `DELETE same expenseId again (404)` | `404` | | |
| 53 | Postman | 6. Cleanup | `DELETE expenseIdB as user B (204)` | `204` | | |
| 54 | Postman | 6. Cleanup | `GET /api/expenses as user A confirms deleted (200)` | `200` | | |
| 55 | Postman | Run separately | `POST Login wrong password - repeated for rate limit (401)` | `401` then `429` | | |
