import { useEffect, useState } from 'react';
import { CATEGORIES } from '../api';

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Modal dialog for adding a new expense or editing an existing one
function ExpenseModal({ isOpen, editingExpense, onClose, onSave, isSaving, apiError }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(getTodayDate());
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (editingExpense) {
      setTitle(editingExpense.title || '');
      setAmount(String(editingExpense.amount ?? ''));
      setCategory(editingExpense.category || 'Food');
      setDate(editingExpense.date ? String(editingExpense.date).slice(0, 10) : getTodayDate());
    } else {
      setTitle('');
      setAmount('');
      setCategory('Food');
      setDate(getTodayDate());
    }
    setValidationError('');
  }, [isOpen, editingExpense]);

  if (!isOpen) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setValidationError('');

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Title is required and cannot be blank.');
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setValidationError('Amount must be a number greater than 0.');
      return;
    }

    if (Number(parsedAmount.toFixed(2)) !== parsedAmount) {
      setValidationError('Amount must have at most 2 decimal places.');
      return;
    }

    if (!CATEGORIES.includes(category)) {
      setValidationError('Please select a valid category.');
      return;
    }

    if (!date) {
      setValidationError('Please choose a valid date.');
      return;
    }

    await onSave({
      title: trimmedTitle,
      amount: parsedAmount,
      category,
      date,
    });
  }

  const displayedError = validationError || apiError;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="modal-title">{editingExpense ? 'Edit Expense' : 'Add Expense'}</h2>
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="modal-expense-title">Title</label>
            <input
              id="modal-expense-title"
              type="text"
              placeholder="e.g. Groceries"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isSaving}
            />
          </div>

          <div className="form-field">
            <label htmlFor="modal-expense-amount">Amount ($)</label>
            <input
              id="modal-expense-amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="e.g. 24.50"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isSaving}
            />
          </div>

          <div className="form-field">
            <label htmlFor="modal-expense-category">Category</label>
            <select
              id="modal-expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isSaving}
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="modal-expense-date">Date</label>
            <input
              id="modal-expense-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={isSaving}
            />
          </div>

          {displayedError && (
            <p className="error-message" role="alert">
              {displayedError}
            </p>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving...' : editingExpense ? 'Update Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ExpenseModal;
