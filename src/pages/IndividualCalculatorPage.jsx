import { useState } from 'react';
import { validateInputs, calculateAttendance, getAttendanceStatus } from '../utils/individualAttendance';
import { IconUser } from '../components/Icons';
import './IndividualCalculatorPage.css';

function IndividualCalculatorPage({ onBack }) {
  const [conducted, setConducted] = useState('');
  const [attended,  setAttended]  = useState('');

  const [conductedError, setConductedError] = useState(null);
  const [attendedError,  setAttendedError]  = useState(null);

  const [result, setResult] = useState(null); // { percentage, status }

  /* ── Handlers ── */
  function handleCalculate() {
    const { conductedError: cErr, attendedError: aErr } = validateInputs(conducted, attended);

    setConductedError(cErr);
    setAttendedError(aErr);

    if (cErr || aErr) {
      setResult(null);
      return;
    }

    const percentage = calculateAttendance(Number(conducted), Number(attended));
    const status     = getAttendanceStatus(percentage);
    setResult({ percentage, status });
  }

  function handleReset() {
    setConducted('');
    setAttended('');
    setConductedError(null);
    setAttendedError(null);
    setResult(null);
  }

  /* ── Helpers ── */
  function handleConductedChange(e) {
    setConducted(e.target.value);
    if (conductedError) setConductedError(null);
    if (result)         setResult(null);
  }

  function handleAttendedChange(e) {
    setAttended(e.target.value);
    if (attendedError) setAttendedError(null);
    if (result)        setResult(null);
  }

  return (
    <div className="iac-page">
      <div className="container">

        {/* ── Back link ── */}
        <button
          id="iac-back-btn"
          className="iac-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="iac-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* ── Page header ── */}
        <header className="iac-header">
          <div className="iac-header__icon" aria-hidden="true"><IconUser /></div>
          <div>
            <h1 className="iac-header__title">Individual Attendance</h1>
            <p className="iac-header__subtitle">
              Calculate attendance percentage for a single subject.
            </p>
          </div>
        </header>

        {/* ── Card ── */}
        <div className="iac-card">

          {/* ── Form ── */}
          <form
            className="iac-form"
            onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}
            noValidate
            aria-label="Individual attendance calculator form"
          >
            {/* Conducted */}
            <div className={`iac-field${conductedError ? ' iac-field--error' : ''}`}>
              <label htmlFor="iac-conducted" className="iac-field__label">
                Total Classes Conducted
              </label>
              <input
                id="iac-conducted"
                type="number"
                className="iac-field__input"
                value={conducted}
                onChange={handleConductedChange}
                min="1"
                step="1"
                placeholder="e.g. 18"
                aria-describedby={conductedError ? 'iac-conducted-error' : undefined}
                aria-invalid={conductedError ? 'true' : 'false'}
              />
              {conductedError && (
                <p id="iac-conducted-error" className="iac-field__error" role="alert">
                  {conductedError}
                </p>
              )}
            </div>

            {/* Attended */}
            <div className={`iac-field${attendedError ? ' iac-field--error' : ''}`}>
              <label htmlFor="iac-attended" className="iac-field__label">
                Total Classes Attended
              </label>
              <input
                id="iac-attended"
                type="number"
                className="iac-field__input"
                value={attended}
                onChange={handleAttendedChange}
                min="0"
                step="1"
                placeholder="e.g. 12"
                aria-describedby={attendedError ? 'iac-attended-error' : undefined}
                aria-invalid={attendedError ? 'true' : 'false'}
              />
              {attendedError && (
                <p id="iac-attended-error" className="iac-field__error" role="alert">
                  {attendedError}
                </p>
              )}
            </div>

            {/* Buttons */}
            <div className="iac-actions">
              <button
                id="iac-calculate-btn"
                type="submit"
                className="iac-btn iac-btn--primary"
              >
                Calculate
              </button>
              <button
                id="iac-reset-btn"
                type="button"
                className="iac-btn iac-btn--secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {/* ── Result ── */}
          {result && (
            <div
              className={`iac-result iac-result--${result.status.level}`}
              role="region"
              aria-live="polite"
              aria-label="Attendance result"
            >
              <div className="iac-result__percentage">
                {result.percentage}%
              </div>
              <div className="iac-result__status">
                {result.status.label}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default IndividualCalculatorPage;
