# Personal Expense Tracker - Testing Results

## Summary

- Jest + Supertest (npm test --prefix backend): 1 passed suite, 13 / 13 tests passed (100%) in 29.178 s against TEST_MONGO_URI.
- Newman Collection Run (Folders 0-6): 50 / 50 requests passed (100%), 167 / 167 assertions passed in 8.2 s (avg 95 ms, min 2 ms, max 597 ms).
- Frontend Production Build (npm run build --prefix frontend): Passed (671 modules transformed, 7.11 s).
- Not run in this pass: 1 request (Run separately - rate limit stress test >20 failed logins in 15 min).

| # | Source | Folder / Suite | Test Case / Request Name | Expected Status | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Jest | Health check (/health) | returns 200 { status: "ok" } without auth | 200 | 200 OK (441 ms, { status: "ok" }) | PASS |
| 2 | Postman | 0. Setup | GET Setup unique emails (401) | 401 | 401 Unauthorized (144 ms, 3/3 assertions) | PASS |
| 3 | Postman / Jest | 1. Auth | POST Register user A (201) | 201 | 201 Created (597 ms, token returned, no password, 4/4 assertions) | PASS |
| 4 | Postman | 1. Auth | POST Register user B (201) | 201 | 201 Created (287 ms, tokenB saved, 4/4 assertions) | PASS |
| 5 | Postman / Jest | 1. Auth | POST Register duplicate email (409) | 409 | 409 Conflict (81 ms, Email already registered, 3/3 assertions) | PASS |
| 6 | Postman / Jest | 1. Auth | POST Register weak password (400) | 400 | 400 Bad Request (5 ms, 3/3 assertions) | PASS |
| 7 | Jest | Auth endpoints | rejects 73-byte password on register and login | 400 | 400 Bad Request (Password must not exceed 72 bytes) | PASS |
| 8 | Postman | 1. Auth | POST Register invalid email (400) | 400 | 400 Bad Request (70 ms, 3/3 assertions) | PASS |
| 9 | Postman | 1. Auth | POST Register missing name (400) | 400 | 400 Bad Request (6 ms, 3/3 assertions) | PASS |
| 10 | Postman / Jest | 1. Auth | POST Login user A (200) | 200 | 200 OK (185 ms, token returned, no password, 4/4 assertions) | PASS |
| 11 | Postman / Jest | 1. Auth | POST Login wrong password (401) | 401 | 401 Unauthorized (164 ms, Invalid email or password, 4/4 assertions) | PASS |
| 12 | Postman / Jest | 1. Auth | POST Login unknown email (401) | 401 | 401 Unauthorized (68 ms, matches wrong-password message, 4/4 assertions) | PASS |
| 13 | Postman / Jest | 1. Auth | GET /me with token (200) | 200 | 200 OK (67 ms, email matches User A, 4/4 assertions) | PASS |
| 14 | Postman / Jest | 1. Auth | GET /me without token (401) | 401 | 401 Unauthorized (4 ms, 3/3 assertions) | PASS |
| 15 | Postman / Jest | 1. Auth | GET /me with malformed token (401) | 401 | 401 Unauthorized (4 ms, 3/3 assertions) | PASS |
| 16 | Postman / Jest | 2. Budget | PUT Budget valid (200) | 200 | 200 OK (129 ms, monthlyBudget updated to 500, 4/4 assertions) | PASS |
| 17 | Postman / Jest | 2. Budget | PUT Budget negative (400) | 400 | 400 Bad Request (58 ms, 3/3 assertions) | PASS |
| 18 | Postman / Jest | 2. Budget | PUT Budget non-numeric (400) | 400 | 400 Bad Request (55 ms, 3/3 assertions) | PASS |
| 19 | Postman / Jest | 3. Expenses CRUD (token A) | POST Valid expense (201) | 201 | 201 Created (116 ms, amount is number, expenseId saved, 4/4 assertions) | PASS |
| 20 | Postman / Jest | 3. Expenses CRUD (token A) | POST Missing title (400) | 400 | 400 Bad Request (45 ms, 3/3 assertions) | PASS |
| 21 | Postman / Jest | 3. Expenses CRUD (token A) | POST Blank title (400) | 400 | 400 Bad Request (44 ms, 3/3 assertions) | PASS |
| 22 | Postman / Jest | 3. Expenses CRUD (token A) | POST Negative amount (400) | 400 | 400 Bad Request (64 ms, 3/3 assertions) | PASS |
| 23 | Postman | 3. Expenses CRUD (token A) | POST Zero amount (400) | 400 | 400 Bad Request (51 ms, 3/3 assertions) | PASS |
| 24 | Jest | Expenses CRUD | rejects amount with more than 2 decimals (12.345) | 400 | 400 Bad Request (verified in Jest) | PASS |
| 25 | Postman / Jest | 3. Expenses CRUD (token A) | POST Invalid category (400) | 400 | 400 Bad Request (52 ms, 3/3 assertions) | PASS |
| 26 | Postman / Jest | 3. Expenses CRUD (token A) | POST Invalid date (400) | 400 | 400 Bad Request (44 ms, 3/3 assertions) | PASS |
| 27 | Postman | 3. Expenses CRUD (token A) | POST Empty body (400) | 400 | 400 Bad Request (44 ms, 3/3 assertions) | PASS |
| 28 | Jest | Expenses CRUD | rejects malformed JSON body (400) and oversized body (413) | 400 / 413 | 400 and 413 (verified in Jest) | PASS |
| 29 | Postman / Jest | 3. Expenses CRUD (token A) | GET All expenses (200) | 200 | 200 OK (103 ms, contains expenseId & pagination, 4/4 assertions) | PASS |
| 30 | Postman / Jest | 3. Expenses CRUD (token A) | GET Search by title (200) | 200 | 200 OK (115 ms, matching expense returned, 4/4 assertions) | PASS |
| 31 | Postman | 3. Expenses CRUD (token A) | GET Filter category Food (200) | 200 | 200 OK (109 ms, every item has category Food, 4/4 assertions) | PASS |
| 32 | Postman | 3. Expenses CRUD (token A) | GET Invalid category (400) | 400 | 400 Bad Request (57 ms, 3/3 assertions) | PASS |
| 33 | Postman / Jest | 3. Expenses CRUD (token A) | GET Date range valid (200) | 200 | 200 OK (122 ms, 3/3 assertions) | PASS |
| 34 | Postman / Jest | 3. Expenses CRUD (token A) | GET Date range invalid (400) | 400 | 400 Bad Request (57 ms, 3/3 assertions) | PASS |
| 35 | Postman / Jest | 3. Expenses CRUD (token A) | GET Sort amount_desc (200) | 200 | 200 OK (108 ms, sorted descending, 4/4 assertions) | PASS |
| 36 | Postman / Jest | 3. Expenses CRUD (token A) | GET Pagination page=1&limit=2 (200) | 200 | 200 OK (108 ms, <=2 items & valid total, 4/4 assertions) | PASS |
| 37 | Postman / Jest | 3. Expenses CRUD (token A) | PUT Update valid expense (200) | 200 | 200 OK (112 ms, updated values persisted, 4/4 assertions) | PASS |
| 38 | Postman | 3. Expenses CRUD (token A) | PUT Invalid ID format (400) | 400 | 400 Bad Request (54 ms, 3/3 assertions) | PASS |
| 39 | Postman | 3. Expenses CRUD (token A) | PUT Nonexistent ID (404) | 404 | 404 Not Found (109 ms, 3/3 assertions) | PASS |
| 40 | Postman / Jest | 3. Expenses CRUD (token A) | GET Export CSV (200) | 200 | 200 OK (105 ms, Content-Type contains text/csv, 3/3 assertions) | PASS |
| 41 | Postman / Jest | 4. Ownership isolation | POST Expense as user B (201) | 201 | 201 Created (112 ms, expenseIdB saved, 3/3 assertions) | PASS |
| 42 | Postman / Jest | 4. Ownership isolation | GET User A list excludes user B expense (200) | 200 | 200 OK (120 ms, expenseIdB excluded, 4/4 assertions) | PASS |
| 43 | Postman / Jest | 4. Ownership isolation | PUT User A updates user B expense (404) | 404 | 404 Not Found (118 ms, 3/3 assertions) | PASS |
| 44 | Postman / Jest | 4. Ownership isolation | DELETE User A deletes user B expense (404) | 404 | 404 Not Found (136 ms, 3/3 assertions) | PASS |
| 45 | Postman | 4. Ownership isolation | GET User B expenses list (200) | 200 | 200 OK (115 ms, contains expenseIdB only, 4/4 assertions) | PASS |
| 46 | Postman / Jest | 4. Ownership isolation | GET /api/expenses without token (401) | 401 | 401 Unauthorized (3 ms, 3/3 assertions) | PASS |
| 47 | Postman / Jest | 5. Summary | GET /api/summary (200) | 200 | 200 OK (100 ms, 6-month array & remaining math ok, 4/4 assertions) | PASS |
| 48 | Postman | 5. Summary | GET /api/summary?month=2025-01 (200) | 200 | 200 OK (87 ms, 3/3 assertions) | PASS |
| 49 | Postman | 5. Summary | GET /api/summary?month=invalid (400) | 400 | 400 Bad Request (44 ms, 3/3 assertions) | PASS |
| 50 | Postman / Jest | 5. Summary | GET /api/summary without token (401) | 401 | 401 Unauthorized (2 ms, 3/3 assertions) | PASS |
| 51 | Postman / Jest | 6. Cleanup | DELETE expenseId (204) | 204 | 204 No Content (89 ms, empty body, 3/3 assertions) | PASS |
| 52 | Postman / Jest | 6. Cleanup | DELETE same expenseId again (404) | 404 | 404 Not Found (99 ms, 3/3 assertions) | PASS |
| 53 | Postman | 6. Cleanup | DELETE expenseIdB as user B (204) | 204 | 204 No Content (89 ms, 2/2 assertions) | PASS |
| 54 | Postman | 6. Cleanup | GET /api/expenses as user A confirms deleted (200) | 200 | 200 OK (97 ms, expenseId is gone, 4/4 assertions) | PASS |
| 55 | Postman | Run separately | POST Login wrong password - repeated for rate limit (401) | 401 then 429 | Not executed in this run | NOT RUN |
