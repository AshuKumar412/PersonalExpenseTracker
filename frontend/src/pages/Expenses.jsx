import { useCallback, useEffect, useState } from 'react';
import {
  createExpense,
  deleteExpense,
  exportExpensesCsv,
  getExpenses,
  updateExpense,
} from '../api';
import ExpenseModal from '../components/ExpenseModal';
import ExpenseTable from '../components/ExpenseTable';
import Filters from '../components/Filters';
import Pagination from '../components/Pagination';
import Toast from '../components/Toast';

const DEFAULT_FILTERS = {
  search: '',
  category: 'All',
  from: '',
  to: '',
  sort: 'date_desc',
  page: 1,
  limit: 10,
};

function Expenses() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState(null);

  // Debounce search input by 350ms before querying the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 350);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadExpenses = useCallback(
    async (signal) => {
      setIsLoading(true);
      setListError('');
      try {
        const result = await getExpenses(
          {
            search: debouncedSearch,
            category: filters.category,
            from: filters.from,
            to: filters.to,
            sort: filters.sort,
            page: filters.page,
            limit: filters.limit,
          },
          { signal }
        );
        setExpenses(result.data || []);
        setPagination(result.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
      } catch (err) {
        if (err.name === 'AbortError') return;
        setListError(err.message || 'Failed to load expenses.');
      } finally {
        if (!signal || !signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [debouncedSearch, filters.category, filters.from, filters.to, filters.sort, filters.page, filters.limit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadExpenses(controller.signal);
    return () => controller.abort();
  }, [loadExpenses]);

  function handleFilterChange(field, value) {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  async function handleSaveExpense(payload) {
    setIsSaving(true);
    setModalError('');
    try {
      if (editingExpense) {
        await updateExpense(editingExpense._id, payload);
        setToast({ type: 'success', message: 'Expense updated.' });
        setIsModalOpen(false);
        setEditingExpense(null);
        await loadExpenses();
      } else {
        await createExpense(payload);
        setToast({ type: 'success', message: 'Expense added.' });
        setIsModalOpen(false);
        setEditingExpense(null);
        // Jump to page 1 so the newly added expense is visible
        if (filters.page !== 1) {
          setFilters((prev) => ({ ...prev, page: 1 }));
        } else {
          await loadExpenses();
        }
      }
    } catch (err) {
      setModalError(err.message || 'Failed to save expense.');
      setToast({ type: 'error', message: err.message || 'Failed to save expense.' });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteExpense(id) {
    setDeletingId(id);
    try {
      await deleteExpense(id);
      setToast({ type: 'success', message: 'Expense deleted.' });
      // Step back one page if we just deleted the last remaining row on a page > 1
      if (expenses.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await loadExpenses();
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to delete expense.' });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleExportCsv() {
    setIsExporting(true);
    try {
      await exportExpensesCsv({
        search: debouncedSearch,
        category: filters.category,
        from: filters.from,
        to: filters.to,
        sort: filters.sort,
      });
      setToast({ type: 'success', message: 'CSV exported.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to export CSV.' });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <main className="page-container">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="page-header">
        <div>
          <h1>Expenses</h1>
          <p className="subtitle">Search, filter, export, and manage your expenses.</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
            disabled={isExporting}
          >
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingExpense(null);
              setModalError('');
              setIsModalOpen(true);
            }}
          >
            Add Expense
          </button>
        </div>
      </div>

      <Filters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      <ExpenseTable
        expenses={expenses}
        isLoading={isLoading}
        error={listError}
        onEdit={(expense) => {
          setEditingExpense(expense);
          setModalError('');
          setIsModalOpen(true);
        }}
        onDelete={handleDeleteExpense}
        deletingId={deletingId}
      />

      <Pagination
        pagination={pagination}
        onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
      />

      <ExpenseModal
        isOpen={isModalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
          setModalError('');
        }}
        onSave={handleSaveExpense}
        isSaving={isSaving}
        apiError={modalError}
      />
    </main>
  );
}

export default Expenses;
