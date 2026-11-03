import { useState } from 'react';
import {
  COMPONENT_CONFIG,
  COMPONENT_KEYS,
  validateAllComponents,
  hasNoErrors,
  calculateOverallAttendance,
  getAttendanceStatus,
} from '../utils/overallAttendance';
import './OverallCalculatorPage.css';
import { IconLayers } from '../components/Icons';

/* ── Initial state helpers ── */
const INITIAL_VALUES = Object.fromEntries(
  COMPONENT_KEYS.map((key) => [key, { conducted: '', attended: '' }]),
);

const INITIAL_ERRORS = Object.fromEntries(
  COMPONENT_KEYS.map((key) => [key, { conductedError: null, attendedError: null }]),
);

function OverallCalculatorPage({ onBack }) {
  /* Which components are selected */
  const [selected, setSelected] = useState([]);

  /* Input values keyed by component key */
  const [values, setValues] = useState(INITIAL_VALUES);

  /* Per-component validation errors */
  const [errors, setErrors] = useState(INITIAL_ERRORS);

  /* Whether the user tried to calculate with no selection */
  const [noSelectionError, setNoSelectionError] = useState(false);

  /* Calculation result */
  const [result, setResult] = useState(null); // { percentage, status }

  /* ── Toggle a component on/off ── */
  function handleToggle(key) {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
    /* Clear errors and result whenever selection changes */
    setNoSelectionError(false);
    setErrors(INITIAL_ERRORS);
    setResult(null);
  }

  /* ── Input change for a component field ── */
  function handleValueChange(key, field, raw) {
    setValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: raw },
    }));
    /* Clear only the relevant field error on change */
    setErrors((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [`${field}Error`]: null,
      },
    }));
    if (result) setResult(null);
  }

  /* ── Calculate ── */
  function handleCalculate() {
    /* Guard: at least one component must be selected */
    if (selected.length === 0) {
      setNoSelectionError(true);
      setResult(null);
      return;
    }
    setNoSelectionError(false);

    /* Only validate selected components */
    const orderedSelected = COMPONENT_KEYS.filter((k) => selected.includes(k));
    const newErrors = validateAllComponents(orderedSelected, values);

    /* Merge new errors into state (leave unselected components at null) */
    setErrors((prev) => ({ ...prev, ...newErrors }));

    if (!hasNoErrors(newErrors)) {
      setResult(null);
      return;
    }

    const percentage = calculateOverallAttendance(orderedSelected, values);
    const status     = getAttendanceStatus(percentage);
    setResult({ percentage, status });
  }

  /* ── Reset ── */
  function handleReset() {
    setSelected([]);
    setValues(INITIAL_VALUES);
    setErrors(INITIAL_ERRORS);
    setNoSelectionError(false);
    setResult(null);
  }

  /* Ordered selected keys (preserve L→T→P→S order regardless of click order) */
  const orderedSelected = COMPONENT_KEYS.filter((k) => selected.includes(k));

  return (
    <div className="oac-page">
      <div className="container">

        {/* ── Back link ── */}
        <button
          id="oac-back-btn"
          className="oac-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="oac-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* ── Page header ── */}
        <header className="oac-header">
          <div className="oac-header__icon" aria-hidden="true"><IconLayers /></div>
          <div>
            <h1 className="oac-header__title">Overall / LTPS Attendance</h1>
            <p className="oac-header__subtitle">
              Combine L, T, P, and S components to calculate your weighted overall attendance.
            </p>
          </div>
        </header>

        {/* ── Card ── */}
        <div className="oac-card">

          {/* ── Form ── */}
          <form
            className="oac-form"
            onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}
            noValidate
            aria-label="Overall LTPS attendance calculator form"
          >

            {/* ── Step 1: Component selection ── */}
            <div className="oac-component-selector">
              <p className="oac-section-heading">
                Step 1 — Select course components
              </p>

              <div className="oac-component-toggles" role="group" aria-label="Select course components">
                {COMPONENT_KEYS.map((key) => {
                  const isSelected = selected.includes(key);
                  return (
                    <button
                      key={key}
                      id={`oac-toggle-${key.toLowerCase()}`}
                      type="button"
                      className={`oac-toggle${isSelected ? ' oac-toggle--selected' : ''}`}
                      onClick={() => handleToggle(key)}
                      aria-pressed={isSelected}
                    >
                      <span className="oac-toggle__key">{key}</span>
                      {COMPONENT_CONFIG[key].label}
                    </button>
                  );
                })}
              </div>

              {noSelectionError && (
                <p className="oac-no-selection-error" role="alert">
                  Please select at least one course component.
                </p>
              )}
            </div>

            {/* ── Step 2: Per-component inputs ── */}
            {orderedSelected.length > 0 && (
              <div className="oac-components-area">
                <p className="oac-section-heading">
                  Step 2 — Enter class counts
                </p>

                {orderedSelected.map((key) => {
                  const { label } = COMPONENT_CONFIG[key];
                  const { conductedError, attendedError } = errors[key];
                  const vals = values[key];

                  return (
                    <div key={key} className="oac-component-block">
                      <div className="oac-component-block__title">
                        {label}
                        <span className="oac-component-block__badge">{key}</span>
                      </div>

                      <div className="oac-component-block__fields">
                        {/* Classes Conducted */}
                        <div className={`oac-field${conductedError ? ' oac-field--error' : ''}`}>
                          <label
                            htmlFor={`oac-conducted-${key.toLowerCase()}`}
                            className="oac-field__label"
                          >
                            Classes Conducted
                          </label>
                          <input
                            id={`oac-conducted-${key.toLowerCase()}`}
                            type="number"
                            className="oac-field__input"
                            value={vals.conducted}
                            onChange={(e) => handleValueChange(key, 'conducted', e.target.value)}
                            min="1"
                            step="1"
                            placeholder="e.g. 18"
                            aria-describedby={conductedError ? `oac-conducted-${key.toLowerCase()}-error` : undefined}
                            aria-invalid={conductedError ? 'true' : 'false'}
                          />
                          {conductedError && (
                            <p
                              id={`oac-conducted-${key.toLowerCase()}-error`}
                              className="oac-field__error"
                              role="alert"
                            >
                              {conductedError}
                            </p>
                          )}
                        </div>

                        {/* Classes Attended */}
                        <div className={`oac-field${attendedError ? ' oac-field--error' : ''}`}>
                          <label
                            htmlFor={`oac-attended-${key.toLowerCase()}`}
                            className="oac-field__label"
                          >
                            Classes Attended
                          </label>
                          <input
                            id={`oac-attended-${key.toLowerCase()}`}
                            type="number"
                            className="oac-field__input"
                            value={vals.attended}
                            onChange={(e) => handleValueChange(key, 'attended', e.target.value)}
                            min="0"
                            step="1"
                            placeholder="e.g. 12"
                            aria-describedby={attendedError ? `oac-attended-${key.toLowerCase()}-error` : undefined}
                            aria-invalid={attendedError ? 'true' : 'false'}
                          />
                          {attendedError && (
                            <p
                              id={`oac-attended-${key.toLowerCase()}-error`}
                              className="oac-field__error"
                              role="alert"
                            >
                              {attendedError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Buttons ── */}
            <div className="oac-actions">
              <button
                id="oac-calculate-btn"
                type="submit"
                className="oac-btn oac-btn--primary"
              >
                Calculate
              </button>
              <button
                id="oac-reset-btn"
                type="button"
                className="oac-btn oac-btn--secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {/* ── Result ── */}
          {result && (
            <div
              className={`oac-result oac-result--${result.status.level}`}
              role="region"
              aria-live="polite"
              aria-label="Overall attendance result"
            >
              <div className="oac-result__percentage">
                {result.percentage}%
              </div>
              <div className="oac-result__status">
                {result.status.label}
              </div>
            </div>
          )}

          {/* ── Disclaimer ── */}
          <p className="oac-disclaimer">
            <strong>Calculation note:</strong> This calculator uses component weights based on
            documented KLU credit allocation. KLU ERP attendance calculation behaviour may vary.
          </p>

        </div>
      </div>
    </div>
  );
}

export default OverallCalculatorPage;
