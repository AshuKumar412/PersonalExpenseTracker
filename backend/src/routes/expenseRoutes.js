const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  getExpenses,
  exportExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getSummary,
} = require('../controllers/expenseController');

const router = express.Router();

// Protect all expense and summary routes with JWT authentication
router.use(authMiddleware);

router.get('/expenses/export', exportExpenses);
router.get('/expenses', getExpenses);
router.post('/expenses', createExpense);
router.put('/expenses/:id', updateExpense);
router.delete('/expenses/:id', deleteExpense);

router.get('/summary', getSummary);

module.exports = router;
