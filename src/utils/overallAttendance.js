/**
 * Overall / LTPS Attendance Calculator — utility functions
 *
 * Weights are based on KLU documented credit allocation:
 *   L = 1.0, T = 1.0, P = 0.5, S = 0.25
 *
 * To avoid floating-point arithmetic errors, calculations use scaled-integer
 * weights (× WEIGHT_SCALE = 4):
 *   L = 4, T = 4, P = 2, S = 1
 *
 * Formula:
 *   Overall % = ceilPctFromRatio(Σ(attended × scaledWeight), Σ(conducted × scaledWeight))
 *
 * Mathematically identical to CEILING(Σ(attended × weight) / Σ(conducted × weight) × 100),
 * with exact integer arithmetic.
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  ceilPctFromRatio,
} from './attendanceHelpers';

export { getAttendanceStatus } from './attendanceHelpers';

/** Common denominator scaling fractional LTPS weights (1, 1, 0.5, 0.25) to exact integers. */
export const WEIGHT_SCALE = 4;

/**
 * Component weight definitions.
 * ONE source of truth for the entire project.
 *
 * @type {Record<string, { label: string; weight: number; scaledWeight: number }>}
 */
export const COMPONENT_CONFIG = {
  L: { label: 'Lecture',   weight: 1.0,  scaledWeight: 4 },
  T: { label: 'Tutorial',  weight: 1.0,  scaledWeight: 4 },
  P: { label: 'Practical', weight: 0.5,  scaledWeight: 2 },
  S: { label: 'Skill',     weight: 0.25, scaledWeight: 1 },
};

/** Ordered list of component keys for consistent rendering. */
export const COMPONENT_KEYS = ['L', 'T', 'P', 'S'];

/**
 * Validates raw string inputs for a single component using strict whole-number notation.
 *
 * @param {string} conductedRaw - Raw string from the conducted input
 * @param {string} attendedRaw  - Raw string from the attended input
 * @returns {{ conductedError: string|null, attendedError: string|null }}
 */
export function validateComponentInputs(conductedRaw, attendedRaw) {
  let conductedError = null;
  let attendedError  = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();

  /* ── Conducted ── */
  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    const n = Number(conductedStr);
    if (!Number.isFinite(n)) {
      conductedError = 'Enter a valid number.';
    } else if (n <= 0) {
      conductedError = 'Must be greater than 0.';
    } else {
      conductedError = 'Enter a whole number (e.g. 18, not 18.0).';
    }
  }

  /* ── Attended ── */
  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(attendedStr)) {
    const n = Number(attendedStr);
    if (!Number.isFinite(n)) {
      attendedError = 'Enter a valid number.';
    } else if (n < 0) {
      attendedError = 'Value cannot be negative.';
    } else {
      attendedError = 'Enter a whole number (e.g. 12, not 12.0).';
    }
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);
    if (!conductedError && attended > conducted) {
      attendedError = 'Cannot exceed classes conducted.';
    }
  }

  return { conductedError, attendedError };
}

/**
 * Validates all selected components' inputs.
 *
 * @param {string[]} selectedKeys - Array of selected component keys, e.g. ['L', 'P']
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {Record<string, { conductedError: string|null, attendedError: string|null }>}
 */
export function validateAllComponents(selectedKeys, values) {
  const errors = {};
  for (const key of selectedKeys) {
    const { conducted, attended } = values[key] ?? { conducted: '', attended: '' };
    errors[key] = validateComponentInputs(conducted, attended);
  }
  return errors;
}

/**
 * Returns true if the errors object has no errors.
 *
 * @param {Record<string, { conductedError: string|null, attendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoErrors(errors) {
  return Object.values(errors).every(
    ({ conductedError, attendedError }) => !conductedError && !attendedError,
  );
}

/**
 * Computes scaled integer weighted totals for the selected components.
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {{ scaledAttended: number, scaledConducted: number }}
 */
export function calculateScaledTotals(selectedKeys, values) {
  let scaledAttended  = 0;
  let scaledConducted = 0;

  for (const key of selectedKeys) {
    const { scaledWeight } = COMPONENT_CONFIG[key];
    const conducted = Number(values[key].conducted);
    const attended  = Number(values[key].attended);

    scaledAttended  += attended  * scaledWeight;
    scaledConducted += conducted * scaledWeight;
  }

  return { scaledAttended, scaledConducted };
}

/**
 * Computes the weighted overall attendance percentage using scaled-integer
 * arithmetic and exact integer ceiling rounding.
 * Assumes inputs are already validated (whole numbers, conducted > 0, attended <= conducted).
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {number} Percentage as a whole number (ERP ceiling rounding)
 */
export function calculateOverallAttendance(selectedKeys, values) {
  const { scaledAttended, scaledConducted } = calculateScaledTotals(selectedKeys, values);
  return ceilPctFromRatio(scaledAttended, scaledConducted);
}
