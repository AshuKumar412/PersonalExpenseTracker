# Code0 Review & Fix Log

## 1. What Code0 Found

Code0 reviewed the `PersonalExpenseTracker` backend and identified three issues in priority order:

- **P1 — Date validation accepted invalid or non-ISO values (`backend/src/controllers/expenseController.js`):** `new Date(body.date)` accepted numeric values such as `0` (epoch), non-ISO strings like `"May 10, 2026"`, and impossible calendar dates like `"2026-02-30"` that silently rolled over into March.
- **P2 — Body-parser client errors could become `500` (`backend/src/middleware/errorHandler.js`):** The central error handler handled malformed JSON (`400`), but other `express.json()` / `body-parser` client errors such as `entity.too.large` (`413`) or `encoding.unsupported` (`415`) fell through to the generic `500` handler.
- **P3 — Monetary precision was unspecified (`backend/src/controllers/expenseController.js`, `backend/src/models/Expense.js`):** Any positive finite number was accepted without a currency decimal precision rule.

---

## 2. What Was Checked in Postman

- Executed all **17** requests in `backend/postman/expense-tracker.postman_collection.json` against `http://localhost:5000` (with `POST create expense - valid (201)` setting `expenseId` dynamically for `PUT` and `DELETE`):
  - **Valid requests:** `POST /api/expenses` (`201`), `GET /api/expenses` (`200`), `GET /api/expenses?category=Food` (`200`), `PUT /api/expenses/{{expenseId}}` (`200`), `DELETE /api/expenses/{{expenseId}}` (`204`), `GET /api/summary` (`200`).
  - **Error cases:** `GET` invalid query category (`400`), `POST` missing title / blank title / negative amount / zero amount / invalid category / invalid date (`400`), `PUT` & `DELETE` malformed ID (`400`), and `PUT` & `DELETE` nonexistent valid ID (`404`).
  - **Result:** `17 / 17` requests and assertions passed (`100%`), with Postman Desktop and MongoDB Atlas Browse Collections screenshots saved in `docs/screenshots/`.

---

## 3. What Was Changed

- **[backend/src/controllers/expenseController.js](backend/src/controllers/expenseController.js):**
  - **P1 fix:** Added `parseStrictIsoDate(value)` to require ISO 8601 strings (`YYYY-MM-DD` or `YYYY-MM-DDTHH:mm:ss(.sss)?(Z|±HH:MM)`) and validate the calendar year/month/day via `Date.UTC` so numeric values, non-ISO strings, and rollover dates like `2026-02-30` return `400`.
  - **P3 fix:** Added a 2-decimal-place currency precision check (`Number(body.amount.toFixed(2)) !== body.amount`) returning `400` (`"Amount must have at most 2 decimal places"`).
- **[backend/src/models/Expense.js](backend/src/models/Expense.js):**
  - **P3 fix:** Added the matching 2-decimal-place precision validator to the Mongoose `amount` field.
- **[backend/src/middleware/errorHandler.js](backend/src/middleware/errorHandler.js):**
  - **P2 fix:** Mapped `entity.too.large` to `413` (`"Request body is too large"`), `encoding.unsupported` to `415` (`"Unsupported content encoding"`), and any other `4xx` error with `err.statusCode || err.status` to its client status code instead of `500`.
- **[backend/tests/expenses.test.js](backend/tests/expenses.test.js):**
  - Added tests for `12.345` precision (`400`), numeric `0` / `"2026-02-30"` / `"May 10, 2026"` dates (`400`), and oversized JSON bodies (`413`).
  - Verified with `npm test` in `backend/`: **1 passed test suite, 15 / 15 tests passed**.

---

## 4. Second Code0 Review (Auth & Protected List)

### What Code0 Found
- **Medium — bcrypt passwords were not capped at 72 UTF-8 bytes (`backend/src/controllers/authController.js`):** `bcrypt` silently ignores bytes beyond 72, so passwords sharing the same 72-byte prefix could authenticate despite different suffixes.
- **Verified sound by Code0:** Expense queries are user-scoped, password hashes are excluded from responses, `JWT_SECRET` has no fallback, dashboard date ranges use UTC boundaries and include empty months as `0`, and `/export` is registered before `/:id`.

### What Was Checked & Changed
- Added `Buffer.byteLength(password, 'utf8') > 72` validation (`400` `"Password must not exceed 72 bytes"`) to both `register` and `login` in [backend/src/controllers/authController.js](backend/src/controllers/authController.js).
- Added 73-byte password rejection tests for both `/api/auth/register` and `/api/auth/login` in [backend/tests/expenses.test.js](backend/tests/expenses.test.js).
- Re-ran `npm test` in `backend/` to verify the updated auth and expense test suite.

---

## 5. Third Code0 Review (Frontend)

### What Code0 Found
- **P2 — Session restoration could discard a valid token (`frontend/src/context/AuthContext.jsx`):** Any error from `/api/auth/me` (including temporary network/server errors) cleared `localStorage` even after effect cleanup.
- **P2 — In-flight requests could overwrite newer results (`frontend/src/pages/Expenses.jsx`, `frontend/src/pages/Dashboard.jsx`):** Slow responses for older filters/months or unmounted pages were not cancelled or ignored.
- **P2 — Mutations could leave the list on an invalid or unhelpful page (`frontend/src/pages/Expenses.jsx`):** Adding on page > 1 kept the new item off-screen, and deleting the last row on a page > 1 could leave an empty page ("Page 2 of 1").
- **P3 — Default date used UTC (`frontend/src/components/ExpenseModal.jsx`):** `new Date().toISOString().slice(0, 10)` could default to the wrong local calendar day near midnight.

### What Was Changed
- **[frontend/src/api.js](frontend/src/api.js):** Attached `err.status = response.status` to thrown HTTP errors and added `AbortController` `signal` support to `getMe`, `getExpenses`, and `getSummary`.
- **[frontend/src/context/AuthContext.jsx](frontend/src/context/AuthContext.jsx):** Added `AbortController` cleanup and restricted `clearToken()` during `/me` session restoration to explicit `err.status === 401` responses while guarding against unmounted updates.
- **[frontend/src/pages/Dashboard.jsx](frontend/src/pages/Dashboard.jsx):** Passed `AbortController` signals into `loadDashboard`, ignored `AbortError`, and built `getCurrentMonth()` from local date components.
- **[frontend/src/pages/Expenses.jsx](frontend/src/pages/Expenses.jsx):** Passed `AbortController` signals into `loadExpenses`, reset to page `1` after creating an expense on a later page, and decremented `page` after deleting the last remaining row on a page > 1.
- **[frontend/src/components/ExpenseModal.jsx](frontend/src/components/ExpenseModal.jsx):** Updated `getTodayDate()` to build `YYYY-MM-DD` from local year/month/day components.
- Verified with `npm run build` in `frontend/` (passed cleanly).
