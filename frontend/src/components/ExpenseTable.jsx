import { CATEGORY_COLORS } from '../api';

// Responsive table of expenses with Edit and Delete actions
function ExpenseTable({ expenses, isLoading, error, onEdit, onDelete, deletingId }) {
  function handleDeleteClick(expense) {
    if (window.confirm(`Delete "${expense.title}" ($${Number(expense.amount).toFixed(2)})?`)) {
      onDelete(expense._id);
    }
  }

  return (
    <section className="card">
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="status-text">Loading expenses...</p>
      ) : expenses.length === 0 ? (
        <p className="status-text">No expenses match your current filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="expense-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => {
                const isDeleting = deletingId === expense._id;
                const badgeColor = CATEGORY_COLORS[expense.category] || '#6b7280';

                return (
                  <tr key={expense._id}>
                    <td className="font-medium">{expense.title}</td>
                    <td>
                      <span
                        className="category-badge"
                        style={{ backgroundColor: `${badgeColor}1a`, color: badgeColor }}
                      >
                        {expense.category}
                      </span>
                    </td>
                    <td>{expense.date ? String(expense.date).slice(0, 10) : ''}</td>
                    <td className="text-right font-medium">${Number(expense.amount).toFixed(2)}</td>
                    <td className="text-right">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(expense)}
                          disabled={isDeleting}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteClick(expense)}
                          disabled={isDeleting}
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default ExpenseTable;
