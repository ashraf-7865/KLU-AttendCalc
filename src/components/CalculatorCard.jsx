import './CalculatorCard.css';

function CalculatorCard({ icon, title, description, id, onOpen, ordinal }) {
  return (
    <article className="calc-card" aria-labelledby={`calc-card-title-${id}`}>
      <div className="calc-card__header">
        <div className="calc-card__title-row">
          <span className="calc-card__icon" aria-hidden="true">{icon}</span>
          <h2 className="calc-card__title" id={`calc-card-title-${id}`}>{title}</h2>
        </div>
        {ordinal && (
          <span className="calc-card__ordinal" aria-hidden="true">{ordinal}</span>
        )}
      </div>
      <div className="calc-card__divider" aria-hidden="true" />
      <p className="calc-card__description">{description}</p>
      <div className="calc-card__footer">
        <button
          id={`open-calc-${id}`}
          className="calc-card__btn"
          onClick={() => onOpen && onOpen(id)}
          aria-label={`Open ${title} calculator`}
        >
          Open Calculator
          <span className="calc-card__btn-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}

export default CalculatorCard;
