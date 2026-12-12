# Postman Collection & Environment Guide

## 1. Import the Files into Postman

1. Open **Postman**.
2. Click **Import** (top left) and select both files from `backend/postman/`:
   - `expense-tracker.postman_collection.json`
   - `expense-tracker.postman_environment.json`
3. In the top-right environment dropdown, select **`Personal Expense Tracker - Local`**.
   - **Update `baseUrl` for your actual server:**
     - Local testing: keep `http://localhost:5000` (or match the `PORT` in `backend/.env`).
     - Deployed/remote testing: click **`Environments`** → **`Personal Expense Tracker - Local`** → set `baseUrl` (both **Initial** and **Current value**) to your deployed backend URL (for example, `https://your-api.onrender.com`, with **no trailing slash**) and click **Save**.
   - Leave `tokenA`, `tokenB`, `emailA`, `emailB`, `expenseId`, `expenseIdB`, and `createdCount` blank—they are populated automatically during the run (the collection variable `token` is also set automatically on User A register/login for protected requests).

---

## 2. Start the Backend Server

Ensure `backend/.env` has `MONGO_URI`, `PORT=5000`, `JWT_SECRET`, and `JWT_EXPIRES_IN=7d`, then start the server:

```powershell
cd backend
npm run dev
```

---

## 3. Run Order

Always run folders in this order (the pre-request and test scripts chain `emailA`, `emailB`, `tokenA`, `tokenB`, `expenseId`, and `expenseIdB` automatically):

1. **`0. Setup`** — Generates unique `emailA` and `emailB` with `Date.now()` so the suite can be re-run cleanly.
2. **`1. Auth`** — Registers User A & User B, tests duplicate/validation errors, logs in, and checks `/api/auth/me`.
3. **`2. Budget`** — Sets User A's `monthlyBudget` and tests invalid budget rejections.
4. **`3. Expenses CRUD (token A)`** — Creates `expenseId`, tests validation, search, category/date filters, sorting, pagination, update, and CSV export.
5. **`4. Ownership isolation`** — Creates `expenseIdB` as User B and verifies User A cannot read, update, or delete it (`404`).
6. **`5. Summary`** — Verifies monthly aggregation, 6-month trend array length (`6`), and `budget.remaining` math.
7. **`6. Cleanup`** — Deletes `expenseId` and `expenseIdB` and confirms removal.
8. **`Run separately`** — Kept last; run repeatedly (>20 times within 15 minutes) to trigger `429 Too Many Requests` on `/api/auth/login`.

---

## 4. Run via Postman Collection Runner

1. Click the **`Personal Expense Tracker API`** collection → **Run**.
2. Uncheck **`Run separately`** for normal runs (so you don't trigger the 20/15-min auth rate limit).
3. Verify **`Personal Expense Tracker - Local`** is selected in the environment dropdown, then click **Run Personal Expense Tracker API**.

---

## 5. Run via Newman (CLI)

From the project root:

```powershell
npx newman run backend/postman/expense-tracker.postman_collection.json -e backend/postman/expense-tracker.postman_environment.json --folder "0. Setup" --folder "1. Auth" --folder "2. Budget" --folder "3. Expenses CRUD (token A)" --folder "4. Ownership isolation" --folder "5. Summary" --folder "6. Cleanup"
```

Or to run all folders at once:

```powershell
npx newman run backend/postman/expense-tracker.postman_collection.json -e backend/postman/expense-tracker.postman_environment.json
```

To override `baseUrl` in Newman for a different port or deployed server:

```powershell
npx newman run backend/postman/expense-tracker.postman_collection.json -e backend/postman/expense-tracker.postman_environment.json --env-var "baseUrl=https://your-api.onrender.com"
```
