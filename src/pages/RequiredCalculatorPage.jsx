import { useState } from 'react';
import {
  validateInputs,
  calculateRequired,
  formatPct,
} from '../utils/requiredAttendance';
import { ceilPctFromRatio } from '../utils/attendanceHelpers';
import './RequiredCalculatorPage.css';
import { IconTarget } from '../components/Icons';

function RequiredCalculatorPage({ onBack }) {
  /* ── Form state ── */
  const [conducted,       setConducted]       = useState('');
  const [attended,        setAttended]        = useState('');
  const [target,          setTarget]          = useState('');
  const [futureAvailable, setFutureAvailable] = useState('');

  /* ── Validation error state ── */
  const [conductedError,       setConductedError]       = useState(null);
  const [attendedError,        setAttendedError]        = useState(null);
  const [targetError,          setTargetError]          = useState(null);
  const [futureAvailableError, setFutureAvailableError] = useState(null);

  /* ── Result state ── */
  const [result, setResult] = useState(null);
  // result shape (mirrors calculateRequired return + currentPct):
  // { kind: 'already_achieved' }
  // { kind: 'achievable', required, finalPct, currentPct, target }
  // { kind: 'impossible',  maxPct, currentPct, target }

  /* ── Calculate handler ── */
  function handleCalculate() {
    const {
      conductedError:       cErr,
      attendedError:        aErr,
      targetError:          tErr,
      futureAvailableError: fErr,
    } = validateInputs(conducted, attended, target, futureAvailable);

    setConductedError(cErr);
    setAttendedError(aErr);
    setTargetError(tErr);
    setFutureAvailableError(fErr);

    if (cErr || aErr || tErr || fErr) {
      setResult(null);
      return;
    }

    const C = Number(conducted);
    const A = Number(attended);
    const T = Number(target);
    const F = futureAvailable.trim() === '' ? null : Number(futureAvailable);

    const currentPct = (A / C) * 100;
    const currentDisplayPct = ceilPctFromRatio(A, C);
    const raw = calculateRequired(C, A, T, F);

    setResult({ ...raw, currentPct, currentDisplayPct, target: T });
  }

  /* ── Reset handler ── */
  function handleReset() {
    setConducted('');
    setAttended('');
    setTarget('');
    setFutureAvailable('');
    setConductedError(null);
    setAttendedError(null);
    setTargetError(null);
    setFutureAvailableError(null);
    setResult(null);
  }

  /* ── Field change helpers — clear error + result on edit ── */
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

  function handleTargetChange(e) {
    setTarget(e.target.value);
    if (targetError) setTargetError(null);
    if (result)      setResult(null);
  }

  function handleFutureAvailableChange(e) {
    setFutureAvailable(e.target.value);
    if (futureAvailableError) setFutureAvailableError(null);
    if (result)               setResult(null);
  }

  /* ── Helpers for result rendering ── */
  function getPctTierClass(displayPct) {
    if (displayPct >= 85) return 'rac-result__stat--eligible';
    if (displayPct >= 75) return 'rac-result__stat--below85';
    return 'rac-result__stat--below75';
  }

  return (
    <div className="rac-page">
      <div className="container">

        {/* ── Back button ── */}
        <button
          id="rac-back-btn"
          className="rac-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="rac-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* ── Page header ── */}
        <header className="rac-header">
          <div className="rac-header__icon" aria-hidden="true"><IconTarget /></div>
          <div>
            <h1 className="rac-header__title">Required Attendance Calculator</h1>
            <p className="rac-header__subtitle">
              Find out how many consecutive classes you need to attend to reach your target attendance.
            </p>
          </div>
        </header>

        {/* ── Card ── */}
        <div className="rac-card">

          <form
            className="rac-form"
            onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}
            noValidate
            aria-label="Required attendance calculator form"
          >
            {/* Section: Current attendance */}
            <fieldset className="rac-fieldset">
              <legend className="rac-fieldset__legend">Current Attendance</legend>

              {/* Classes Conducted */}
              <div className={`rac-field${conductedError ? ' rac-field--error' : ''}`}>
                <label htmlFor="rac-conducted" className="rac-field__label">
                  Current Classes Conducted
                </label>
                <input
                  id="rac-conducted"
                  type="number"
                  className="rac-field__input"
                  value={conducted}
                  onChange={handleConductedChange}
                  min="1"
                  step="1"
                  placeholder="e.g. 50"
                  aria-describedby={conductedError ? 'rac-conducted-error' : undefined}
                  aria-invalid={conductedError ? 'true' : 'false'}
                />
                {conductedError && (
                  <p id="rac-conducted-error" className="rac-field__error" role="alert">
                    {conductedError}
                  </p>
                )}
              </div>

              {/* Classes Attended */}
              <div className={`rac-field${attendedError ? ' rac-field--error' : ''}`}>
                <label htmlFor="rac-attended" className="rac-field__label">
                  Current Classes Attended
                </label>
                <input
                  id="rac-attended"
                  type="number"
                  className="rac-field__input"
                  value={attended}
                  onChange={handleAttendedChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 36"
                  aria-describedby={attendedError ? 'rac-attended-error' : undefined}
                  aria-invalid={attendedError ? 'true' : 'false'}
                />
                {attendedError && (
                  <p id="rac-attended-error" className="rac-field__error" role="alert">
                    {attendedError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Section: Target */}
            <fieldset className="rac-fieldset">
              <legend className="rac-fieldset__legend">Target</legend>

              {/* Target % */}
              <div className={`rac-field${targetError ? ' rac-field--error' : ''}`}>
                <label htmlFor="rac-target" className="rac-field__label">
                  Target Attendance (%)
                </label>
                <input
                  id="rac-target"
                  type="number"
                  className="rac-field__input"
                  value={target}
                  onChange={handleTargetChange}
                  min="1"
                  max="100"
                  step="any"
                  placeholder="e.g. 75"
                  aria-describedby={targetError ? 'rac-target-error' : undefined}
                  aria-invalid={targetError ? 'true' : 'false'}
                />
                {targetError && (
                  <p id="rac-target-error" className="rac-field__error" role="alert">
                    {targetError}
                  </p>
                )}
              </div>

              {/* Future classes available (optional) */}
              <div className={`rac-field${futureAvailableError ? ' rac-field--error' : ''}`}>
                <label htmlFor="rac-future-available" className="rac-field__label">
                  Future Classes Available
                </label>
                <p className="rac-field__hint">Optional — leave blank for an unlimited calculation.</p>
                <input
                  id="rac-future-available"
                  type="number"
                  className="rac-field__input"
                  value={futureAvailable}
                  onChange={handleFutureAvailableChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 20"
                  aria-describedby={
                    futureAvailableError
                      ? 'rac-future-available-error'
                      : 'rac-future-available-hint'
                  }
                  aria-invalid={futureAvailableError ? 'true' : 'false'}
                />
                {futureAvailableError && (
                  <p id="rac-future-available-error" className="rac-field__error" role="alert">
                    {futureAvailableError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Buttons */}
            <div className="rac-actions">
              <button
                id="rac-calculate-btn"
                type="submit"
                className="rac-btn rac-btn--primary"
              >
                Calculate
              </button>
              <button
                id="rac-reset-btn"
                type="button"
                className="rac-btn rac-btn--secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {/* ── Result ── */}
          {result && result.kind === 'already_achieved' && (
            <div
              className="rac-result--achieved"
              role="region"
              aria-live="polite"
              aria-label="Required attendance result"
            >
              <div className="rac-result__icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div className="rac-result__headline">Target already achieved</div>
              <div className="rac-result__sub">
                Additional classes required: <strong>0</strong>. You do not need additional classes to reach this target.
              </div>
            </div>
          )}

          {result && result.kind === 'achievable' && (
            <div
              className="rac-result--achievable"
              role="region"
              aria-live="polite"
              aria-label="Required attendance result"
            >
              <div className="rac-result__stats">
                {/* Current attendance */}
                <div className="rac-result__stat">
                  <span className="rac-result__stat-label">Current Attendance</span>
                  <span className="rac-result__stat-value">
                    {result.currentDisplayPct}%
                  </span>
                </div>

                {/* Target */}
                <div className="rac-result__stat">
                  <span className="rac-result__stat-label">Target</span>
                  <span className="rac-result__stat-value">
                    {formatPct(result.target)}%
                  </span>
                </div>

                {/* Required classes */}
                <div className="rac-result__stat rac-result__stat--highlight">
                  <span className="rac-result__stat-label">Required Classes to Attend</span>
                  <span className="rac-result__stat-value">{result.required}</span>
                </div>

                {/* Attendance after */}
                <div className={`rac-result__stat ${getPctTierClass(result.displayFinalPct)}`}>
                  <span className="rac-result__stat-label">Attendance After Reaching Target</span>
                  <span className="rac-result__stat-value">
                    {result.displayFinalPct}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {result && result.kind === 'impossible' && (
            <div
              className="rac-result--impossible"
              role="region"
              aria-live="polite"
              aria-label="Required attendance result"
            >
              <div className="rac-result__icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="rac-result__headline">Target cannot be reached</div>
              {result.maxDisplayPct !== null ? (
                <div className="rac-result__sub">
                  Maximum possible attendance with the available classes:{' '}
                  <strong>{result.maxDisplayPct}%</strong>
                </div>
              ) : (
                <div className="rac-result__sub">
                  A 100% attendance target can only be achieved if you have never missed a class.
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default RequiredCalculatorPage;
