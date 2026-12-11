import { CATEGORIES } from '../api';

// Filter controls for search, category, date range, and sorting
function Filters({ filters, onChange, onReset }) {
  return (
    <section className="card filters-card">
      <div className="filters-grid">
        <div className="form-field">
          <label htmlFor="filter-search">Search title</label>
          <input
            id="filter-search"
            type="text"
            placeholder="Search..."
            value={filters.search}
            onChange={(e) => onChange('search', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-category">Category</label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
          >
            <option value="All">All</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="filter-from">From</label>
          <input
            id="filter-from"
            type="date"
            value={filters.from}
            onChange={(e) => onChange('from', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-to">To</label>
          <input
            id="filter-to"
            type="date"
            value={filters.to}
            onChange={(e) => onChange('to', e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="filter-sort">Sort by</label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) => onChange('sort', e.target.value)}
          >
            <option value="date_desc">Date (Newest first)</option>
            <option value="date_asc">Date (Oldest first)</option>
            <option value="amount_desc">Amount (High to low)</option>
            <option value="amount_asc">Amount (Low to high)</option>
          </select>
        </div>

        <div className="filter-reset-wrap">
          <button type="button" className="btn btn-secondary" onClick={onReset}>
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}

export default Filters;
