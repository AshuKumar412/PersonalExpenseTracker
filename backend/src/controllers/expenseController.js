const mongoose = require('mongoose');
const Expense = require('../models/Expense');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Parse an ISO 8601 date (YYYY-MM-DD or full ISO timestamp) and reject calendar rollovers
function parseStrictIsoDate(value) {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  const isoMatch =
    /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(
      trimmed
    );
  if (!isoMatch) return null;

  const year = Number(isoMatch[1]);
  const month = Number(isoMatch[2]);
  const day = Number(isoMatch[3]);
  const utcCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() + 1 !== month ||
    utcCheck.getUTCDate() !== day
  ) {
    return null;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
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
    if (Number(body.amount.toFixed(2)) !== body.amount) {
      throw createHttpError(400, 'Amount must have at most 2 decimal places');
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
    const parsedDate = parseStrictIsoDate(body.date);
    if (!parsedDate) {
      throw createHttpError(400, 'Date must be a valid ISO date');
    }
    updates.date = parsedDate;
  }

  if (isUpdate && Object.keys(updates).length === 0) {
    throw createHttpError(400, 'Provide at least one field to update');
  }

  return updates;
}

// Escape special regex characters so user search input is treated as plain text
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_OPTIONS = {
  date_desc: { date: -1, createdAt: -1 },
  date_asc: { date: 1, createdAt: 1 },
  amount_desc: { amount: -1, date: -1 },
  amount_asc: { amount: 1, date: -1 },
};

// Build a user-scoped MongoDB filter from query params (category, search, from, to)
function buildExpenseFilter(userId, query) {
  const filter = { user: userId };

  if (query.category !== undefined && query.category !== '') {
    if (!Expense.CATEGORIES.includes(query.category)) {
      throw createHttpError(400, `Invalid category. Allowed values: ${Expense.CATEGORIES.join(', ')}`);
    }
    filter.category = query.category;
  }

  if (query.search !== undefined && String(query.search).trim() !== '') {
    const escaped = escapeRegex(String(query.search).trim());
    filter.title = { $regex: escaped, $options: 'i' };
  }

  if ((query.from !== undefined && query.from !== '') || (query.to !== undefined && query.to !== '')) {
    filter.date = {};
    if (query.from !== undefined && query.from !== '') {
      const fromDate = parseStrictIsoDate(query.from);
      if (!fromDate) {
        throw createHttpError(400, 'Invalid "from" ISO date');
      }
      filter.date.$gte = fromDate;
    }
    if (query.to !== undefined && query.to !== '') {
      const toDate = parseStrictIsoDate(query.to);
      if (!toDate) {
        throw createHttpError(400, 'Invalid "to" ISO date');
      }
      // Include the entire day when "to" is passed as YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(query.to).trim())) {
        toDate.setUTCHours(23, 59, 59, 999);
      }
      filter.date.$lte = toDate;
    }
  }

  return filter;
}

function buildSortOption(sortParam) {
  if (sortParam === undefined || sortParam === '') {
    return SORT_OPTIONS.date_desc;
  }
  if (!SORT_OPTIONS[sortParam]) {
    throw createHttpError(
      400,
      `Invalid sort option. Allowed values: ${Object.keys(SORT_OPTIONS).join(', ')}`
    );
  }
  return SORT_OPTIONS[sortParam];
}

// GET /api/expenses - list the logged-in user's expenses with filters, sorting, and pagination
async function getExpenses(req, res, next) {
  try {
    const filter = buildExpenseFilter(req.user._id, req.query);
    const sortOption = buildSortOption(req.query.sort);

    const page = req.query.page !== undefined && req.query.page !== '' ? Number(req.query.page) : 1;
    const rawLimit =
      req.query.limit !== undefined && req.query.limit !== '' ? Number(req.query.limit) : 10;

    if (!Number.isInteger(page) || page < 1) {
      throw createHttpError(400, 'Page must be a positive integer');
    }
    if (!Number.isInteger(rawLimit) || rawLimit < 1) {
      throw createHttpError(400, 'Limit must be a positive integer');
    }
    const limit = Math.min(rawLimit, 50);

    const [data, total] = await Promise.all([
      Expense.find(filter)
        .sort(sortOption)
        .skip((page - 1) * limit)
        .limit(limit),
      Expense.countDocuments(filter),
    ]);

    return res.status(200).json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
}

// Escape a value for CSV output
function csvCell(value) {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

// GET /api/expenses/export - download all matching user expenses as CSV
async function exportExpenses(req, res, next) {
  try {
    const filter = buildExpenseFilter(req.user._id, req.query);
    const sortOption = buildSortOption(req.query.sort);
    const expenses = await Expense.find(filter).sort(sortOption);

    const lines = ['Title,Amount,Category,Date'];
    for (const item of expenses) {
      const isoDate = item.date ? item.date.toISOString().slice(0, 10) : '';
      lines.push(
        [csvCell(item.title), csvCell(item.amount), csvCell(item.category), csvCell(isoDate)].join(
          ','
        )
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="expenses.csv"');
    return res.status(200).send(lines.join('\n'));
  } catch (error) {
    return next(error);
  }
}

// POST /api/expenses - validate and create a new expense for the logged-in user
async function createExpense(req, res, next) {
  try {
    const data = validateExpenseInput(req.body);
    const expense = await Expense.create({
      ...data,
      user: req.user._id,
    });
    return res.status(201).json(expense);
  } catch (error) {
    return next(error);
  }
}

// PUT /api/expenses/:id - update an expense only if it belongs to the logged-in user
async function updateExpense(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Invalid expense ID format');
    }

    const updates = validateExpenseInput(req.body, { isUpdate: true });
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    );

    if (!expense) {
      throw createHttpError(404, 'Expense not found');
    }

    return res.status(200).json(expense);
  } catch (error) {
    return next(error);
  }
}

// DELETE /api/expenses/:id - delete an expense only if it belongs to the logged-in user
async function deleteExpense(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      throw createHttpError(400, 'Invalid expense ID format');
    }

    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!expense) {
      throw createHttpError(404, 'Expense not found');
    }

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

// GET /api/summary?month=YYYY-MM - return monthly stats, category breakdown, 6-month trend, and budget
async function getSummary(req, res, next) {
  try {
    const monthParam = req.query.month || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)) {
      throw createHttpError(400, 'Month must be in YYYY-MM format');
    }

    const [yearStr, monthStr] = monthParam.split('-');
    const year = Number(yearStr);
    const monthNum = Number(monthStr);

    const monthStart = new Date(Date.UTC(year, monthNum - 1, 1));
    const monthEnd = new Date(Date.UTC(year, monthNum, 1));
    const sixMonthsStart = new Date(Date.UTC(year, monthNum - 6, 1));

    const [aggregated] = await Expense.aggregate([
      { $match: { user: req.user._id } },
      {
        $facet: {
          monthTotals: [
            { $match: { date: { $gte: monthStart, $lt: monthEnd } } },
            {
              $group: {
                _id: null,
                totalAmount: { $sum: '$amount' },
                expenseCount: { $sum: 1 },
              },
            },
          ],
          highestExpense: [
            { $match: { date: { $gte: monthStart, $lt: monthEnd } } },
            { $sort: { amount: -1, date: -1 } },
            { $limit: 1 },
            { $project: { _id: 0, title: 1, amount: 1 } },
          ],
          byCategory: [
            { $match: { date: { $gte: monthStart, $lt: monthEnd } } },
            {
              $group: {
                _id: '$category',
                total: { $sum: '$amount' },
                count: { $sum: 1 },
              },
            },
            { $project: { _id: 0, category: '$_id', total: 1, count: 1 } },
            { $sort: { total: -1 } },
          ],
          monthlyBuckets: [
            { $match: { date: { $gte: sixMonthsStart, $lt: monthEnd } } },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
                total: { $sum: '$amount' },
              },
            },
          ],
          allTime: [
            {
              $group: {
                _id: null,
                total: { $sum: '$amount' },
              },
            },
          ],
        },
      },
    ]);

    const monthStats = aggregated.monthTotals[0] || { totalAmount: 0, expenseCount: 0 };
    const totalAmount = Number(monthStats.totalAmount.toFixed(2));
    const expenseCount = monthStats.expenseCount;
    const averageAmount =
      expenseCount > 0 ? Number((totalAmount / expenseCount).toFixed(2)) : 0;
    const highestExpense = aggregated.highestExpense[0] || null;
    const allTimeTotal = Number(((aggregated.allTime[0] && aggregated.allTime[0].total) || 0).toFixed(2));

    // Build all 6 months in chronological order, filling missing months with 0
    const bucketMap = new Map(
      aggregated.monthlyBuckets.map((item) => [item._id, Number(item.total.toFixed(2))])
    );
    const monthlyTotals = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const d = new Date(Date.UTC(year, monthNum - 1 - offset, 1));
      const key = d.toISOString().slice(0, 7);
      monthlyTotals.push({ month: key, total: bucketMap.get(key) || 0 });
    }

    const monthlyBudget = req.user.monthlyBudget || 0;
    const spent = totalAmount;
    const remaining = Number((monthlyBudget - spent).toFixed(2));
    const percentUsed =
      monthlyBudget > 0 ? Number(((spent / monthlyBudget) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      month: monthParam,
      totalAmount,
      expenseCount,
      averageAmount,
      highestExpense,
      byCategory: aggregated.byCategory,
      monthlyTotals,
      allTimeTotal,
      budget: {
        monthlyBudget,
        spent,
        remaining,
        percentUsed,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getExpenses,
  exportExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
};
