import { useState } from 'react';
import {
  validateInputs,
  calculateFutureAttendance,
  getAttendanceStatus,
} from '../utils/futureAttendance';
import './FutureCalculatorPage.css';
import { IconCalendarTrend } from '../components/Icons';

function FutureCalculatorPage({ onBack }) {
  /* ── Form state ── */
  const [currentConducted, setCurrentConducted] = useState('');
  const [currentAttended,  setCurrentAttended]  = useState('');
  const [futureClasses,    setFutureClasses]    = useState('');
  const [futureAttended,   setFutureAttended]   = useState('');

  /* ── Validation error state ── */
  const [currentConductedError, setCurrentConductedError] = useState(null);
  const [currentAttendedError,  setCurrentAttendedError]  = useState(null);
  const [futureClassesError,    setFutureClassesError]    = useState(null);
  const [futureAttendedError,   setFutureAttendedError]   = useState(null);

  /* ── Result state ── */
  const [result, setResult] = useState(null); // { percentage, status }

  /* ── Calculate handler ── */
  function handleCalculate() {
    const {
      currentConductedError: ccErr,
      currentAttendedError:  caErr,
      futureClassesError:    fcErr,
      futureAttendedError:   faErr,
    } = validateInputs(currentConducted, currentAttended, futureClasses, futureAttended);

    setCurrentConductedError(ccErr);
    setCurrentAttendedError(caErr);
    setFutureClassesError(fcErr);
    setFutureAttendedError(faErr);

    if (ccErr || caErr || fcErr || faErr) {
      setResult(null);
      return;
    }

    const percentage = calculateFutureAttendance(
      Number(currentConducted),
      Number(currentAttended),
      Number(futureClasses),
      Number(futureAttended),
    );
    const status = getAttendanceStatus(percentage);
    setResult({ percentage, status });
  }

  /* ── Reset handler ── */
  function handleReset() {
    setCurrentConducted('');
    setCurrentAttended('');
    setFutureClasses('');
    setFutureAttended('');
    setCurrentConductedError(null);
    setCurrentAttendedError(null);
    setFutureClassesError(null);
    setFutureAttendedError(null);
    setResult(null);
  }

  /* ── Field change helpers — clear error + result on edit ── */
  function handleCurrentConductedChange(e) {
    setCurrentConducted(e.target.value);
    if (currentConductedError) setCurrentConductedError(null);
    if (result) setResult(null);
  }

  function handleCurrentAttendedChange(e) {
    setCurrentAttended(e.target.value);
    if (currentAttendedError) setCurrentAttendedError(null);
    if (result) setResult(null);
  }

  function handleFutureClassesChange(e) {
    setFutureClasses(e.target.value);
    if (futureClassesError) setFutureClassesError(null);
    if (result) setResult(null);
  }

  function handleFutureAttendedChange(e) {
    setFutureAttended(e.target.value);
    if (futureAttendedError) setFutureAttendedError(null);
    if (result) setResult(null);
  }

  return (
    <div className="fac-page">
      <div className="container">

        {/* Back button */}
        <button
          id="fac-back-btn"
          className="fac-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="fac-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* Page header */}
        <header className="fac-header">
          <div className="fac-header__icon" aria-hidden="true"><IconCalendarTrend /></div>
          <div>
            <h1 className="fac-header__title">Future Attendance</h1>
            <p className="fac-header__subtitle">
              Project your attendance after attending upcoming classes.
            </p>
          </div>
        </header>

        {/* Card */}
        <div className="fac-card">

          <form
            className="fac-form"
            onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}
            noValidate
            aria-label="Future attendance calculator form"
          >
            {/* Section: Current attendance */}
            <fieldset className="fac-fieldset">
              <legend className="fac-fieldset__legend">Current Attendance</legend>

              {/* Current Classes Conducted */}
              <div className={`fac-field${currentConductedError ? ' fac-field--error' : ''}`}>
                <label htmlFor="fac-current-conducted" className="fac-field__label">
                  Current Classes Conducted
                </label>
                <input
                  id="fac-current-conducted"
                  type="number"
                  className="fac-field__input"
                  value={currentConducted}
                  onChange={handleCurrentConductedChange}
                  min="1"
                  step="1"
                  placeholder="e.g. 18"
                  aria-describedby={currentConductedError ? 'fac-cc-error' : undefined}
                  aria-invalid={currentConductedError ? 'true' : 'false'}
                />
                {currentConductedError && (
                  <p id="fac-cc-error" className="fac-field__error" role="alert">
                    {currentConductedError}
                  </p>
                )}
              </div>

              {/* Current Classes Attended */}
              <div className={`fac-field${currentAttendedError ? ' fac-field--error' : ''}`}>
                <label htmlFor="fac-current-attended" className="fac-field__label">
                  Current Classes Attended
                </label>
                <input
                  id="fac-current-attended"
                  type="number"
                  className="fac-field__input"
                  value={currentAttended}
                  onChange={handleCurrentAttendedChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 12"
                  aria-describedby={currentAttendedError ? 'fac-ca-error' : undefined}
                  aria-invalid={currentAttendedError ? 'true' : 'false'}
                />
                {currentAttendedError && (
                  <p id="fac-ca-error" className="fac-field__error" role="alert">
                    {currentAttendedError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Section: Future classes */}
            <fieldset className="fac-fieldset">
              <legend className="fac-fieldset__legend">Upcoming Classes</legend>

              {/* Future Classes */}
              <div className={`fac-field${futureClassesError ? ' fac-field--error' : ''}`}>
                <label htmlFor="fac-future-classes" className="fac-field__label">
                  Future Classes
                </label>
                <input
                  id="fac-future-classes"
                  type="number"
                  className="fac-field__input"
                  value={futureClasses}
                  onChange={handleFutureClassesChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 5"
                  aria-describedby={futureClassesError ? 'fac-fc-error' : undefined}
                  aria-invalid={futureClassesError ? 'true' : 'false'}
                />
                {futureClassesError && (
                  <p id="fac-fc-error" className="fac-field__error" role="alert">
                    {futureClassesError}
                  </p>
                )}
              </div>

              {/* Future Classes I Will Attend */}
              <div className={`fac-field${futureAttendedError ? ' fac-field--error' : ''}`}>
                <label htmlFor="fac-future-attended" className="fac-field__label">
                  Future Classes I Will Attend
                </label>
                <input
                  id="fac-future-attended"
                  type="number"
                  className="fac-field__input"
                  value={futureAttended}
                  onChange={handleFutureAttendedChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 5"
                  aria-describedby={futureAttendedError ? 'fac-fa-error' : undefined}
                  aria-invalid={futureAttendedError ? 'true' : 'false'}
                />
                {futureAttendedError && (
                  <p id="fac-fa-error" className="fac-field__error" role="alert">
                    {futureAttendedError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Buttons */}
            <div className="fac-actions">
              <button
                id="fac-calculate-btn"
                type="submit"
                className="fac-btn fac-btn--primary"
              >
                Calculate
              </button>
              <button
                id="fac-reset-btn"
                type="button"
                className="fac-btn fac-btn--secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {/* Result */}
          {result && (
            <div
              className={`fac-result fac-result--${result.status.level}`}
              role="region"
              aria-live="polite"
              aria-label="Future attendance result"
            >
              <div className="fac-result__label">Future Attendance</div>
              <div className="fac-result__percentage">
                {result.percentage}%
              </div>
              <div className="fac-result__status">
                {result.status.label}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default FutureCalculatorPage;
