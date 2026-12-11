// Page navigation controls for paginated expense results
function Pagination({ pagination, onPageChange }) {
  const { page = 1, totalPages = 0, total = 0 } = pagination || {};

  if (total === 0) return null;

  return (
    <div className="pagination">
      <span className="muted-text">
        Page {page} of {Math.max(totalPages, 1)} ({total} total)
      </span>

      <div className="pagination-buttons">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default Pagination;
