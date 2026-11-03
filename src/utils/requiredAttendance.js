/**
 * Required Attendance Calculator — utility functions
 *
 * Rounding policy (KLU ERP Display Upward Rounding)
 * ──────────────────────────────────────────────────
 * Target eligibility is decided using KLU ERP's displayed attendance rule,
 * which applies upward rounding (Math.ceil) to whole numbers.
 *
 * A student meets their selected ERP target T when:
 *   CEILING(((attended + n) / (conducted + n)) * 100) >= T
 *
 * Example:
 *   Conducted: 38, Attended: 28, Target: 75%
 *   Current: 28/38 = 73.68% → CEIL → 74%
 *   Attend 1 more: 29/39 = 74.36% → CEIL → 75% (Target met! Required: 1)
 *
 * Solves: find the *smallest* non-negative integer n such that
 *   Math.ceil(((attended + n) / (conducted + n)) * 100) >= target
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  roundPct,
  meetsErpTarget,
} from './attendanceHelpers';

/**
 * Validates raw string inputs from the Required Attendance form.
 *
 * BUG-02 fix: class-count fields validated against the raw string so "82.0"
 * is rejected.
 * BUG-03 fix: target field validated against the raw string.
 * BUG-04 fix: futureAvailable field validated against the raw string.
 *
 * @param {string} conductedRaw       - Current classes conducted (required)
 * @param {string} attendedRaw        - Current classes attended  (required)
 * @param {string} targetRaw          - Target attendance %        (required)
 * @param {string} futureAvailableRaw - Future classes available   (optional, may be '')
 * @returns {{
 *   conductedError:       string|null,
 *   attendedError:        string|null,
 *   targetError:          string|null,
 *   futureAvailableError: string|null,
 * }}
 */
export function validateInputs(
  conductedRaw,
  attendedRaw,
  targetRaw,
  futureAvailableRaw,
) {
  let conductedError       = null;
  let attendedError        = null;
  let targetError          = null;
  let futureAvailableError = null;

  const conductedStr       = String(conductedRaw).trim();
  const attendedStr        = String(attendedRaw).trim();
  const targetStr          = String(targetRaw).trim();
  const futureAvailableStr = String(futureAvailableRaw).trim();

  /* ── Current Classes Conducted ── */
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

  /* ── Current Classes Attended ── */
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

  /* ── Target Attendance % ── */
  if (targetStr === '') {
    targetError = 'This field is required.';
  } else if (!isStrictPositiveInteger(targetStr)) {
    const n = Number(targetStr);
    if (!Number.isFinite(n)) {
      targetError = 'Enter a valid percentage.';
    } else if (n <= 0) {
      targetError = 'Must be greater than 0.';
    } else if (n > 100) {
      targetError = 'Cannot exceed 100%.';
    } else {
      targetError = 'Enter a whole number percentage (e.g. 85, not 85.0).';
    }
  } else {
    const n = Number(targetStr);
    if (n > 100) {
      targetError = 'Cannot exceed 100%.';
    }
  }

  /* ── Future Classes Available (optional) ── */
  if (futureAvailableStr !== '') {
    if (!isStrictNonNegativeInteger(futureAvailableStr)) {
      const n = Number(futureAvailableStr);
      if (!Number.isFinite(n)) {
        futureAvailableError = 'Enter a valid number.';
      } else if (n < 0) {
        futureAvailableError = 'Value cannot be negative.';
      } else {
        futureAvailableError = 'Enter a whole number (e.g. 4, not 4.0).';
      }
    }
    // valid non-negative integer — no additional business constraint
  }

  return { conductedError, attendedError, targetError, futureAvailableError };
}

/**
 * Computes the required number of additional consecutive classes to attend.
 *
 * BUG-05 fix:
 * 1. Eligibility uses Math.round (via meetsTarget), not a raw comparison.
 * 2. The minimum x is found by iterating from 0 up to futureAvailable
 *    (or until a solution is found without a cap).
 * 3. Reachability uses the full futureAvailable budget with the rounded rule.
 * 4. finalPct is the exact raw percentage at the found x (UI rounds it for
 *    display).
 *
 * Assumes inputs have already been validated.
 *
 * Return shape:
 *   { kind: 'already_achieved' }
 *   { kind: 'achievable',  required: number, finalPct: number }
 *   { kind: 'impossible',  maxPct:   number|null }
 *
 * @param {number}      conducted       - Current classes conducted (> 0)
 * @param {number}      attended        - Current classes attended (0 <= attended <= conducted)
 * @param {number}      target          - Target percentage (0 < target <= 100, whole number)
 * @param {number|null} futureAvailable - Optional cap on additional classes (null = no cap)
 * @returns {{ kind: string, required?: number, finalPct?: number, maxPct?: number|null }}
 */
export function calculateRequired(conducted, attended, target, futureAvailable) {
  /* Case 1: already at or above target (ERP ceiling rounded) */
  if (meetsErpTarget(attended, conducted, target)) {
    return { kind: 'already_achieved' };
  }

  /*
   * Special case: target === 100
   * Attending any finite number of classes cannot reach 100% when some
   * classes were missed (attended < conducted). Truly impossible.
   */
  if (target === 100) {
    return _impossibleResult(conducted, attended, futureAvailable);
  }

  /*
   * When a future-class cap applies, check whether the target is
   * reachable by attending every available future class.
   */
  if (futureAvailable !== null) {
    const maxAttended  = attended + futureAvailable;
    const maxConducted = conducted + futureAvailable;
    if (!meetsErpTarget(maxAttended, maxConducted, target)) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  /*
   * Closed-form lower bound for CEILING(((A + n) / (C + n)) * 100) >= T:
   *
   * CEILING(x) >= T  <=>  x > T - 1  for integer T
   * ((A + n) / (C + n)) * 100 > T - 1
   * 100 * (A + n) > (T - 1) * (C + n)
   * (101 - T) * n > (T - 1) * C - 100 * A
   *
   * For T <= 100, (101 - T) >= 1.
   * If numerator = (T - 1) * C - 100 * A > 0:
   *   n >= Math.floor(numerator / (101 - T)) + 1
   */
  const numerator = (target - 1) * conducted - 100 * attended;
  const denominator = 101 - target;
  let n = numerator > 0 ? Math.floor(numerator / denominator) + 1 : 0;

  /* Cap n at futureAvailable when a limit is set */
  if (futureAvailable !== null) {
    n = Math.min(n, futureAvailable);
  }

  /* Step up until the ERP ceiling condition is satisfied */
  while (!meetsErpTarget(attended + n, conducted + n, target)) {
    n += 1;
    if (futureAvailable !== null && n > futureAvailable) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  /* Step down to verify the absolute minimum n */
  while (n > 0 && meetsErpTarget(attended + n - 1, conducted + n - 1, target)) {
    n -= 1;
  }

  const finalPct = ((attended + n) / (conducted + n)) * 100;

  return { kind: 'achievable', required: n, finalPct };
}

/**
 * Helper — build an 'impossible' result when the target cannot be reached
 * within the available future classes.
 *
 * @param {number}      conducted
 * @param {number}      attended
 * @param {number|null} futureAvailable
 * @returns {{ kind: 'impossible', maxPct: number|null }}
 */
function _impossibleResult(conducted, attended, futureAvailable) {
  if (futureAvailable === null) {
    /* No cap but target is 100% — truly impossible */
    return { kind: 'impossible', maxPct: null };
  }
  const maxPct =
    ((attended + futureAvailable) / (conducted + futureAvailable)) * 100;
  return { kind: 'impossible', maxPct };
}

/**
 * Formats a raw percentage to a display string with up to 2 decimal places,
 * trimming trailing zeros (e.g. 85.00 → "85", 85.07 → "85.07").
 *
 * @param {number} pct
 * @returns {string}
 */
export function formatPct(pct) {
  return parseFloat(pct.toFixed(2)).toString();
}
