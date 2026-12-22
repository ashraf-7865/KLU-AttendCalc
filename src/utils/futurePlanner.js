/**
 * Future Attendance Planner — utility functions
 *
 * Re-exports COMPONENT_CONFIG, COMPONENT_KEYS, WEIGHT_SCALE, and
 * getAttendanceStatus from overallAttendance.js so weights, labels, and
 * thresholds have a single source of truth across the project.
 *
 * Projection formula (per plan, per component k):
 *   projConducted[k] = currentConducted[k] + futureConducted[k]
 *   projAttended[k]  = currentAttended[k]  + futureAttended[k]
 *
 * Scaled-integer weights (L=4, T=4, P=2, S=1, representing 1, 1, 0.5, 0.25):
 *   scaledAttended  = Σ(projAttended[k]  × scaledWeight[k])
 *   scaledConducted = Σ(projConducted[k] × scaledWeight[k])
 *   displayPct      = ceilPctFromRatio(scaledAttended, scaledConducted)
 *
 * Exact integer arithmetic avoids IEEE-754 floating-point errors such as
 * (28 / 50) * 100 === 56.00000000000001 → wrong Math.ceil = 57.
 */

export {
  COMPONENT_CONFIG,
  COMPONENT_KEYS,
  WEIGHT_SCALE,
  getAttendanceStatus,
} from './overallAttendance';

import {
  COMPONENT_CONFIG,
  validateComponentInputs,
} from './overallAttendance';
import {
  isStrictNonNegativeInteger,
  ceilPctFromRatio,
} from './attendanceHelpers';

/* ──────────────────────────────────────────────────────────
 * Subject-data validation
 * (reuses overallAttendance.validateComponentInputs for strict consistency)
 * ────────────────────────────────────────────────────────── */

/**
 * Validates the shared current-attendance inputs for one component.
 *
 * @param {string} conductedRaw
 * @param {string} attendedRaw
 * @returns {{ conductedError: string|null, attendedError: string|null }}
 */
export function validateSubjectComponent(conductedRaw, attendedRaw) {
  return validateComponentInputs(conductedRaw, attendedRaw);
}

/**
 * Validates all selected components' subject data.
 *
 * @param {string[]} selectedKeys  e.g. ['L', 'P']
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {Record<string, { conductedError: string|null, attendedError: string|null }>}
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
 * @param {Record<string, { conductedError: string|null, attendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoSubjectErrors(errors) {
  return Object.values(errors).every(
    ({ conductedError, attendedError }) => !conductedError && !attendedError,
  );
}

/* ──────────────────────────────────────────────────────────
 * Plan validation (strict whole-number notation)
 * ────────────────────────────────────────────────────────── */

/**
 * Validates the future-class inputs for one component within a plan.
 *
 * Rules:
 *  - Both fields are required (0 is valid for futureConducted).
 *  - Both must be non-negative whole numbers in strict integer notation.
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
  } else if (!isStrictNonNegativeInteger(fcStr)) {
    const fc = Number(fcStr);
    if (!Number.isFinite(fc)) {
      futureConductedError = 'Enter a valid number.';
    } else if (fc < 0) {
      futureConductedError = 'Value cannot be negative.';
    } else {
      futureConductedError = 'Enter a whole number (e.g. 8, not 8.0).';
    }
  }

  /* ── Future Attended ── */
  if (faStr === '') {
    futureAttendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(faStr)) {
    const fa = Number(faStr);
    if (!Number.isFinite(fa)) {
      futureAttendedError = 'Enter a valid number.';
    } else if (fa < 0) {
      futureAttendedError = 'Value cannot be negative.';
    } else {
      futureAttendedError = 'Enter a whole number (e.g. 6, not 6.0).';
    }
  } else {
    const fa = Number(faStr);
    const fc = Number(fcStr);
    if (!futureConductedError && fa > fc) {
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
 * @returns {Record<string, { futureConductedError: string|null, futureAttendedError: string|null }>}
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
 * @param {Record<string, { futureConductedError: string|null, futureAttendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoPlanErrors(errors) {
  return Object.values(errors).every(
    ({ futureConductedError, futureAttendedError }) =>
      !futureConductedError && !futureAttendedError,
  );
}

/* ──────────────────────────────────────────────────────────
 * Projection calculation (scaled-integer arithmetic)
 * ────────────────────────────────────────────────────────── */

/**
 * Computes scaled integer weighted totals for one projected plan.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} subjectValues
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {{ scaledAttended: number, scaledConducted: number }}
 */
export function calculatePlanScaledTotals(selectedKeys, subjectValues, planValues) {
  let scaledAttended  = 0;
  let scaledConducted = 0;

  for (const key of selectedKeys) {
    const { scaledWeight } = COMPONENT_CONFIG[key];
    const conducted        = Number(subjectValues[key].conducted);
    const attended         = Number(subjectValues[key].attended);
    const futureConducted  = Number(planValues[key].futureConducted);
    const futureAttended   = Number(planValues[key].futureAttended);

    scaledAttended  += (attended  + futureAttended)  * scaledWeight;
    scaledConducted += (conducted + futureConducted) * scaledWeight;
  }

  return { scaledAttended, scaledConducted };
}

/**
 * Calculates the projected weighted overall attendance percentage for one plan
 * using scaled-integer arithmetic and exact integer ceiling rounding.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} subjectValues
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {number} Whole-number ERP ceiling projected percentage
 */
export function calculatePlanDisplayPct(selectedKeys, subjectValues, planValues) {
  const { scaledAttended, scaledConducted } = calculatePlanScaledTotals(
    selectedKeys,
    subjectValues,
    planValues,
  );
  return ceilPctFromRatio(scaledAttended, scaledConducted);
}

/**
 * Calculates the raw (unrounded) projected weighted overall attendance for one plan.
 * Kept for callers needing exact floating-point percentage inspection.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} subjectValues
 * @param {Record<string, { futureConducted: string; futureAttended: string }>} planValues
 * @returns {number} Raw (unrounded) projected percentage
 */
export function calculatePlanProjection(selectedKeys, subjectValues, planValues) {
  const { scaledAttended, scaledConducted } = calculatePlanScaledTotals(
    selectedKeys,
    subjectValues,
    planValues,
  );
  if (scaledConducted === 0) return 0;
  return (scaledAttended / scaledConducted) * 100;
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
