/**
 * Future Attendance Calculator — utility functions
 *
 * Formula:
 *   futureAttendance = Math.ceil(
 *     ((currentAttended + futureAttendedClasses) /
 *      (currentConducted + futureClasses)) * 100
 *   )
 *
 * Math.ceil is used to match the currently observed ERP display behaviour
 * for this project. It is NOT an officially documented KLU rounding rule.
 *
 * BUG-02 fix: class-count fields now validated against the raw input string
 * before numeric conversion, so "82.0" is rejected.
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
} from './attendanceHelpers';

/**
 * Validates all four raw string inputs from the form.
 *
 * @param {string} currentConductedRaw
 * @param {string} currentAttendedRaw
 * @param {string} futureClassesRaw
 * @param {string} futureAttendedRaw
 * @returns {{
 *   currentConductedError: string|null,
 *   currentAttendedError:  string|null,
 *   futureClassesError:    string|null,
 *   futureAttendedError:   string|null,
 * }}
 */
export function validateInputs(
  currentConductedRaw,
  currentAttendedRaw,
  futureClassesRaw,
  futureAttendedRaw,
) {
  let currentConductedError = null;
  let currentAttendedError  = null;
  let futureClassesError    = null;
  let futureAttendedError   = null;

  const ccStr = String(currentConductedRaw).trim();
  const caStr = String(currentAttendedRaw).trim();
  const fcStr = String(futureClassesRaw).trim();
  const faStr = String(futureAttendedRaw).trim();

  /* -- Current Classes Conducted -- */
  if (ccStr === '') {
    currentConductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(ccStr)) {
    const n = Number(ccStr);
    if (!Number.isFinite(n)) {
      currentConductedError = 'Enter a valid number.';
    } else if (n <= 0) {
      currentConductedError = 'Must be greater than 0.';
    } else {
      currentConductedError = 'Enter a whole number (e.g. 50, not 50.0).';
    }
  }

  /* -- Current Classes Attended -- */
  if (caStr === '') {
    currentAttendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(caStr)) {
    const n = Number(caStr);
    if (!Number.isFinite(n)) {
      currentAttendedError = 'Enter a valid number.';
    } else if (n < 0) {
      currentAttendedError = 'Value cannot be negative.';
    } else {
      currentAttendedError = 'Enter a whole number (e.g. 36, not 36.0).';
    }
  } else {
    const ca = Number(caStr);
    const cc = Number(ccStr);
    if (!currentConductedError && ca > cc) {
      currentAttendedError = 'Cannot exceed current classes conducted.';
    }
  }

  /* -- Future Classes -- */
  if (fcStr === '') {
    futureClassesError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(fcStr)) {
    const n = Number(fcStr);
    if (!Number.isFinite(n)) {
      futureClassesError = 'Enter a valid number.';
    } else if (n < 0) {
      futureClassesError = 'Value cannot be negative.';
    } else {
      futureClassesError = 'Enter a whole number (e.g. 5, not 5.0).';
    }
  }

  /* -- Future Classes I Will Attend -- */
  if (faStr === '') {
    futureAttendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(faStr)) {
    const n = Number(faStr);
    if (!Number.isFinite(n)) {
      futureAttendedError = 'Enter a valid number.';
    } else if (n < 0) {
      futureAttendedError = 'Value cannot be negative.';
    } else {
      futureAttendedError = 'Enter a whole number (e.g. 5, not 5.0).';
    }
  } else {
    const fa = Number(faStr);
    const fc = Number(fcStr);
    if (!futureClassesError && fa > fc) {
      futureAttendedError = 'Cannot exceed future classes.';
    }
  }

  return {
    currentConductedError,
    currentAttendedError,
    futureClassesError,
    futureAttendedError,
  };
}

/**
 * Computes the projected attendance percentage.
 * Assumes inputs have already been validated.
 *
 * When futureClasses === 0 and futureAttendedClasses === 0, the result
 * equals the student's current attendance. This is intentional.
 *
 * @param {number} currentConducted      - Total current classes conducted (> 0)
 * @param {number} currentAttended       - Total current classes attended (0 <= x <= currentConducted)
 * @param {number} futureClasses         - Future classes that will be conducted (>= 0)
 * @param {number} futureAttendedClasses - Future classes the student will attend (0 <= x <= futureClasses)
 * @returns {number} Projected attendance as a whole-number percentage (Math.ceil applied)
 */
export function calculateFutureAttendance(
  currentConducted,
  currentAttended,
  futureClasses,
  futureAttendedClasses,
) {
  const futureConducted = currentConducted + futureClasses;
  const futureAttended  = currentAttended  + futureAttendedClasses;
  const rawPercentage   = (futureAttended / futureConducted) * 100;
  return Math.ceil(rawPercentage);
}

/**
 * Returns a status descriptor for the given attendance percentage.
 *
 * @param {number} percentage
 * @returns {{ label: string, level: 'eligible'|'below85'|'below75' }}
 */
export function getAttendanceStatus(percentage) {
  if (percentage >= 85) return { label: 'Eligible',   level: 'eligible' };
  if (percentage >= 75) return { label: 'Below 85%',  level: 'below85'  };
  return                       { label: 'Below 75%',  level: 'below75'  };
}
