# Personal Expense Tracker

I built this full stack app to track daily spending and stay within a monthly budget. Each person gets a private account with their own expenses, charts and CSV export. The backend runs on Express and MongoDB Atlas, and the frontend runs on React and Vite.

## Live demo

- GitHub: https://github.com/AshuKumar412/PersonalExpenseTracker
- Frontend (Vercel): https://personal-expense-tracker-nine-psi.vercel.app
- Backend health check (Render): https://personalexpensetracker-eap4.onrender.com/health
- Demo login: demo@gmail.com / demo1234 (sample data only)

The backend is on a free Render plan. It goes to sleep when idle and can take up to a minute to wake up on the first request.

## Why I built this

Most people do not notice where their money goes until the end of the month. I wanted a simple tool where I can log what I spend, check my budget, and look at a quick breakdown by category. Building it also let me practise the full MERN flow with login, input validation and a dashboard backed by MongoDB aggregation. I kept the scope small so I could understand every file and explain it clearly.

## Features

- Account signup, login, logout and session restore through /api/auth/me
- Each user only sees, edits and deletes their own expenses (other users get a 404)
- Add, edit and delete expenses with validation for title, positive amount (max 2 decimals), category and strict ISO date
- Monthly budget setting with a progress bar that turns green under 70%, orange from 70% to 100%, and red above 100%
- Dashboard with month picker, five stat cards, a category donut chart, a 6-month trend bar chart and a recent expenses list
- Search by title (debounced on the frontend and regex-escaped on the backend), category filter, from/to date range, sorting and pagination
- CSV download of all filtered expenses without pagination
- Rate limiting on login and register (20 requests per 15 minutes) plus helmet security headers

## Tech stack

- Backend packages: express, mongoose, dotenv, cors, bcryptjs, jsonwebtoken, helmet, express-rate-limit
- Backend test and dev tools: jest, supertest, nodemon
- Frontend packages: react, react-dom, react-router-dom, recharts
- Frontend build tools: vite, @vitejs/plugin-react
- Database: MongoDB Atlas

## How it works

Every protected request follows this path:

```text
React pages and components
  -> frontend/src/api.js (attaches Bearer token, handles 401 and timeout)
    -> Express in backend/src/app.js (helmet, CORS allowlist, JSON parser)
      -> authMiddleware.js (verifies JWT and sets req.user)
        -> controllers (authController.js or expenseController.js)
          -> Mongoose models (User.js or Expense.js)
            -> MongoDB Atlas
```

Folder tree from the repo:

```text
PersonalExpenseTracker/
  backend/
    postman/
      expense-tracker.postman_collection.json
      expense-tracker.postman_environment.json
      README.md
    scripts/
      seed.js
      verifyDb.js
    src/
      config/db.js
      controllers/
        authController.js
        expenseController.js
      middleware/
        authMiddleware.js
        errorHandler.js
      models/
        Expense.js
        User.js
      routes/
        authRoutes.js
        expenseRoutes.js
      app.js
      server.js
    tests/
      expenses.test.js
    .env.example
    package.json
  frontend/
    src/
      components/
        BudgetCard.jsx
        CategoryChart.jsx
        ExpenseModal.jsx
        ExpenseTable.jsx
        Filters.jsx
        Navbar.jsx
        Pagination.jsx
        ProtectedRoute.jsx
        StatCard.jsx
        Toast.jsx
        TrendChart.jsx
      context/AuthContext.jsx
      pages/
        Dashboard.jsx
        Expenses.jsx
        Login.jsx
        Register.jsx
      api.js
      App.jsx
      index.css
      main.jsx
    .env.example
    index.html
    package.json
    vercel.json
    vite.config.js
  docs/screenshots/
  CODE0_LOG.md
  TESTING.md
  README.md
```

## API endpoints

| Method | Path | Login required | What it does |
| --- | --- | --- | --- |
| GET | /health | No | Returns `{ "status": "ok" }` for the Render health check |
| POST | /api/auth/register | No (rate limited) | Creates a user and returns a JWT token and user object |
| POST | /api/auth/login | No (rate limited) | Checks email and password, returns a JWT token and user object |
| GET | /api/auth/me | Yes | Returns the logged-in user |
| PUT | /api/auth/budget | Yes | Updates monthlyBudget (0 or higher, max 2 decimals) |
| GET | /api/expenses | Yes | Lists user expenses with search, category, from, to, sort, page, limit |
| GET | /api/expenses/export | Yes | Downloads all matching user expenses as a CSV file |
| POST | /api/expenses | Yes | Validates and creates a new expense for the user |
| PUT | /api/expenses/:id | Yes | Updates an expense owned by the user |
| DELETE | /api/expenses/:id | Yes | Deletes an expense owned by the user (returns 204) |
| GET | /api/summary | Yes | Returns monthly totals, category breakdown, 6-month array, all-time total and budget stats |

## Setup and installation

Requires Node.js 22 or newer (listed in backend/package.json engines).

Backend setup:

```bash
cd backend
npm install
```

Copy backend/.env.example to backend/.env and fill in your values.

| Variable | Example placeholder |
| --- | --- |
| MONGO_URI | mongodb+srv://<USERNAME>:<PASSWORD>@<ACTUAL_CLUSTER_HOST>/expense_tracker?retryWrites=true&w=majority |
| TEST_MONGO_URI | mongodb+srv://<USERNAME>:<PASSWORD>@<ACTUAL_CLUSTER_HOST>/expense_tracker_test?retryWrites=true&w=majority |
| JWT_SECRET | your_long_random_secret_at_least_32_characters |
| JWT_EXPIRES_IN | 7d |
| CLIENT_URL | https://your-frontend.vercel.app,http://localhost:5173 |
| PORT | 5000 |
| NODE_ENV | development |

Frontend setup:

```bash
cd frontend
npm install
```

Optional for custom API URLs, copy frontend/.env.example to frontend/.env.

| Variable | Example placeholder |
| --- | --- |
| VITE_API_URL | https://your-backend.onrender.com |

## Running the app and scripts

From backend/:

```bash
npm run dev
npm start
npm test
npm run seed
npm run verify-db
node scripts/verifyDb.js --test
```

seed.js refuses to run when NODE_ENV is production. verifyDb.js is read-only and never prints connection strings or full password hashes.

From frontend/:

```bash
npm run dev
npm run build
npm run preview
```

## Testing

The Jest and Supertest suite in backend/tests/expenses.test.js uses TEST_MONGO_URI and refuses to run if it matches MONGO_URI. It covers /health, register, duplicate email (409), weak and over-72-byte passwords, login errors, /me auth checks, budget updates, ownership isolation, validation (including 2-decimal amounts, impossible calendar dates like 2026-02-30 and oversized JSON bodies), search, date range, sorting, pagination, CSV export and the summary aggregation.

For manual and CLI API testing, import both backend/postman/expense-tracker.postman_collection.json and backend/postman/expense-tracker.postman_environment.json into Postman, select the Personal Expense Tracker - Local environment, and run folders 0 through 6 in order. Run the "Run separately" folder last to check rate limiting. More details and recorded results are in TESTING.md and backend/postman/README.md.

## Deployment

I hosted MongoDB on Atlas, the backend on Render (root directory backend, build command npm install, start command npm start, health check path /health) and the frontend on Vercel (root directory frontend, build command npm run build, output directory dist). frontend/vercel.json rewrites all paths to index.html so page refreshes on /dashboard and /expenses work.

| Service | Env vars needed | Notes |
| --- | --- | --- |
| Render | MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, NODE_ENV | Set NODE_ENV to production and use a random 32+ char JWT_SECRET |
| Vercel | VITE_API_URL | Point it to the Render URL with no trailing slash |

A couple of real problems I ran into during setup and deployment:

- When pasting MONGO_URI in Render, it is easy to accidentally include the key name or extra suffix (earlier I had doubled .mongodb.net in my local .env). Only the connection string value should go in the box.
- CORS blocked the browser until I put the exact Vercel origin in CLIENT_URL on Render without a trailing slash.
- Earlier, running npm audit fix --force downgraded Jest and pulled in extra vulnerabilities, so I restored modern Jest and patched Mongoose individually.

## Screenshots

- Login page:
  ![Login page](docs/screenshots/login.jpeg)
- Register page:
  ![Register page](docs/screenshots/register.jpeg)
- Dashboard:
  ![Dashboard](docs/screenshots/dashboard.jpeg)
- Expenses page:
  ![Expenses page](docs/screenshots/expenses.jpeg)
- Postman API responses:
  ![POST create expense 201](docs/screenshots/post-create-201.jpeg)
  ![GET all expenses 200](docs/screenshots/get-all-200.jpeg)
  ![PUT update expense 200](docs/screenshots/put-update-200.jpeg)
  ![DELETE expense 204](docs/screenshots/delete-204.jpeg)
  ![HTTP 400 error response](docs/screenshots/error-400.jpeg)
  ![HTTP 404 error response](docs/screenshots/error-404.jpeg)
- MongoDB Atlas collection view:
  ![MongoDB Atlas Browse Collections](docs/screenshots/mongodb-atlas-collections.jpeg)

## Known limitations

- No password reset flow
- No email verification on signup
- No refresh tokens, just a single JWT that defaults to 7d expiry (JWT_EXPIRES_IN || '7d' in authController.js)
- The JWT is stored in localStorage instead of an httpOnly cookie
- Free Render hosting sleeps after inactivity, so the first request can take up to a minute

## Future improvements

- Move auth tokens to httpOnly cookies with refresh tokens
- Add password reset and email verification
- Support recurring expenses and custom user categories
- Add multi-currency formatting

## AI development experience

I used Code0 for planning, understanding and reviewing the code, and Antigravity for generating the first versions of the backend and frontend. After that, I read through the files, ran the tests and Postman checks, deployed the app and fixed the issues I ran into myself.

Code0 activities:

Activity 1: Fixing the GitHub Copilot CLI setup error.
- How it helped: Code0 showed an error saying GitHub Copilot CLI was not installed, which told me what was missing.
- What I checked myself: I installed it with npm, signed in, ran copilot --version to check it worked, and restarted VS Code.
- Outcome: Code0 started working in VS Code after the restart.

Activity 2: Implementation plan before coding.
- How it helped: It gave me a folder structure, schema design, API routes, validation rules and a testing plan. That kept the project from turning messy.
- What I checked myself: I read through the plan and dropped anything I could not explain simply. I made sure every route and field matched what I wanted to build.
- Outcome: I had a clear plan to follow and could build the backend and frontend step by step.

Activity 3: Backend request trace and bug review.
- How it helped: It pointed out a few edge cases I missed, like dates rolling over, body-parser errors becoming 500s, decimal precision on amounts and bcrypt cutting passwords at 72 bytes.
- What I checked myself: I added tests for 2026-02-30, numeric 0, 12.345 amounts, oversized JSON bodies and 73-byte passwords, then ran npm test against TEST_MONGO_URI and checked the routes in Postman.
- Outcome: All 13 backend Jest tests pass and the Postman checks returned the right status codes.

Activity 4: Frontend state and auth flow review.
- How it helped: It caught that /api/auth/me cleared my token on any error, old fetches could overwrite newer ones, pagination could get stuck on an empty page after delete, and the default date used UTC.
- What I checked myself: I walked through AuthContext.jsx, Dashboard.jsx and Expenses.jsx, checked the fixes, and ran npm run build in frontend/ to make sure nothing broke.
- Outcome: The frontend issues were fixed and npm run build passes cleanly.
