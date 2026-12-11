const mongoose = require('mongoose');
const Expense = require('../models/Expense');

// Helper to create an Error with an HTTP status code
function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Validate expense input fields; when isUpdate is true, only validate provided fields
function validateExpenseInput(body, { isUpdate = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createHttpError(400, 'Request body must be a JSON object');
  }

  const updates = {};

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      throw createHttpError(400, 'Title is required and cannot be blank');
    }
    updates.title = body.title.trim();
  }

  if (!isUpdate || body.amount !== undefined) {
    if (typeof body.amount !== 'number' || !Number.isFinite(body.amount) || body.amount <= 0) {
      throw createHttpError(400, 'Amount must be a finite number greater than 0');
    }
    updates.amount = body.amount;
  }

  if (!isUpdate || body.category !== undefined) {
    if (typeof body.category !== 'string' || !Expense.CATEGORIES.includes(body.category)) {
      throw createHttpError(400, `Category must be one of: ${Expense.CATEGORIES.join(', ')}`);
    }
    updates.category = body.category;
  }

  if (!isUpdate || body.date !== undefined) {
    const parsedDate = new Date(body.date);
    if (
      body.date === undefined ||
      body.date === null ||
      body.date === '' ||
      typeof body.date === 'boolean' ||
      Number.isNaN(parsedDate.getTime())
    ) {
      throw createHttpError(400, 'Date must be a valid ISO date');
    }
    updates.date = parsedDate;
  }

  if (isUpdate && Object.keys(updates).length === 0) {
    throw createHttpError(400, 'Provide at least one field to update');
  }

  return updates;
}

// GET /api/expenses - list all expenses, newest date first, with optional category filter
async function getExpenses(req, res, next) {
  try {
    const filter = {};

    if (req.query.category !== undefined) {
      if (!Expense.CATEGORIES.includes(req.query.category)) {
        throw createHttpError(400, `Invalid category. Allowed values: ${Expense.CATEGORIES.join(', ')}`);
      }
      filter.category = req.query.category;
    }

    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    return res.status(200).json(expenses);
  } catch (error) {
    return next(error);
  }
}

// POST /api/expenses - validate and create a new expense
async function createExpense(req, res, next) {
  try {
    const data = validateExpenseInput(req.body);
    const expense = await Expense.create(data);
    return res.status(201).json(expense);
  } catch (error) {
    return next(error);
  }
}

// PUT /api/expenses/:id - validate and update an existing expense
async function updateExpense(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Invalid expense ID format');
    }

    const updates = validateExpenseInput(req.body, { isUpdate: true });
    const expense = await Expense.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!expense) {
      throw createHttpError(404, 'Expense not found');
    }

    return res.status(200).json(expense);
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/expenses/:id - delete an expense by ID
async function deleteExpense(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Invalid expense ID format');
    }

    const expense = await Expense.findByIdAndDelete(req.params.id);

    if (!expense) {
      throw createHttpError(404, 'Expense not found');
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

// GET /api/summary - return totalAmount and expenseCount for all expenses
async function getSummary(req, res, next) {
  try {
    const result = await Expense.aggregate([
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$amount' },
          expenseCount: { $sum: 1 },
        },
      },
    ]);

    const summary = result[0]
      ? { totalAmount: result[0].totalAmount, expenseCount: result[0].expenseCount }
      : { totalAmount: 0, expenseCount: 0 };

    return res.status(200).json(summary);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
};
