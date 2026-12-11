import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_COLORS, createExpense, getExpenses, getSummary, updateBudget } from '../api';
import BudgetCard from '../components/BudgetCard';
import CategoryChart from '../components/CategoryChart';
import ExpenseModal from '../components/ExpenseModal';
import StatCard from '../components/StatCard';
import Toast from '../components/Toast';
import TrendChart from '../components/TrendChart';
import { useAuth } from '../context/AuthContext';

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function Dashboard() {
  const { setUser } = useAuth();
  const [month, setMonth] = useState(getCurrentMonth());
  const [summary, setSummary] = useState(null);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSavingBudget, setIsSavingBudget] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState(null);

  const loadDashboard = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError('');
      try {
        const [summaryData, recentData] = await Promise.all([
          getSummary(month, { signal }),
          getExpenses({ limit: 5, sort: 'date_desc' }, { signal }),
        ]);
        setSummary(summaryData);
        setRecentExpenses(recentData.data || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to load dashboard.');
      } finally {
        if (!signal || !signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [month]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  async function handleSaveBudget(monthlyBudget) {
    setIsSavingBudget(true);
    try {
      const res = await updateBudget(monthlyBudget);
      setUser(res.user);
      setToast({ type: 'success', message: 'Monthly budget updated.' });
      await loadDashboard();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to update budget.' });
      return false;
    } finally {
      setIsSavingBudget(false);
    }
  }

  async function handleAddFirstExpense(payload) {
    setIsSavingExpense(true);
    setModalError('');
    try {
      await createExpense(payload);
      setIsModalOpen(false);
      setToast({ type: 'success', message: 'Expense added.' });
      await loadDashboard();
    } catch (err) {
      setModalError(err.message || 'Failed to add expense.');
    } finally {
      setIsSavingExpense(false);
    }
  }

  return (
    <main className="page-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="subtitle">Monthly spending overview and category trends.</p>
        </div>

        <div className="month-picker">
          <label htmlFor="dashboard-month">Month:</label>
          <input
            id="dashboard-month"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="status-text">Loading dashboard...</p>
      ) : !summary ? (
        <div className="card empty-state">
          <p className="status-text">Could not load dashboard data.</p>
          <button type="button" className="btn btn-primary" onClick={() => loadDashboard()}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Total this month" value={`$${summary.totalAmount.toFixed(2)}`} />
            <StatCard label="Number of expenses" value={summary.expenseCount} />
            <StatCard label="Average" value={`$${summary.averageAmount.toFixed(2)}`} />
            <StatCard
              label="Highest expense"
              value={summary.highestExpense ? `$${summary.highestExpense.amount.toFixed(2)}` : '$0.00'}
              subtitle={summary.highestExpense ? summary.highestExpense.title : 'No expenses yet'}
            />
            <StatCard label="All-time total" value={`$${summary.allTimeTotal.toFixed(2)}`} />
          </div>

          <BudgetCard
            budget={summary.budget}
            onSaveBudget={handleSaveBudget}
            isSaving={isSavingBudget}
          />

          <div className="charts-grid">
            <CategoryChart data={summary.byCategory} />
            <TrendChart data={summary.monthlyTotals} />
          </div>

          <section className="card">
            <div className="card-header-row">
              <h2>Recent Expenses</h2>
              <Link to="/expenses" className="btn btn-secondary btn-sm">
                View All
              </Link>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="empty-state">
                <p className="status-text">You haven&apos;t added any expenses yet.</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsModalOpen(true)}
                >
                  Add your first expense
                </button>
              </div>
            ) : (
              <ul className="recent-list">
                {recentExpenses.map((item) => {
                  const badgeColor = CATEGORY_COLORS[item.category] || '#6b7280';
                  return (
                    <li key={item._id} className="recent-item">
                      <div>
                        <span className="font-medium">{item.title}</span>
                        <span
                          className="category-badge"
                          style={{ backgroundColor: `${badgeColor}1a`, color: badgeColor }}
                        >
                          {item.category}
                        </span>
                      </div>
                      <div className="recent-right">
                        <span className="muted-text">{String(item.date).slice(0, 10)}</span>
                        <strong className="recent-amount">${Number(item.amount).toFixed(2)}</strong>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <ExpenseModal
        isOpen={isModalOpen}
        editingExpense={null}
        onClose={() => {
          setIsModalOpen(false);
          setModalError('');
        }}
        onSave={handleAddFirstExpense}
        isSaving={isSavingExpense}
        apiError={modalError}
      />
    </main>
  );
}

export default Dashboard;
