// Toast notification banner for success and error feedback
function Toast({ toast, onClose }) {
  if (!toast || !toast.message) return null;

  return (
    <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`} role="status">
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Dismiss notification">
        &times;
      </button>
    </div>
  );
}

export default Toast;
