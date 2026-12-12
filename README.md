# Personal Expense Tracker (MERN)

A full-stack Personal Expense Tracker built with MongoDB, Express, React, and Node.js. Each user has a private account, a configurable monthly budget, interactive spending analytics, and full expense management with search, filtering, sorting, pagination, and CSV export.

---

## Why I Chose This Project

Most people don't know where their money goes until the month is over. I wanted to solve a problem I could relate to and that has a clear user workflow: record an expense, see where spending is going, and stay within a budget.

I chose it because it let me demonstrate the full MERN stack in a realistic way:
- Authentication and per-user data (JWT, bcrypt, ownership checks), so users never see each other's expenses
- Relational-style thinking in MongoDB (users and their expenses) with aggregation for the dashboard
- A clear request flow that I can explain end to end: `React -> Express -> middleware -> controller -> MongoDB`
- Validation and error handling that matter for money data (positive amounts, valid categories and dates)

I kept the scope focused. Instead of adding many unrelated features, I went deeper on correctness: tested auth, data isolation, validation and summaries, and documented the limitations honestly.

---

## Features

- **JWT Authentication:** User registration, login, session restoration (`/api/auth/me`), and per-user data isolation.
- **Monthly Budgets:** Set a monthly spending limit with a color-coded progress bar (green `< 70%`, orange `70–100%`, red `> 100%`) and remaining balance tracking.
- **Dashboard & Analytics:** Monthly stat cards (total, count, average, highest expense, all-time total), category donut chart, and 6-month spending trend bar chart.
- **Search, Filter, Sort & Pagination:** Debounced title search, category filter, `from`/`to` ISO date range, multi-option sorting, and paginated table view.
- **CSV Export:** Download all matching filtered expenses as `expenses.csv`.

---

## Tech Stack

- **Frontend:** React, Vite, React Router (`react-router-dom`), Recharts, plain CSS
- **Backend:** Node.js, Express, Mongoose, `dotenv`, `cors`
- **Security & Auth:** `jsonwebtoken` (JWT), `bcryptjs`, `helmet`, `express-rate-limit`
- **Database:** MongoDB Atlas
- **Testing:** Jest, Supertest, Postman / Newman

---

## Architecture

```text
React (Pages & Components)
  -> src/api.js (fetch wrapper + Bearer JWT + 401 redirect)
    -> Express (helmet, cors, express.json, rate limiter)
      -> authMiddleware (JWT verification -> req.user)
        -> Controllers (authController / expenseController)
          -> Mongoose Models (User / Expense)
            -> MongoDB Atlas
```

---

## Folder Structure

```text
PersonalExpenseTracker/
├── backend/
│   ├── postman/
│   │   ├── expense-tracker.postman_collection.json
│   │   ├── expense-tracker.postman_environment.json
│   │   └── README.md
│   ├── scripts/
│   │   ├── seed.js
│   │   └── verifyDb.js
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── expenseController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Expense.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   └── expenseRoutes.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── expenses.test.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BudgetCard.jsx
│   │   │   ├── CategoryChart.jsx
│   │   │   ├── ExpenseModal.jsx
│   │   │   ├── ExpenseTable.jsx
│   │   │   ├── Filters.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Pagination.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── Toast.jsx
│   │   │   └── TrendChart.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Expenses.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── docs/screenshots/
├── CODE0_LOG.md
├── TESTING.md
└── README.md
```

---

## Setup & Environment Variables

### 1. Backend (`backend/.env`)
Copy [backend/.env.example](backend/.env.example) to `backend/.env` and fill in your values:

```env
MONGO_URI=mongodb+srv://<USERNAME>:<PASSWORD>@<ACTUAL_CLUSTER_HOST>/expense_tracker?retryWrites=true&w=majority
TEST_MONGO_URI=mongodb+srv://<USERNAME>:<PASSWORD>@<ACTUAL_CLUSTER_HOST>/expense_tracker_test?retryWrites=true&w=majority
PORT=5000
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
```

### 2. Frontend (`frontend/.env`)
Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env` if you need a custom API URL:

```env
VITE_API_URL=http://localhost:5000
```

---

## Run & Test Commands

### Backend
```powershell
cd backend
npm install
npm run dev        # Start development server on PORT
npm start          # Start production server
npm test           # Run Jest + Supertest suite against TEST_MONGO_URI
npm run seed       # Seed demo@example.com (Demo@12345) with 42 sample expenses
npm run verify-db  # Read-only DB health check (add -- --test for TEST_MONGO_URI)
```

### Frontend
```powershell
cd frontend
npm install
npm run dev        # Start Vite dev server (http://localhost:5173)
npm run build      # Build production bundle
```

### Postman / Newman
```powershell
npx newman run backend/postman/expense-tracker.postman_collection.json -e backend/postman/expense-tracker.postman_environment.json --folder "0. Setup" --folder "1. Auth" --folder "2. Budget" --folder "3. Expenses CRUD (token A)" --folder "4. Ownership isolation" --folder "5. Summary" --folder "6. Cleanup"
```

---

## API Endpoints

| Method | Path | Auth Required | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | No (rate-limited) | Register a new user and return `{ token, user }` |
| `POST` | `/api/auth/login` | No (rate-limited) | Authenticate user and return `{ token, user }` |
| `GET` | `/api/auth/me` | Bearer JWT | Return the currently authenticated user |
| `PUT` | `/api/auth/budget` | Bearer JWT | Update `monthlyBudget` (`>= 0`, max 2 decimals) |
| `GET` | `/api/expenses` | Bearer JWT | List user's expenses (`search`, `category`, `from`, `to`, `sort`, `page`, `limit`) |
| `GET` | `/api/expenses/export` | Bearer JWT | Download user's filtered expenses as CSV |
| `POST` | `/api/expenses` | Bearer JWT | Create a new expense for the logged-in user |
| `PUT` | `/api/expenses/:id` | Bearer JWT | Update an expense owned by the logged-in user |
| `DELETE` | `/api/expenses/:id` | Bearer JWT | Delete an expense owned by the logged-in user |
| `GET` | `/api/summary` | Bearer JWT | Monthly stats, category breakdown, 6-month trend, all-time total, and budget |

---

## Screenshots

- **Login Page:**
  ![Login Page](docs/screenshots/login.jpeg)
- **Register Page:**
  ![Register Page](docs/screenshots/register.jpeg)
- **Dashboard (Stats, Budget & Charts):**
  ![Dashboard](docs/screenshots/dashboard.jpeg)
- **Expenses Page (Filters, Table & Modal):**
  ![Expenses Page](docs/screenshots/expenses.jpeg)
- **Postman API Evidence:**
  - ![POST create expense 201](docs/screenshots/post-create-201.jpeg)
  - ![GET all expenses 200](docs/screenshots/get-all-200.jpeg)
  - ![PUT update expense 200](docs/screenshots/put-update-200.jpeg)
  - ![DELETE expense 204](docs/screenshots/delete-204.jpeg)
  - ![HTTP 400 error response](docs/screenshots/error-400.jpeg)
  - ![HTTP 404 error response](docs/screenshots/error-404.jpeg)
- **MongoDB Atlas Browse Collections:**
  - ![MongoDB Atlas Browse Collections](docs/screenshots/mongodb-atlas-collections.jpeg)

---

## Deployment

### Architecture
```text
Vercel (React + Vite SPA) -> Render (Express API) -> MongoDB Atlas
```

### Live URLs (Placeholders)
- **Frontend (Vercel):** `https://your-frontend.vercel.app`
- **Backend (Render):** `https://your-backend.onrender.com`
- **Health Check:** `https://your-backend.onrender.com/health` (`{ "status": "ok" }`)
- **Demo Account (local development only):** `demo@example.com` / `Demo@12345` *(created by `npm run seed`; seeding is disabled when `NODE_ENV=production`)*

> **Note:** On Render's free tier, the backend spins down after inactivity and may take up to **60 seconds** to wake up on the first request.

### Environment Variables by Service

#### Render (Backend — Root Directory: `backend`, Build: `npm install`, Start: `npm start`)
| Variable | Description | Example / Placeholder |
| --- | --- | --- |
| `MONGO_URI` | MongoDB Atlas production connection string | `mongodb+srv://<USERNAME>:<PASSWORD>@<CLUSTER_HOST>/expense_tracker?retryWrites=true&w=majority` |
| `JWT_SECRET` | Random signing secret (min 32 chars in production) | `your_long_random_secret_at_least_32_characters` |
| `JWT_EXPIRES_IN` | JWT lifetime | `7d` |
| `CLIENT_URL` | Comma-separated allowed CORS origins | `https://your-frontend.vercel.app,http://localhost:5173` |
| `NODE_ENV` | Runtime environment | `production` |
| `PORT` | Assigned automatically by Render | `10000` |

#### Vercel (Frontend — Root Directory: `frontend`, Build: `npm run build`, Output: `dist`)
| Variable | Description | Example / Placeholder |
| --- | --- | --- |
| `VITE_API_URL` | Deployed Render backend base URL (no trailing slash) | `https://your-backend.onrender.com` |

#### MongoDB Atlas
- Create a database user with read/write access to `expense_tracker`.
- Prefer static outbound egress IPs or private networking/VPC peering in **Network Access**. Only use `0.0.0.0/0` as a **temporary, risky workaround** for dynamic free-tier IPs, and remove it once static IPs are configured.

### Deployment Troubleshooting

| Issue | Likely Cause | Fix |
| --- | --- | --- |
| **CORS error in browser** | Frontend URL missing or has trailing slash in `CLIENT_URL` | Set `CLIENT_URL=https://your-frontend.vercel.app` on Render (exact origin, no trailing `/`) and redeploy |
| **404 on page refresh (`/dashboard`, `/expenses`)** | Vercel missing SPA rewrite rule | Ensure `frontend/vercel.json` rewrites `/(.*)` to `/index.html` |
| **Atlas connection timeout** | Cluster IP allowlist blocks Render, or invalid `MONGO_URI` | Add Render's static egress IPs (or temporarily `0.0.0.0/0` only while testing) in Atlas Network Access and verify `MONGO_URI` |
| **401 redirect loops** | `JWT_SECRET` changed/missing or `VITE_API_URL` points to wrong host | Verify `JWT_SECRET` (>= 32 chars) on Render, `VITE_API_URL` on Vercel, and clear browser `localStorage` |

---

## Known Limitations

- No password reset / forgot-password email flow.
- No email verification on registration.
- No refresh tokens (uses a single JWT with `JWT_EXPIRES_IN`).
- JWT is stored in `localStorage` rather than `httpOnly` cookies.

---

## Future Improvements

- Add `httpOnly` cookie-based refresh tokens and token revocation.
- Add email verification and password reset flows.
- Add recurring expenses and custom user-defined categories.
- Add multi-currency support.

---

## AI Development Experience

- **Tools Used:** `[Add AI tools used during development]`
- **What Worked Well:** `[Add notes on code generation, debugging, and test automation]`
- **Challenges & Fixes:** `[Add notes on issues caught and resolved]`
- **Key Takeaways:** `[Add personal reflection on building and reviewing the MERN app]`
