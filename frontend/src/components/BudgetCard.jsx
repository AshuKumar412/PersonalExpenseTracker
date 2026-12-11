import { useEffect, useState } from 'react';

// Displays monthly budget progress bar and an inline form to update the budget
function BudgetCard({ budget, onSaveBudget, isSaving }) {
  const [amountInput, setAmountInput] = useState(String(budget?.monthlyBudget ?? 0));
  const [error, setError] = useState('');

  useEffect(() => {
    setAmountInput(String(budget?.monthlyBudget ?? 0));
  }, [budget?.monthlyBudget]);

  const monthlyBudget = budget?.monthlyBudget || 0;
  const spent = budget?.spent || 0;
  const remaining = budget?.remaining ?? 0;
  const percentUsed = budget?.percentUsed || 0;

  let barColorClass = 'progress-green';
  if (percentUsed > 100) {
    barColorClass = 'progress-red';
  } else if (percentUsed >= 70) {
    barColorClass = 'progress-orange';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Budget must be 0 or greater.');
      return;
    }
    if (Number(parsed.toFixed(2)) !== parsed) {
      setError('Budget must have at most 2 decimal places.');
      return;
    }

    const ok = await onSaveBudget(parsed);
    if (!ok) {
      setError('Failed to update budget.');
    }
  }

  return (
    <section className="card budget-card">
      <div className="card-header-row">
        <div>
          <h2>Monthly Budget</h2>
          <p className="muted-text">
            {monthlyBudget > 0
              ? `$${spent.toFixed(2)} spent of $${monthlyBudget.toFixed(2)} (${percentUsed.toFixed(1)}%)`
              : 'Set a monthly budget to track your spending limit.'}
          </p>
        </div>
        {monthlyBudget > 0 && (
          <strong className={remaining < 0 ? 'text-danger' : 'text-success'}>
            {remaining < 0
              ? `$${Math.abs(remaining).toFixed(2)} over budget`
              : `$${remaining.toFixed(2)} remaining`}
          </strong>
        )}
      </div>

      {monthlyBudget > 0 && (
        <div className="progress-track" aria-label="Budget usage">
          <div
            className={`progress-fill ${barColorClass}`}
            style={{ width: `${Math.min(percentUsed, 100)}%` }}
          />
        </div>
      )}

      <form className="budget-form" onSubmit={handleSubmit}>
        <label htmlFor="monthly-budget-input">Set budget ($):</label>
        <input
          id="monthly-budget-input"
          type="number"
          step="0.01"
          min="0"
          value={amountInput}
          onChange={(e) => setAmountInput(e.target.value)}
          disabled={isSaving}
        />
        <button type="submit" className="btn btn-primary" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Budget'}
        </button>
      </form>

      {error && <p className="error-message">{error}</p>}
    </section>
  );
}

export default BudgetCard;
