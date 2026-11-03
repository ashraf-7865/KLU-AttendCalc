import './ComingSoonModal.css';

function ComingSoonModal({ calculatorId, onClose }) {
  if (!calculatorId) return null;

  const LABELS = {
    individual: 'Individual Attendance',
    ltps: 'Overall / LTPS Attendance',
    future: 'Future Attendance',
    required: 'Required Attendance',
    bunk: 'Bunk Calculator',
  };

  const label = LABELS[calculatorId] || 'Calculator';

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-icon" aria-hidden="true">🚧</div>
        <h2 className="modal-title" id="modal-title">{label}</h2>
        <p className="modal-body">
          This calculator is coming soon. The UI is ready — functionality will be added shortly.
        </p>
        <button
          id="modal-close-btn"
          className="modal-close-btn"
          onClick={onClose}
          autoFocus
        >
          Got it
        </button>
      </div>
    </div>
  );
}

export default ComingSoonModal;
