import { useState } from 'react';
import {
  validateInputs,
  calculateBunkable,
} from '../utils/bunkAttendance';
import './BunkCalculatorPage.css';
import { IconCalendarMinus } from '../components/Icons';

function BunkCalculatorPage({ onBack }) {
  /* ── Form state ── */
  const [conducted, setConducted] = useState('');
  const [attended,  setAttended]  = useState('');
  const [target,    setTarget]    = useState('');

  /* ── Validation error state ── */
  const [conductedError, setConductedError] = useState(null);
  const [attendedError,  setAttendedError]  = useState(null);
  const [targetError,    setTargetError]    = useState(null);

  /* ── Result state ── */
  const [result, setResult] = useState(null);
  // result shape (mirrors calculateBunkable return + target):
  // { kind: 'below_target', currentPct }
  // { kind: 'result', bunkable, finalPct, currentPct, target }

  /* ── Calculate handler ── */
  function handleCalculate() {
    const {
      conductedError: cErr,
      attendedError:  aErr,
      targetError:    tErr,
    } = validateInputs(conducted, attended, target);

    setConductedError(cErr);
    setAttendedError(aErr);
    setTargetError(tErr);

    if (cErr || aErr || tErr) {
      setResult(null);
      return;
    }

    const raw = calculateBunkable(
      Number(conducted),
      Number(attended),
      Number(target),
    );

    setResult({ ...raw, target: Number(target) });
  }

  /* ── Reset handler ── */
  function handleReset() {
    setConducted('');
    setAttended('');
    setTarget('');
    setConductedError(null);
    setAttendedError(null);
    setTargetError(null);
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

  /* ── Helper: colour class for displayed attendance-after tier ── */
  function getPctTierClass(displayPct) {
    if (displayPct >= 85) return 'bac-result__stat--eligible';
    if (displayPct >= 75) return 'bac-result__stat--below85';
    return 'bac-result__stat--below75';
  }

  /* ── Helper: avoid showing "100% is below 100%" when 100/101 ceiling rounds up ── */
  function formatBelowTargetCurrentPct(res) {
    if (res.target === 100 && res.currentDisplayPct === 100) {
      return `${parseFloat(res.currentPct.toFixed(2))}%`;
    }
    return `${res.currentDisplayPct}%`;
  }

  return (
    <div className="bac-page">
      <div className="container">

        {/* ── Back button ── */}
        <button
          id="bac-back-btn"
          className="bac-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="bac-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* ── Page header ── */}
        <header className="bac-header">
          <div className="bac-header__icon" aria-hidden="true"><IconCalendarMinus /></div>
          <div>
            <h1 className="bac-header__title">Bunk Calculator</h1>
            <p className="bac-header__subtitle">
              Find out how many classes you can miss while keeping your attendance at or above your target.
            </p>
          </div>
        </header>

        {/* ── Card ── */}
        <div className="bac-card">

          <form
            className="bac-form"
            onSubmit={(e) => { e.preventDefault(); handleCalculate(); }}
            noValidate
            aria-label="Bunk calculator form"
          >
            {/* Section: Current attendance */}
            <fieldset className="bac-fieldset">
              <legend className="bac-fieldset__legend">Current Attendance</legend>

              {/* Classes Conducted */}
              <div className={`bac-field${conductedError ? ' bac-field--error' : ''}`}>
                <label htmlFor="bac-conducted" className="bac-field__label">
                  Current Classes Conducted
                </label>
                <input
                  id="bac-conducted"
                  type="number"
                  className="bac-field__input"
                  value={conducted}
                  onChange={handleConductedChange}
                  min="1"
                  step="1"
                  placeholder="e.g. 50"
                  aria-describedby={conductedError ? 'bac-conducted-error' : undefined}
                  aria-invalid={conductedError ? 'true' : 'false'}
                />
                {conductedError && (
                  <p id="bac-conducted-error" className="bac-field__error" role="alert">
                    {conductedError}
                  </p>
                )}
              </div>

              {/* Classes Attended */}
              <div className={`bac-field${attendedError ? ' bac-field--error' : ''}`}>
                <label htmlFor="bac-attended" className="bac-field__label">
                  Current Classes Attended
                </label>
                <input
                  id="bac-attended"
                  type="number"
                  className="bac-field__input"
                  value={attended}
                  onChange={handleAttendedChange}
                  min="0"
                  step="1"
                  placeholder="e.g. 36"
                  aria-describedby={attendedError ? 'bac-attended-error' : undefined}
                  aria-invalid={attendedError ? 'true' : 'false'}
                />
                {attendedError && (
                  <p id="bac-attended-error" className="bac-field__error" role="alert">
                    {attendedError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Section: Target */}
            <fieldset className="bac-fieldset">
              <legend className="bac-fieldset__legend">Target</legend>

              {/* Target % */}
              <div className={`bac-field${targetError ? ' bac-field--error' : ''}`}>
                <label htmlFor="bac-target" className="bac-field__label">
                  Target Attendance (%)
                </label>
                <input
                  id="bac-target"
                  type="number"
                  className="bac-field__input"
                  value={target}
                  onChange={handleTargetChange}
                  min="1"
                  max="100"
                  step="any"
                  placeholder="e.g. 75"
                  aria-describedby={targetError ? 'bac-target-error' : undefined}
                  aria-invalid={targetError ? 'true' : 'false'}
                />
                {targetError && (
                  <p id="bac-target-error" className="bac-field__error" role="alert">
                    {targetError}
                  </p>
                )}
              </div>
            </fieldset>

            {/* Buttons */}
            <div className="bac-actions">
              <button
                id="bac-calculate-btn"
                type="submit"
                className="bac-btn bac-btn--primary"
              >
                Calculate
              </button>
              <button
                id="bac-reset-btn"
                type="button"
                className="bac-btn bac-btn--secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {/* ── Result: below target ── */}
          {result && result.kind === 'below_target' && (
            <div
              className="bac-result--below-target"
              role="region"
              aria-live="polite"
              aria-label="Bunk calculator result"
            >
              <div className="bac-result__icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="bac-result__headline">Target not currently met</div>
              <div className="bac-result__sub">
                Your current attendance ({formatBelowTargetCurrentPct(result)}) is below the selected target ({result.target}%).
              </div>
              <div className="bac-result__zero">Additional classes you can miss: 0</div>
              <div className="bac-result__sub">
                {result.target === 100
                  ? 'A 100% attendance target requires zero absences and cannot be recovered once a class is missed.'
                  : 'Your current attendance is below the selected target. Attend upcoming classes to improve it.'}
              </div>
            </div>
          )}

          {/* ── Result: main (at or above target) ── */}
          {result && result.kind === 'result' && (
            <div
              className="bac-result--main"
              role="region"
              aria-live="polite"
              aria-label="Bunk calculator result"
            >
              <div className="bac-result__stats">
                {/* Current Attendance */}
                <div className="bac-result__stat">
                  <span className="bac-result__stat-label">Current Attendance</span>
                  <span className="bac-result__stat-value">
                    {result.currentDisplayPct}%
                  </span>
                </div>

                {/* Target */}
                <div className="bac-result__stat">
                  <span className="bac-result__stat-label">Target</span>
                  <span className="bac-result__stat-value">
                    {result.target}%
                  </span>
                </div>

                {/* Maximum Classes You Can Miss */}
                <div className={`bac-result__stat ${result.bunkable === 0 ? 'bac-result__stat--zero' : 'bac-result__stat--highlight'}`}>
                  <span className="bac-result__stat-label">Maximum Classes You Can Miss</span>
                  <span className="bac-result__stat-value">
                    {result.bunkable === null ? 'Unlimited' : result.bunkable}
                  </span>
                </div>

                {/* Attendance After Missing X Classes */}
                <div className={`bac-result__stat ${getPctTierClass(result.finalDisplayPct)}`}>
                  <span className="bac-result__stat-label">
                    {result.bunkable === null
                      ? 'Minimum Attendance Maintained'
                      : `Attendance After Missing ${result.bunkable} Class${result.bunkable !== 1 ? 'es' : ''}`}
                  </span>
                  <span className="bac-result__stat-value">
                    {result.finalDisplayPct}%
                  </span>
                </div>
              </div>

              {/* Explanation note */}
              <p className="bac-result__note">
                {result.bunkable === null
                  ? 'With ceiling rounding, any positive attendance remains at or above 1%.'
                  : result.bunkable === 0
                    ? 'You cannot safely miss another class while maintaining your target.'
                    : `You can miss ${result.bunkable} more class${result.bunkable !== 1 ? 'es' : ''} and remain at or above your target.`
                }
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default BunkCalculatorPage;
