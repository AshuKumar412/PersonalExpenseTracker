# Code0 Log

These are my notes on how I used Code0 while building the Personal Expense Tracker. I started with planning, ran into a setup error, and then used Code0 to review parts of the backend and frontend.

## Fixing the GitHub Copilot CLI setup error

- What I asked Code0: I did not even get to ask a project question at first because Code0 showed an error saying GitHub Copilot CLI was not installed.
- How it helped: The error told me what was missing so I could fix my setup.
- What I checked myself: I installed it with npm, signed in, ran copilot --version to check it worked, and restarted VS Code.
- What I changed: Nothing in the project folder. This was just a local tool fix.
- Outcome: Code0 started working in VS Code after the restart.

## Implementation plan before coding

- What I asked Code0: I asked for an implementation plan for the MERN expense tracker before any code was written.
- How it helped: It gave me a folder structure, schema design, API routes, validation rules and a testing plan. That kept the project from turning messy.
- What I checked myself: I read through the plan and dropped anything I could not explain simply. I made sure every route and field matched what I wanted to build.
- What I changed: The repo follows that layout across backend/src/models/Expense.js, backend/src/models/User.js, backend/src/routes/authRoutes.js, backend/src/routes/expenseRoutes.js and frontend/src/.
- Outcome: I had a clear plan to follow and could build the backend and frontend step by step.

## Backend request trace and bug review

- What I asked Code0: I asked Code0 to trace a request through the backend and review it for bugs.
- How it helped: It pointed out a few edge cases I missed, like dates rolling over, body-parser errors becoming 500s, decimal precision on amounts and bcrypt cutting passwords at 72 bytes.
- What I checked myself: I added tests for 2026-02-30, numeric 0, 12.345 amounts, oversized JSON bodies and 73-byte passwords, then ran npm test against TEST_MONGO_URI and checked the routes in Postman.
- What I changed: backend/src/controllers/expenseController.js uses parseStrictIsoDate and a 2-decimal check, backend/src/middleware/errorHandler.js handles entity.too.large and encoding.unsupported, and backend/src/controllers/authController.js rejects passwords over 72 UTF-8 bytes.
- Outcome: All 13 backend Jest tests pass and the Postman checks returned the right status codes.

## Frontend state and auth flow review

- What I asked Code0: I asked Code0 to review the React state flow and the auth flow in frontend/src/.
- How it helped: It caught that /api/auth/me cleared my token on any error, old fetches could overwrite newer ones, pagination could get stuck on an empty page after delete, and the default date used UTC.
- What I checked myself: I walked through AuthContext.jsx, Dashboard.jsx and Expenses.jsx, checked the fixes, and ran npm run build in frontend/ to make sure nothing broke.
- What I changed: frontend/src/api.js attaches err.status and passes an AbortController signal, frontend/src/context/AuthContext.jsx only clears the token on 401, frontend/src/pages/Dashboard.jsx and frontend/src/pages/Expenses.jsx abort old requests and fix pagination after add and delete, and frontend/src/components/ExpenseModal.jsx uses local date parts for today.
- Outcome: The frontend issues were fixed and npm run build passes cleanly.

## How I split the work

Antigravity wrote the first versions of the backend and frontend code. Code0 was for planning and reviewing before and after changes. I read through the files, ran npm test, npm run build and Postman checks, and handled the fixes and deployment myself.
