const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const Expense = require('../src/models/Expense');

describe('Expense Tracker API', () => {
  beforeAll(async () => {
    const testUri = process.env.TEST_MONGO_URI;
    if (!testUri) {
      throw new Error('TEST_MONGO_URI environment variable is required to run tests');
    }
    if (process.env.MONGO_URI && testUri.trim() === process.env.MONGO_URI.trim()) {
      throw new Error('TEST_MONGO_URI must point to a separate database from MONGO_URI');
    }
    await connectDB(testUri);
  });

  beforeEach(async () => {
    await Expense.deleteMany({});
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('POST /api/expenses', () => {
    test('creates a valid expense and trims the title', async () => {
      const response = await request(app)
        .post('/api/expenses')
        .send({
          title: '  Coffee  ',
          amount: 4.5,
          category: 'Food',
          date: '2026-05-10T00:00:00.000Z',
        });

      expect(response.status).toBe(201);
      expect(response.body._id).toBeDefined();
      expect(response.body.title).toBe('Coffee');
      expect(response.body.amount).toBe(4.5);
      expect(response.body.category).toBe('Food');
      expect(new Date(response.body.date).toISOString()).toBe('2026-05-10T00:00:00.000Z');
    });

    test('returns 400 when title is missing or blank', async () => {
      const missingRes = await request(app).post('/api/expenses').send({
        amount: 10,
        category: 'Food',
        date: '2026-05-10',
      });
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.message).toBeDefined();

      const blankRes = await request(app).post('/api/expenses').send({
        title: '   ',
        amount: 10,
        category: 'Food',
        date: '2026-05-10',
      });
      expect(blankRes.status).toBe(400);
      expect(blankRes.body.message).toBeDefined();
    });

    test('returns 400 when amount is non-positive or non-finite', async () => {
      const zeroRes = await request(app).post('/api/expenses').send({
        title: 'Bus ticket',
        amount: 0,
        category: 'Travel',
        date: '2026-05-10',
      });
      expect(zeroRes.status).toBe(400);
      expect(zeroRes.body.message).toBeDefined();

      const negativeRes = await request(app).post('/api/expenses').send({
        title: 'Bus ticket',
        amount: -5,
        category: 'Travel',
        date: '2026-05-10',
      });
      expect(negativeRes.status).toBe(400);
      expect(negativeRes.body.message).toBeDefined();

      const stringRes = await request(app).post('/api/expenses').send({
        title: 'Bus ticket',
        amount: 'twenty',
        category: 'Travel',
        date: '2026-05-10',
      });
      expect(stringRes.status).toBe(400);
      expect(stringRes.body.message).toBeDefined();
    });

    test('returns 400 when category is invalid', async () => {
      const response = await request(app).post('/api/expenses').send({
        title: 'Movie',
        amount: 15,
        category: 'Entertainment',
        date: '2026-05-10',
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBeDefined();
    });

    test('returns 400 when date is invalid', async () => {
      const response = await request(app).post('/api/expenses').send({
        title: 'Lunch',
        amount: 12,
        category: 'Food',
        date: 'not-a-valid-date',
      });

      expect(response.status).toBe(400);
      expect(response.body.message).toBeDefined();
    });

    test('returns 400 for malformed JSON body', async () => {
      const response = await request(app)
        .post('/api/expenses')
        .set('Content-Type', 'application/json')
        .send('{"title": "Broken JSON"');

      expect(response.status).toBe(400);
      expect(response.body.message).toBeDefined();
    });
  });

  describe('GET /api/expenses', () => {
    test('lists all expenses sorted by newest date first', async () => {
      await Expense.create([
        { title: 'Oldest', amount: 10, category: 'Food', date: new Date('2026-01-01') },
        { title: 'Newest', amount: 20, category: 'Bills', date: new Date('2026-03-01') },
        { title: 'Middle', amount: 15, category: 'Travel', date: new Date('2026-02-01') },
      ]);

      const response = await request(app).get('/api/expenses');

      expect(response.status).toBe(200);
      expect(response.body.map((item) => item.title)).toEqual(['Newest', 'Middle', 'Oldest']);
    });

    test('filters expenses by valid category and rejects invalid category', async () => {
      await Expense.create([
        { title: 'Lunch', amount: 12, category: 'Food', date: new Date('2026-03-01') },
        { title: 'Train', amount: 30, category: 'Travel', date: new Date('2026-03-02') },
      ]);

      const filteredRes = await request(app).get('/api/expenses?category=Food');
      expect(filteredRes.status).toBe(200);
      expect(filteredRes.body).toHaveLength(1);
      expect(filteredRes.body[0].title).toBe('Lunch');

      const invalidRes = await request(app).get('/api/expenses?category=InvalidCat');
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toBeDefined();
    });
  });

  describe('PUT /api/expenses/:id', () => {
    test('updates an existing expense and returns 200', async () => {
      const created = await Expense.create({
        title: 'Groceries',
        amount: 40,
        category: 'Food',
        date: new Date('2026-04-01'),
      });

      const response = await request(app)
        .put(`/api/expenses/${created._id}`)
        .send({
          title: 'Weekly Groceries',
          amount: 55,
          category: 'Shopping',
          date: '2026-04-02',
        });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Weekly Groceries');
      expect(response.body.amount).toBe(55);
      expect(response.body.category).toBe('Shopping');
    });

    test('returns 400 for invalid ID format and 404 for non-existent ID', async () => {
      const invalidRes = await request(app)
        .put('/api/expenses/not-a-valid-id')
        .send({ title: 'Updated' });
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toBeDefined();

      const missingId = new mongoose.Types.ObjectId();
      const missingRes = await request(app)
        .put(`/api/expenses/${missingId}`)
        .send({ title: 'Updated' });
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.message).toBeDefined();
    });
  });

  describe('DELETE /api/expenses/:id', () => {
    test('deletes an existing expense and returns 204 with no body', async () => {
      const created = await Expense.create({
        title: 'Internet Bill',
        amount: 60,
        category: 'Bills',
        date: new Date('2026-04-05'),
      });

      const response = await request(app).delete(`/api/expenses/${created._id}`);

      expect(response.status).toBe(204);
      expect(response.text).toBe('');

      const found = await Expense.findById(created._id);
      expect(found).toBeNull();
    });

    test('returns 400 for invalid ID format and 404 for non-existent ID', async () => {
      const invalidRes = await request(app).delete('/api/expenses/12345');
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.message).toBeDefined();

      const missingId = new mongoose.Types.ObjectId();
      const missingRes = await request(app).delete(`/api/expenses/${missingId}`);
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.message).toBeDefined();
    });
  });

  describe('GET /api/summary', () => {
    test('returns 0 totals when there are no expenses', async () => {
      const response = await request(app).get('/api/summary');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ totalAmount: 0, expenseCount: 0 });
    });

    test('returns totalAmount and expenseCount for all expenses', async () => {
      await Expense.create([
        { title: 'Dinner', amount: 25.5, category: 'Food', date: new Date('2026-05-01') },
        { title: 'Taxi', amount: 14.5, category: 'Travel', date: new Date('2026-05-02') },
        { title: 'Shoes', amount: 60, category: 'Shopping', date: new Date('2026-05-03') },
      ]);

      const response = await request(app).get('/api/summary');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ totalAmount: 100, expenseCount: 3 });
    });
  });
});
