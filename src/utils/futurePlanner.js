/**
 * Future Attendance Planner — utility functions
 *
 * Re-exports COMPONENT_CONFIG, COMPONENT_KEYS, and getAttendanceStatus from
 * overallAttendance.js so that weights, labels, and thresholds are defined in
 * exactly one place across the entire project.
 *
 * Projection formula (per plan, per component k):
 *   projectedConducted[k] = currentConducted[k] + futureConducted[k]
 *   projectedAttended[k]  = currentAttended[k]  + futureAttended[k]
 *
 *   overall% = Σ(projectedAttended[k] × weight[k])
 *            / Σ(projectedConducted[k] × weight[k]) × 100
 *
 * Each plan stores TWO values per component:
 *   - futureConducted  — classes to be conducted in the future
 *   - futureAttended   — classes the student plans to attend
 *                        (validated: 0 ≤ futureAttended ≤ futureConducted)
 *
 * The final percentage is returned as a raw (un-rounded) number so the UI can
 * apply Math.ceil() exactly once, consistent with every other calculator in
 * this project.
 *
 * NOTE: L/T/P/S weights are based on documented KLU credit allocation used by
 * this calculator. The exact overall-attendance formula used by the KLU ERP
 * has not been independently verified. Results are estimates only.
 */

/* ── Re-export shared constants — single source of truth ── */
export {
  COMPONENT_CONFIG,
  COMPONENT_KEYS,
  getAttendanceStatus,
} from './overallAttendance';

import { COMPONENT_CONFIG } from './overallAttendance';

/* ──────────────────────────────────────────────────────────
 * Subject-data validation
 * (same rules as overallAttendance.validateComponentInputs)
 * ────────────────────────────────────────────────────────── */

/**
 * Validates the shared current-attendance inputs for one component.
 *
 * @param {string} conductedRaw
 * @param {string} attendedRaw
 * @returns {{ conductedError: string|null, attendedError: string|null }}
 */
export function validateSubjectComponent(conductedRaw, attendedRaw) {
  let conductedError = null;
  let attendedError  = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();

  /* ── Conducted ── */
  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else {
    const conducted = Number(conductedStr);
    if (!Number.isFinite(conducted)) {
      conductedError = 'Enter a valid number.';
    } else if (conducted < 0) {
      conductedError = 'Value cannot be negative.';
    } else if (conducted === 0) {
      conductedError = 'Must be greater than 0.';
    } else if (!Number.isInteger(conducted)) {
      conductedError = 'Enter a whole number.';
    }
  }

  /* ── Attended ── */
  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);

    if (!Number.isFinite(attended)) {
      attendedError = 'Enter a valid number.';
    } else if (attended < 0) {
      attendedError = 'Value cannot be negative.';
    } else if (!Number.isInteger(attended)) {
      attendedError = 'Enter a whole number.';
    } else if (!conductedError && attended > conducted) {
      attendedError = 'Cannot exceed classes conducted.';
    }
  }

  return { conductedError, attendedError };
}

/**
 * Validates all selected components' subject data.
 *
 * @param {string[]} selectedKeys  e.g. ['L', 'P']
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {Record<string, { conductedError: string|null; attendedError: string|null }>}
 */
export function validateSubjectInputs(selectedKeys, values) {
  const errors = {};
  for (const key of selectedKeys) {
    const { conducted, attended } = values[key] ?? { conducted: '', attended: '' };
    errors[key] = validateSubjectComponent(conducted, attended);
  }
  return errors;
}

/**
 * Returns true when a subject-errors object has no errors.
 *
 * @param {Record<string, { conductedError: string|null; attendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoSubjectErrors(errors) {
  return Object.values(errors).every(
    ({ conductedError, attendedError }) => !conductedError && !attendedError,
  );
}

/* ──────────────────────────────────────────────────────────
 * Plan validation
 *
 * Each plan now has TWO values per component:
 *   futureConducted — classes that will be conducted
 *   futureAttended  — classes the student plans to attend
 *
 * planValues shape:
 *   { [key]: { futureConducted: string; futureAttended: string } }
 * planErrors shape:
 *   { [key]: { futureConductedError: string|null; futureAttendedError: string|null } }
 * ────────────────────────────────────────────────────────── */

/**
 * Validates the future-class inputs for one component within a plan.
 *
 * Rules:
 *  - Both fields are required (0 is valid for futureConducted).
 *  - Both must be non-negative whole numbers.
 *  - futureAttended must not exceed futureConducted.
 *
 * @param {string} futureConductedRaw
 * @param {string} futureAttendedRaw
 * @returns {{ futureConductedError: string|null, futureAttendedError: string|null }}
 */
export function validatePlanComponent(futureConductedRaw, futureAttendedRaw) {
  let futureConductedError = null;
  let futureAttendedError  = null;

  const fcStr = String(futureConductedRaw ?? '').trim();
  const faStr = String(futureAttendedRaw  ?? '').trim();

  /* ── Future Conducted ── */
  if (fcStr === '') {
    futureConductedError = 'This field is required.';
  } else {
    const fc = Number(fcStr);
    if (!Number.isFinite(fc)) {
      futureConductedError = 'Enter a valid number.';
    } else if (fc < 0) {
      futureConductedError = 'Value cannot be negative.';
    } else if (!Number.isInteger(fc)) {
      futureConductedError = 'Enter a whole number.';
    }
  }

  /* ── Future Attended ── */
  if (faStr === '') {
    futureAttendedError = 'This field is required.';
  } else {
    const fa = Number(faStr);
    const fc = Number(fcStr);

    if (!Number.isFinite(fa)) {
      futureAttendedError = 'Enter a valid number.';
    } else if (fa < 0) {
      futureAttendedError = 'Value cannot be negative.';
    } else if (!Number.isInteger(fa)) {
      futureAttendedError = 'Enter a whole number.';
    } else if (!futureConductedError && fa > fc) {
      futureAttendedError = 'Cannot exceed future classes to be conducted.';
    }
  }

  return { futureConductedError, futureAttendedError };
}

/**
 * Validates future-class inputs for all components in one plan.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {Record<string, { futureConductedError: string|null; futureAttendedError: string|null }>}
 */
export function validatePlanInputs(selectedKeys, planValues) {
  const errors = {};
  for (const key of selectedKeys) {
    const { futureConducted = '', futureAttended = '' } = planValues[key] ?? {};
    errors[key] = validatePlanComponent(futureConducted, futureAttended);
  }
  return errors;
}

/**
 * Returns true when a plan-errors object has no errors.
 *
 * @param {Record<string, { futureConductedError: string|null; futureAttendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoPlanErrors(errors) {
  return Object.values(errors).every(
    ({ futureConductedError, futureAttendedError }) =>
      !futureConductedError && !futureAttendedError,
  );
}

/* ──────────────────────────────────────────────────────────
 * Projection calculation
 * ────────────────────────────────────────────────────────── */

/**
 * Calculates the projected weighted overall attendance for one plan.
 *
 * Uses the identical weighting formula to calculateOverallAttendance() in
 * overallAttendance.js, extended to projected (current + future) values.
 * Inputs are assumed to have been validated already.
 *
 * Formula:
 *   projConducted[k] = currentConducted[k] + futureConducted[k]
 *   projAttended[k]  = currentAttended[k]  + futureAttended[k]
 *   overall%         = Σ(projAttended[k] × weight[k])
 *                    / Σ(projConducted[k] × weight[k]) × 100
 *
 * Edge case: if Σ(projConducted × weight) = 0, returns 0 to avoid NaN.
 * In practice currentConducted is validated ≥ 1, making this unreachable.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} subjectValues  current data
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {number} Raw (unrounded) projected percentage
 */
export function calculatePlanProjection(selectedKeys, subjectValues, planValues) {
  let weightedAttended  = 0;
  let weightedConducted = 0;

  for (const key of selectedKeys) {
    const { weight }      = COMPONENT_CONFIG[key];
    const conducted       = Number(subjectValues[key].conducted);
    const attended        = Number(subjectValues[key].attended);
    const futureConducted = Number(planValues[key].futureConducted);
    const futureAttended  = Number(planValues[key].futureAttended);

    const projConducted = conducted + futureConducted;
    const projAttended  = attended  + futureAttended;

    weightedAttended  += projAttended  * weight;
    weightedConducted += projConducted * weight;
  }

  if (weightedConducted === 0) return 0;

  // Return raw percentage — Math.ceil() applied once in the UI layer
  return (weightedAttended / weightedConducted) * 100;
}

/**
 * Returns the total number of future classes to be CONDUCTED across all
 * components in a plan. Used for the result-card summary line.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {number}
 */
export function getTotalFutureClasses(selectedKeys, planValues) {
  return selectedKeys.reduce(
    (sum, key) => sum + (Number(planValues[key]?.futureConducted) || 0),
    0,
  );
}

/**
 * Returns the total number of future classes planned to be ATTENDED across all
 * components in a plan. Used for the result-card summary line.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {number}
 */
export function getTotalPlannedClasses(selectedKeys, planValues) {
  return selectedKeys.reduce(
    (sum, key) => sum + (Number(planValues[key]?.futureAttended) || 0),
    0,
  );
}

/**
 * Builds a short human-readable label for a plan's future allocation.
 * Shows future conducted and attended per component.
 * e.g.  "7 L (attend 5) + 2 P (attend 2)"
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {string}
 */
export function buildPlanLabel(selectedKeys, planValues) {
  return selectedKeys
    .map((key) => {
      const fc = Number(planValues[key]?.futureConducted) || 0;
      const fa = Number(planValues[key]?.futureAttended)  || 0;
      return `${fc} ${key} (attend ${fa})`;
    })
    .join(' + ');
}
