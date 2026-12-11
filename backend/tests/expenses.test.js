const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const Expense = require('../src/models/Expense');
const User = require('../src/models/User');

jest.setTimeout(20000);

// Helper to create a user directly in the test DB and return a valid Bearer token
async function createUserAndToken(overrides = {}) {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const user = await User.create({
    name: overrides.name || 'Test User',
    email: overrides.email || `user_${unique}@example.com`,
    password: overrides.password || 'password123',
    monthlyBudget: overrides.monthlyBudget ?? 0,
  });
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { user, token };
}

describe('Personal Expense Tracker API (Auth + Expenses + Summary)', () => {
  beforeAll(async () => {
    const testUri = process.env.TEST_MONGO_URI;
    if (!testUri) {
      throw new Error('TEST_MONGO_URI environment variable is required to run tests');
    }
    if (process.env.MONGO_URI && testUri.trim() === process.env.MONGO_URI.trim()) {
      throw new Error('TEST_MONGO_URI must point to a separate database from MONGO_URI');
    }
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = 'test-jwt-secret-for-jest';
    }
    await connectDB(testUri);
  }, 20000);

  beforeEach(async () => {
    await Promise.all([Expense.deleteMany({}), User.deleteMany({})]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('Health check (/health)', () => {
    test('returns 200 { status: "ok" } without auth', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
    });
  });

  describe('Auth endpoints (/api/auth)', () => {
    test('registers a user, rejects duplicate email (409), and rejects weak password (400)', async () => {
      const okRes = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'strongpassword',
      });
      expect(okRes.status).toBe(201);
      expect(okRes.body.token).toBeDefined();
      expect(okRes.body.user.email).toBe('alice@example.com');
      expect(okRes.body.user.password).toBeUndefined();

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'strongpassword',
      });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.message).toBe('Email already registered');

      const weakRes = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'short',
      });
      expect(weakRes.status).toBe(400);
      expect(weakRes.body.message).toBeDefined();

      const tooLongRes = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'a'.repeat(73),
      });
      expect(tooLongRes.status).toBe(400);
      expect(tooLongRes.body.message).toBe('Password must not exceed 72 bytes');
    });

    test('logs in with valid credentials and returns 401 for wrong password or unknown email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'strongpassword',
      });

      const loginOk = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'strongpassword',
      });
      expect(loginOk.status).toBe(200);
      expect(loginOk.body.token).toBeDefined();
      expect(loginOk.body.user.password).toBeUndefined();

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrongpassword',
      });
      expect(wrongPass.status).toBe(401);
      expect(wrongPass.body.message).toBe('Invalid email or password');

      const wrongEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'strongpassword',
      });
      expect(wrongEmail.status).toBe(401);
      expect(wrongEmail.body.message).toBe('Invalid email or password');

      const tooLongLogin = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'a'.repeat(73),
      });
      expect(tooLongLogin.status).toBe(400);
      expect(tooLongLogin.body.message).toBe('Password must not exceed 72 bytes');
    });

    test('/api/auth/me requires a valid Bearer token', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);

      const { token } = await createUserAndToken({ name: 'Me User', email: 'me@example.com' });
      const okRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.user.email).toBe('me@example.com');
      expect(okRes.body.user.password).toBeUndefined();
    });

    test('PUT /api/auth/budget updates monthlyBudget and rejects invalid values', async () => {
      const { token } = await createUserAndToken();

      const okRes = await request(app)
        .put('/api/auth/budget')
        .set('Authorization', `Bearer ${token}`)
        .send({ monthlyBudget: 500 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.user.monthlyBudget).toBe(500);

      const negRes = await request(app)
        .put('/api/auth/budget')
        .set('Authorization', `Bearer ${token}`)
        .send({ monthlyBudget: -10 });
      expect(negRes.status).toBe(400);

      const strRes = await request(app)
        .put('/api/auth/budget')
        .set('Authorization', `Bearer ${token}`)
        .send({ monthlyBudget: 'five hundred' });
      expect(strRes.status).toBe(400);
    });
  });

  describe('Ownership isolation', () => {
    test('user A cannot see, update, or delete user B expenses', async () => {
      const userA = await createUserAndToken({ email: 'a@example.com' });
      const userB = await createUserAndToken({ email: 'b@example.com' });

      const expenseB = await Expense.create({
        user: userB.user._id,
        title: 'User B Expense',
        amount: 45,
        category: 'Shopping',
        date: new Date('2026-05-10'),
      });

      const listA = await request(app)
        .get('/api/expenses')
        .set('Authorization', `Bearer ${userA.token}`);
      expect(listA.status).toBe(200);
      expect(listA.body.data).toEqual([]);

      const updateA = await request(app)
        .put(`/api/expenses/${expenseB._id}`)
        .set('Authorization', `Bearer ${userA.token}`)
        .send({ title: 'Hijacked' });
      expect(updateA.status).toBe(404);

      const deleteA = await request(app)
        .delete(`/api/expenses/${expenseB._id}`)
        .set('Authorization', `Bearer ${userA.token}`);
      expect(deleteA.status).toBe(404);

      const stillThere = await Expense.findById(expenseB._id);
      expect(stillThere).not.toBeNull();
    });

    test('blocks unauthenticated access to expense and summary routes', async () => {
      const res1 = await request(app).get('/api/expenses');
      const res2 = await request(app).get('/api/summary');
      expect(res1.status).toBe(401);
      expect(res2.status).toBe(401);
    });
  });

  describe('Expenses CRUD, validation, filtering, sorting, pagination, export', () => {
    test('creates a valid expense and trims the title', async () => {
      const { token } = await createUserAndToken();

      const response = await request(app)
        .post('/api/expenses')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: '  Coffee  ',
          amount: 4.5,
          category: 'Food',
          date: '2026-05-10T00:00:00.000Z',
        });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Coffee');
      expect(response.body.amount).toBe(4.5);
    });

    test('rejects invalid title, amount, category, date, malformed JSON, and oversized body', async () => {
      const { token } = await createUserAndToken();
      const auth = { Authorization: `Bearer ${token}` };

      const badCases = [
        { amount: 10, category: 'Food', date: '2026-05-10' }, // missing title
        { title: '   ', amount: 10, category: 'Food', date: '2026-05-10' }, // blank title
        { title: 'Bus', amount: -5, category: 'Travel', date: '2026-05-10' }, // negative amount
        { title: 'Bus', amount: 12.345, category: 'Travel', date: '2026-05-10' }, // >2 decimals
        { title: 'Movie', amount: 15, category: 'InvalidCat', date: '2026-05-10' }, // bad category
        { title: 'Lunch', amount: 12, category: 'Food', date: 0 }, // numeric date
        { title: 'Lunch', amount: 12, category: 'Food', date: '2026-02-30' }, // rollover date
      ];

      for (const payload of badCases) {
        const res = await request(app).post('/api/expenses').set(auth).send(payload);
        expect(res.status).toBe(400);
        expect(res.body.message).toBeDefined();
      }

      const malformedRes = await request(app)
        .post('/api/expenses')
        .set(auth)
        .set('Content-Type', 'application/json')
        .send('{"title":"Broken"');
      expect(malformedRes.status).toBe(400);

      const bigRes = await request(app)
        .post('/api/expenses')
        .set(auth)
        .send({ title: 'x'.repeat(120 * 1024), amount: 10, category: 'Food', date: '2026-05-10' });
      expect(bigRes.status).toBe(413);
    });

    test('supports search, category, date range, sorting, and pagination', async () => {
      const { user, token } = await createUserAndToken();

      await Expense.create([
        { user: user._id, title: 'Coffee (Morning)', amount: 5, category: 'Food', date: new Date('2026-05-01') },
        { user: user._id, title: 'Coffee [Evening]', amount: 8, category: 'Food', date: new Date('2026-05-05') },
        { user: user._id, title: 'Train Ticket', amount: 30, category: 'Travel', date: new Date('2026-05-10') },
        { user: user._id, title: 'Electric Bill', amount: 60, category: 'Bills', date: new Date('2026-04-20') },
      ]);

      // Regex-safe search + amount_asc sort
      const searchRes = await request(app)
        .get('/api/expenses?search=Coffee (&sort=amount_asc')
        .set('Authorization', `Bearer ${token}`);
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data).toHaveLength(1);
      expect(searchRes.body.data[0].title).toBe('Coffee (Morning)');

      // Date range filter
      const rangeRes = await request(app)
        .get('/api/expenses?from=2026-05-01&to=2026-05-05&sort=amount_desc')
        .set('Authorization', `Bearer ${token}`);
      expect(rangeRes.status).toBe(200);
      expect(rangeRes.body.data.map((e) => e.amount)).toEqual([8, 5]);

      // Invalid date in query -> 400
      const badDateRes = await request(app)
        .get('/api/expenses?from=bad-date')
        .set('Authorization', `Bearer ${token}`);
      expect(badDateRes.status).toBe(400);

      // Pagination
      const pageRes = await request(app)
        .get('/api/expenses?page=2&limit=2&sort=date_desc')
        .set('Authorization', `Bearer ${token}`);
      expect(pageRes.status).toBe(200);
      expect(pageRes.body.data).toHaveLength(2);
      expect(pageRes.body.pagination).toEqual({
        page: 2,
        limit: 2,
        total: 4,
        totalPages: 2,
      });
    });

    test('exports matching expenses as CSV without pagination', async () => {
      const { user, token } = await createUserAndToken();

      await Expense.create([
        { user: user._id, title: 'Lunch', amount: 12.5, category: 'Food', date: new Date('2026-05-01') },
        { user: user._id, title: 'Flight', amount: 200, category: 'Travel', date: new Date('2026-05-02') },
      ]);

      const res = await request(app)
        .get('/api/expenses/export?category=Food')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('Title,Amount,Category,Date');
      expect(res.text).toContain('"Lunch","12.5","Food","2026-05-01"');
      expect(res.text).not.toContain('Flight');
    });

    test('updates and deletes own expense and returns 400/404 appropriately', async () => {
      const { user, token } = await createUserAndToken();
      const created = await Expense.create({
        user: user._id,
        title: 'Groceries',
        amount: 40,
        category: 'Food',
        date: new Date('2026-05-01'),
      });

      const putRes = await request(app)
        .put(`/api/expenses/${created._id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Groceries', amount: 55 });
      expect(putRes.status).toBe(200);
      expect(putRes.body.title).toBe('Updated Groceries');

      const badIdRes = await request(app)
        .delete('/api/expenses/not-a-valid-id')
        .set('Authorization', `Bearer ${token}`);
      expect(badIdRes.status).toBe(400);

      const missingIdRes = await request(app)
        .delete(`/api/expenses/${new mongoose.Types.ObjectId()}`)
        .set('Authorization', `Bearer ${token}`);
      expect(missingIdRes.status).toBe(404);

      const delRes = await request(app)
        .delete(`/api/expenses/${created._id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(delRes.status).toBe(204);
    });
  });

  describe('GET /api/summary', () => {
    test('returns monthly totals, category breakdown, 6-month trend, allTimeTotal, and budget', async () => {
      const { user, token } = await createUserAndToken({ monthlyBudget: 200 });

      await Expense.create([
        { user: user._id, title: 'Dinner', amount: 30, category: 'Food', date: new Date('2026-05-01') },
        { user: user._id, title: 'Groceries', amount: 70, category: 'Food', date: new Date('2026-05-10') },
        { user: user._id, title: 'Train', amount: 20, category: 'Travel', date: new Date('2026-05-15') },
        { user: user._id, title: 'March Bill', amount: 50, category: 'Bills', date: new Date('2026-03-10') },
      ]);

      const res = await request(app)
        .get('/api/summary?month=2026-05')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.month).toBe('2026-05');
      expect(res.body.totalAmount).toBe(120);
      expect(res.body.expenseCount).toBe(3);
      expect(res.body.averageAmount).toBe(40);
      expect(res.body.highestExpense).toEqual({ title: 'Groceries', amount: 70 });
      expect(res.body.byCategory).toEqual([
        { category: 'Food', total: 100, count: 2 },
        { category: 'Travel', total: 20, count: 1 },
      ]);
      expect(res.body.monthlyTotals).toHaveLength(6);
      expect(res.body.monthlyTotals).toEqual([
        { month: '2025-12', total: 0 },
        { month: '2026-01', total: 0 },
        { month: '2026-02', total: 0 },
        { month: '2026-03', total: 50 },
        { month: '2026-04', total: 0 },
        { month: '2026-05', total: 120 },
      ]);
      expect(res.body.allTimeTotal).toBe(170);
      expect(res.body.budget).toEqual({
        monthlyBudget: 200,
        spent: 120,
        remaining: 80,
        percentUsed: 60,
      });
    });
  });
});
