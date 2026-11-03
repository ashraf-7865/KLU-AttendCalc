import { useState } from 'react';
import {
  COMPONENT_CONFIG,
  COMPONENT_KEYS,
  getAttendanceStatus,
  validateSubjectInputs,
  hasNoSubjectErrors,
  validatePlanInputs,
  hasNoPlanErrors,
  calculatePlanProjection,
  getTotalFutureClasses,
  getTotalPlannedClasses,
  buildPlanLabel,
} from '../utils/futurePlanner';
import './FuturePlannerPage.css';
import { IconCalendarGrid } from '../components/Icons';

/* ── Helpers to build initial state shapes ── */

/** Empty subject-data for all possible component keys */
function makeInitialSubjectValues() {
  return Object.fromEntries(
    COMPONENT_KEYS.map((key) => [key, { conducted: '', attended: '' }]),
  );
}

/** Empty subject-errors for all possible component keys */
function makeInitialSubjectErrors() {
  return Object.fromEntries(
    COMPONENT_KEYS.map((key) => [key, { conductedError: null, attendedError: null }]),
  );
}

/** Empty plan-values for a given set of selected component keys */
function makePlanValues(selectedKeys) {
  return Object.fromEntries(
    selectedKeys.map((key) => [key, { futureConducted: '', futureAttended: '' }]),
  );
}

/** Empty plan-errors for a given set of selected component keys */
function makePlanErrors(selectedKeys) {
  return Object.fromEntries(
    selectedKeys.map((key) => [
      key,
      { futureConductedError: null, futureAttendedError: null },
    ]),
  );
}

/** Create a fresh plan entry */
let _nextId = 1;
function createPlan(selectedKeys) {
  return {
    id:     _nextId++,
    values: makePlanValues(selectedKeys),
    errors: makePlanErrors(selectedKeys),
    result: null, // { rawPct, displayPct, status, label, total }
  };
}

/* ────────────────────────────────────────────────── */

function FuturePlannerPage({ onBack }) {

  /* ── Component selection ── */
  const [selected, setSelected]             = useState([]);
  const [selectionError, setSelectionError] = useState(false);

  /* ── Shared subject data (conducted + attended per component) ── */
  const [subjectValues, setSubjectValues] = useState(makeInitialSubjectValues);
  const [subjectErrors, setSubjectErrors] = useState(makeInitialSubjectErrors);

  /* ── Plans ── */
  const [plans, setPlans] = useState([]);

  /* ── Ordered selected keys (L → T → P → S regardless of click order) ── */
  const orderedSelected = COMPONENT_KEYS.filter((k) => selected.includes(k));

  /* ════════════════════════════════════════════════
   * Component-selection handlers
   * ════════════════════════════════════════════════ */

  function handleToggle(key) {
    setSelected((prev) => {
      const next = prev.includes(key)
        ? prev.filter((k) => k !== key)
        : [...prev, key];

      /* When the selection changes, update every existing plan:
         - remove values/errors for keys no longer selected
         - add empty values/errors for newly added keys */
      const nextOrdered = COMPONENT_KEYS.filter((k) => next.includes(k));
      setPlans((prevPlans) =>
        prevPlans.map((plan) => {
          const newValues = Object.fromEntries(
            nextOrdered.map((k) => [
              k,
              plan.values[k] ?? { futureConducted: '', futureAttended: '' },
            ]),
          );
          const newErrors = Object.fromEntries(
            nextOrdered.map((k) => [
              k,
              plan.errors[k] ?? { futureConductedError: null, futureAttendedError: null },
            ]),
          );
          return { ...plan, values: newValues, errors: newErrors, result: null };
        }),
      );

      return next;
    });

    /* Clear global state */
    setSelectionError(false);
    setSubjectErrors(makeInitialSubjectErrors());
  }

  /* ════════════════════════════════════════════════
   * Subject-data handlers
   * ════════════════════════════════════════════════ */

  function handleSubjectChange(key, field, raw) {
    setSubjectValues((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: raw },
    }));
    /* Clear the relevant field error immediately */
    setSubjectErrors((prev) => ({
      ...prev,
      [key]: { ...prev[key], [`${field}Error`]: null },
    }));
    /* Changing subject data invalidates all plan results */
    setPlans((prev) => prev.map((p) => ({ ...p, result: null })));
  }

  /* ════════════════════════════════════════════════
   * Plan handlers
   * ════════════════════════════════════════════════ */

  function handleAddPlan() {
    setPlans((prev) => [...prev, createPlan(orderedSelected)]);
  }

  function handleRemovePlan(planId) {
    setPlans((prev) => prev.filter((p) => p.id !== planId));
  }

  function handlePlanFieldChange(planId, key, field, raw) {
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        const prevKeyValues = plan.values[key] ?? { futureConducted: '', futureAttended: '' };
        const prevKeyErrors = plan.errors[key] ?? { futureConductedError: null, futureAttendedError: null };
        return {
          ...plan,
          values: {
            ...plan.values,
            [key]: { ...prevKeyValues, [field]: raw },
          },
          errors: {
            ...plan.errors,
            [key]: { ...prevKeyErrors, [`${field}Error`]: null },
          },
          result: null,
        };
      }),
    );
  }

  /* ════════════════════════════════════════════════
   * Calculate
   * ════════════════════════════════════════════════ */

  function handleCalculate() {
    /* 1. Guard: need ≥ 2 components */
    if (orderedSelected.length < 2) {
      setSelectionError(true);
      return;
    }
    setSelectionError(false);

    /* 2. Validate shared subject data */
    const newSubjectErrors = validateSubjectInputs(orderedSelected, subjectValues);
    setSubjectErrors((prev) => ({ ...prev, ...newSubjectErrors }));

    if (!hasNoSubjectErrors(newSubjectErrors)) return;

    /* 3. Validate + calculate every plan */
    setPlans((prev) =>
      prev.map((plan) => {
        const newPlanErrors = validatePlanInputs(orderedSelected, plan.values);

        if (!hasNoPlanErrors(newPlanErrors)) {
          return { ...plan, errors: newPlanErrors, result: null };
        }

        /* All plan inputs valid — compute projection */
        const rawPct       = calculatePlanProjection(orderedSelected, subjectValues, plan.values);
        const displayPct   = Math.ceil(rawPct);
        const status       = getAttendanceStatus(displayPct);
        const label        = buildPlanLabel(orderedSelected, plan.values);
        const totalFuture  = getTotalFutureClasses(orderedSelected, plan.values);
        const totalPlanned = getTotalPlannedClasses(orderedSelected, plan.values);

        return {
          ...plan,
          errors: newPlanErrors,
          result: { displayPct, status, label, totalFuture, totalPlanned, total: totalFuture },
        };
      }),
    );
  }

  /* ════════════════════════════════════════════════
   * Reset
   * ════════════════════════════════════════════════ */

  function handleReset() {
    setSelected([]);
    setSelectionError(false);
    setSubjectValues(makeInitialSubjectValues());
    setSubjectErrors(makeInitialSubjectErrors());
    setPlans([]);
  }

  /* ════════════════════════════════════════════════
   * Render
   * ════════════════════════════════════════════════ */

  return (
    <div className="fpp-page">
      <div className="container">

        {/* ── Back button ── */}
        <button
          id="fpp-back-btn"
          className="fpp-back-btn"
          onClick={onBack}
          aria-label="Back to calculator selection"
        >
          <span className="fpp-back-btn__arrow" aria-hidden="true">←</span>
          Back to Calculators
        </button>

        {/* ── Page header ── */}
        <header className="fpp-header">
          <div className="fpp-header__icon" aria-hidden="true"><IconCalendarGrid /></div>
          <div>
            <h1 className="fpp-header__title">Future Attendance Planner</h1>
            <p className="fpp-header__subtitle">
              Compare multiple attendance plans for multi-component subjects (L / T / P / S).
            </p>
          </div>
        </header>

        {/* ── Top disclaimer ── */}
        <p className="fpp-top-disclaimer">
          <strong>Projection only:</strong> This calculator estimates your future attendance
          based on the classes you enter. Actual attendance may differ if your timetable,
          conducted classes, attendance records, or component structure changes.
        </p>

        {/* ── Main card ── */}
        <div className="fpp-card">

          {/* ══ Step 1: Component selection ══ */}
          <section aria-labelledby="fpp-step1-heading">
            <p id="fpp-step1-heading" className="fpp-section-heading">
              Step 1 — Select course components
            </p>

            <p className="fpp-selector-note">
              Select only the components that actually apply to your subject.
              Different subjects may have different combinations of L, T, P and S.
            </p>

            <div
              className="fpp-component-toggles"
              style={{ marginTop: '10px' }}
              role="group"
              aria-label="Select course components"
            >
              {COMPONENT_KEYS.map((key) => {
                const isOn = selected.includes(key);
                return (
                  <button
                    key={key}
                    id={`fpp-toggle-${key.toLowerCase()}`}
                    type="button"
                    className={`fpp-toggle${isOn ? ' fpp-toggle--selected' : ''}`}
                    onClick={() => handleToggle(key)}
                    aria-pressed={isOn}
                  >
                    <span className="fpp-toggle__key">{key}</span>
                    {COMPONENT_CONFIG[key].label}
                  </button>
                );
              })}
            </div>

            {selectionError && (
              <p className="fpp-selection-error" role="alert">
                Please select at least 2 course components. This planner is designed for
                multi-component subjects.
              </p>
            )}
          </section>

          {/* ══ Step 2: Subject data (shown when ≥ 1 component selected) ══ */}
          {orderedSelected.length > 0 && (
            <section aria-labelledby="fpp-step2-heading">
              <p id="fpp-step2-heading" className="fpp-section-heading">
                Step 2 — Enter current attendance
              </p>

              <div className="fpp-subject-area">
                {orderedSelected.map((key) => {
                  const { label }                         = COMPONENT_CONFIG[key];
                  const { conductedError, attendedError } = subjectErrors[key];
                  const vals                              = subjectValues[key];

                  return (
                    <div key={key} className="fpp-component-block">
                      <div className="fpp-component-block__title">
                        {label}
                        <span className="fpp-component-block__badge">{key}</span>
                      </div>

                      <div className="fpp-component-block__fields">
                        {/* Classes Conducted */}
                        <div className={`fpp-field${conductedError ? ' fpp-field--error' : ''}`}>
                          <label
                            htmlFor={`fpp-conducted-${key.toLowerCase()}`}
                            className="fpp-field__label"
                          >
                            Classes Conducted
                          </label>
                          <input
                            id={`fpp-conducted-${key.toLowerCase()}`}
                            type="number"
                            className="fpp-field__input"
                            value={vals.conducted}
                            onChange={(e) => handleSubjectChange(key, 'conducted', e.target.value)}
                            min="1"
                            step="1"
                            placeholder="e.g. 18"
                            aria-describedby={conductedError ? `fpp-conducted-${key.toLowerCase()}-err` : undefined}
                            aria-invalid={conductedError ? 'true' : 'false'}
                          />
                          {conductedError && (
                            <p
                              id={`fpp-conducted-${key.toLowerCase()}-err`}
                              className="fpp-field__error"
                              role="alert"
                            >
                              {conductedError}
                            </p>
                          )}
                        </div>

                        {/* Classes Attended */}
                        <div className={`fpp-field${attendedError ? ' fpp-field--error' : ''}`}>
                          <label
                            htmlFor={`fpp-attended-${key.toLowerCase()}`}
                            className="fpp-field__label"
                          >
                            Classes Attended
                          </label>
                          <input
                            id={`fpp-attended-${key.toLowerCase()}`}
                            type="number"
                            className="fpp-field__input"
                            value={vals.attended}
                            onChange={(e) => handleSubjectChange(key, 'attended', e.target.value)}
                            min="0"
                            step="1"
                            placeholder="e.g. 12"
                            aria-describedby={attendedError ? `fpp-attended-${key.toLowerCase()}-err` : undefined}
                            aria-invalid={attendedError ? 'true' : 'false'}
                          />
                          {attendedError && (
                            <p
                              id={`fpp-attended-${key.toLowerCase()}-err`}
                              className="fpp-field__error"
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
            </section>
          )}

          {/* ══ Step 3: Plans (shown when ≥ 2 components selected) ══ */}
          {orderedSelected.length >= 2 && (
            <section className="fpp-plans-section" aria-labelledby="fpp-step3-heading">
              <div className="fpp-plans-header">
                <p id="fpp-step3-heading" className="fpp-section-heading" style={{ marginBottom: 0 }}>
                  Step 3 — Add future plans
                </p>
                <button
                  id="fpp-add-plan-btn"
                  type="button"
                  className="fpp-btn fpp-btn--add"
                  onClick={handleAddPlan}
                >
                  + Add Plan
                </button>
              </div>

              {plans.length === 0 && (
                <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                  No plans added yet. Click <strong>+ Add Plan</strong> to create your first scenario.
                </p>
              )}

              {plans.length > 0 && (
                <div className="fpp-plans-grid">
                  {plans.map((plan, idx) => (
                    <div
                      key={plan.id}
                      className="fpp-plan-card"
                      role="region"
                      aria-label={`Plan ${idx + 1}`}
                    >
                      {/* Plan card header */}
                      <div className="fpp-plan-card__header">
                        <span className="fpp-plan-card__title">Plan {idx + 1}</span>
                        <button
                          id={`fpp-remove-plan-${plan.id}`}
                          type="button"
                          className="fpp-plan-card__remove-btn"
                          onClick={() => handleRemovePlan(plan.id)}
                          aria-label={`Remove plan ${idx + 1}`}
                          title="Remove plan"
                        >
                          ×
                        </button>
                      </div>

                      {/* Plan card body — future classes per component (conducted + attending) */}
                      <div className="fpp-plan-card__body">
                        {orderedSelected.map((key) => {
                          const errs = plan.errors[key] ?? {};
                          const vals = plan.values[key] ?? {};
                          const { futureConductedError, futureAttendedError } = errs;
                          const hasFcErr = !!futureConductedError;
                          const hasFaErr = !!futureAttendedError;
                          return (
                            <div key={key} className="fpp-plan-component-group">
                              <div className="fpp-plan-component-group__title">
                                {COMPONENT_CONFIG[key].label}
                                <span className="fpp-component-block__badge">{key}</span>
                              </div>

                              {/* Future classes to be conducted */}
                              <div className={`fpp-plan-field${hasFcErr ? ' fpp-plan-field--error' : ''}`}>
                                <label
                                  htmlFor={`fpp-plan-${plan.id}-${key.toLowerCase()}-fc`}
                                  className="fpp-plan-field__label"
                                >
                                  Future classes to be conducted
                                </label>
                                <input
                                  id={`fpp-plan-${plan.id}-${key.toLowerCase()}-fc`}
                                  type="number"
                                  className="fpp-plan-field__input"
                                  value={vals.futureConducted ?? ''}
                                  onChange={(e) =>
                                    handlePlanFieldChange(plan.id, key, 'futureConducted', e.target.value)
                                  }
                                  min="0"
                                  step="1"
                                  placeholder="e.g. 8"
                                  aria-describedby={hasFcErr ? `fpp-plan-${plan.id}-${key.toLowerCase()}-fc-err` : undefined}
                                  aria-invalid={hasFcErr ? 'true' : 'false'}
                                />
                                {hasFcErr && (
                                  <p
                                    id={`fpp-plan-${plan.id}-${key.toLowerCase()}-fc-err`}
                                    className="fpp-plan-field__error"
                                    role="alert"
                                  >
                                    {futureConductedError}
                                  </p>
                                )}
                              </div>

                              {/* Future classes the student plans to attend */}
                              <div className={`fpp-plan-field${hasFaErr ? ' fpp-plan-field--error' : ''}`}>
                                <label
                                  htmlFor={`fpp-plan-${plan.id}-${key.toLowerCase()}-fa`}
                                  className="fpp-plan-field__label"
                                >
                                  Future classes you plan to attend
                                </label>
                                <input
                                  id={`fpp-plan-${plan.id}-${key.toLowerCase()}-fa`}
                                  type="number"
                                  className="fpp-plan-field__input"
                                  value={vals.futureAttended ?? ''}
                                  onChange={(e) =>
                                    handlePlanFieldChange(plan.id, key, 'futureAttended', e.target.value)
                                  }
                                  min="0"
                                  step="1"
                                  placeholder="e.g. 6"
                                  aria-describedby={hasFaErr ? `fpp-plan-${plan.id}-${key.toLowerCase()}-fa-err` : undefined}
                                  aria-invalid={hasFaErr ? 'true' : 'false'}
                                />
                                {hasFaErr && (
                                  <p
                                    id={`fpp-plan-${plan.id}-${key.toLowerCase()}-fa-err`}
                                    className="fpp-plan-field__error"
                                    role="alert"
                                  >
                                    {futureAttendedError}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* Plan result */}
                        {plan.result && (
                          <div
                            className={`fpp-plan-result fpp-plan-result--${plan.result.status.level}`}
                            aria-live="polite"
                          >
                            <div className="fpp-plan-result__label">
                              Projected Overall Attendance
                            </div>
                            <div className="fpp-plan-result__breakdown">
                              {plan.result.label}
                            </div>
                            <div className="fpp-plan-result__pct">
                              {plan.result.displayPct}%
                            </div>
                            <div className="fpp-plan-result__status">
                              {plan.result.status.label}
                            </div>
                            <p className="fpp-plan-result__note">
                              {plan.result.totalFuture === 0 ? (
                                'No future classes are included in this projection.'
                              ) : (
                                `Includes ${plan.result.totalFuture} future class${plan.result.totalFuture !== 1 ? 'es' : ''}, with ${plan.result.totalPlanned} planned to attend. Missing any planned class will change the projected attendance.`
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ══ Action buttons ══ */}
          <div className="fpp-actions">
            <button
              id="fpp-calculate-btn"
              type="button"
              className="fpp-btn fpp-btn--primary"
              onClick={handleCalculate}
            >
              Calculate All Plans
            </button>
            <button
              id="fpp-reset-btn"
              type="button"
              className="fpp-btn fpp-btn--secondary"
              onClick={handleReset}
            >
              Reset
            </button>
          </div>

          {/* ══ Weighting note (shown once all plans are calculated or plans exist) ══ */}
          {plans.length > 0 && (
            <p className="fpp-weighting-note">
              <strong>Weighting note:</strong> L/T/P/S weights are based on the documented KLU
              credit allocation used by this calculator. The exact overall-attendance calculation
              used by the KLU ERP has not been independently verified. Treat the result as an
              estimate, not an official ERP value.
            </p>
          )}

          {/* ══ Bottom disclaimer ══ */}
          <p className="fpp-disclaimer">
            KLU AttendCalc is an independent student project and is not an official KLU ERP tool.
            Use your official ERP attendance record for academic decisions.
          </p>

        </div>{/* end .fpp-card */}
      </div>{/* end .container */}
    </div>
  );
}

export default FuturePlannerPage;
