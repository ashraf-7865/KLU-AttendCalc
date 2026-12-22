/**
 * Individual Attendance Calculator — utility functions
 *
 * Formula: ceilPctFromRatio(attended, conducted)
 * Exact integer implementation of CEILING((attended / conducted) * 100),
 * matching observed KLU ERP behaviour without floating-point rounding drift.
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  ceilPctFromRatio,
} from './attendanceHelpers';

export { getAttendanceStatus } from './attendanceHelpers';

/**
 * Validates the raw string inputs from the form.
 * Returns an object { conductedError, attendedError } where each value
 * is either an error message string or null (no error).
 *
 * @param {string} conductedRaw - Raw value from the "conducted" input
 * @param {string} attendedRaw  - Raw value from the "attended" input
 * @returns {{ conductedError: string|null, attendedError: string|null }}
 */
export function validateInputs(conductedRaw, attendedRaw) {
  let conductedError = null;
  let attendedError = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();

  /* ── Conducted validation ── */
  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    const n = Number(conductedStr);
    if (!Number.isFinite(n)) {
      conductedError = 'Enter a valid number.';
    } else if (n <= 0) {
      conductedError = 'Must be greater than 0.';
    } else {
      conductedError = 'Enter a whole number (e.g. 50, not 50.0).';
    }
  }

  /* ── Attended validation ── */
  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(attendedStr)) {
    const n = Number(attendedStr);
    if (!Number.isFinite(n)) {
      attendedError = 'Enter a valid number.';
    } else if (n < 0) {
      attendedError = 'Value cannot be negative.';
    } else {
      attendedError = 'Enter a whole number (e.g. 36, not 36.0).';
    }
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);
    if (!conductedError && attended > conducted) {
      attendedError = 'Cannot exceed total classes conducted.';
    }
  }

  return { conductedError, attendedError };
}

/**
 * Computes the attendance percentage using exact integer ceiling rounding.
 * Assumes inputs have already been validated.
 *
 * @param {number} conducted - Total classes conducted (> 0)
 * @param {number} attended  - Total classes attended  (0 <= attended <= conducted)
 * @returns {number} Attendance percentage as a whole number (ERP ceiling rounding)
 */
export function calculateAttendance(conducted, attended) {
  return ceilPctFromRatio(attended, conducted);
}
