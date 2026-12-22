/**
 * Required Attendance Calculator — utility functions
 *
 * Rounding & target policy
 * ────────────────────────
 * 1. Targets < 100%:
 *    Uses KLU ERP upward rounding via meetsErpTarget() and ceilPctFromRatio():
 *      CEILING(((attended + n) / (conducted + n)) * 100) >= target
 *    Uses exact integer arithmetic to avoid floating-point rounding drift.
 *
 * 2. Target === 100% (strict mathematical policy):
 *    Exact 100% requires attended === conducted (zero absences).
 *    - If attended === conducted → target already achieved (0 additional classes).
 *    - If attended < conducted   → impossible regardless of future classes attended.
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  ceilPctFromRatio,
  meetsErpTarget,
} from './attendanceHelpers';

/**
 * Validates raw string inputs from the Required Attendance form using strict
 * whole-number notation for all fields.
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
  }

  return { conductedError, attendedError, targetError, futureAvailableError };
}

/**
 * Computes the minimum number of additional consecutive classes to attend
 * to reach the selected target.
 *
 * - Eligibility uses meetsErpTarget() (exact integer ceiling for target < 100;
 *   exact attended === conducted for target === 100).
 * - Reachability respects futureAvailable when provided.
 * - displayFinalPct / maxDisplayPct use exact integer ceiling rounding.
 *
 * Assumes inputs have already been validated.
 *
 * Return shape:
 *   { kind: 'already_achieved', required: 0 }
 *   { kind: 'achievable',  required: number, finalPct: number, displayFinalPct: number }
 *   { kind: 'impossible',  maxPct:   number|null, maxDisplayPct: number|null }
 *
 * @param {number}      conducted       - Current classes conducted (> 0)
 * @param {number}      attended        - Current classes attended (0 <= attended <= conducted)
 * @param {number}      target          - Target percentage (1..100, whole number)
 * @param {number|null} futureAvailable - Optional cap on additional classes (null = no cap)
 * @returns {{ kind: string, required?: number, finalPct?: number, displayFinalPct?: number, maxPct?: number|null, maxDisplayPct?: number|null }}
 */
export function calculateRequired(conducted, attended, target, futureAvailable) {
  /* Case 1: already at or above target (exact equality for 100%, ERP ceiling for < 100%) */
  if (meetsErpTarget(attended, conducted, target)) {
    return { kind: 'already_achieved', required: 0 };
  }

  /*
   * Case 2: target === 100 with at least one missed class (attended < conducted).
   * Exact 100% can never be recovered by attending finite future classes.
   * Return maxPct: null so the UI displays the exact 100% impossible message
   * without contradicting itself via ceiling-rounded maxDisplayPct === 100%.
   */
  if (target === 100) {
    return { kind: 'impossible', maxPct: null, maxDisplayPct: null };
  }

  /*
   * Case 3: When a future-class cap applies, check whether the target is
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
   * Closed-form lower bound for CEILING(((A + n) / (C + n)) * 100) >= T (1 <= T <= 99):
   *   100 * (A + n) > (T - 1) * (C + n)
   *   (101 - T) * n > (T - 1) * C - 100 * A
   */
  const numerator = (target - 1) * conducted - 100 * attended;
  const denominator = 101 - target;
  let n = numerator > 0 ? Math.floor(numerator / denominator) + 1 : 0;

  if (futureAvailable !== null) {
    n = Math.min(n, futureAvailable);
  }

  /* Verify exact integer ERP ceiling condition */
  while (!meetsErpTarget(attended + n, conducted + n, target)) {
    n += 1;
    if (futureAvailable !== null && n > futureAvailable) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  /* Step down to guarantee the absolute minimum n */
  while (n > 0 && meetsErpTarget(attended + n - 1, conducted + n - 1, target)) {
    n -= 1;
  }

  const finalPct = ((attended + n) / (conducted + n)) * 100;
  const displayFinalPct = ceilPctFromRatio(attended + n, conducted + n);

  return { kind: 'achievable', required: n, finalPct, displayFinalPct };
}

/**
 * Helper — build an 'impossible' result when the target cannot be reached
 * within the available future classes.
 *
 * @param {number}      conducted
 * @param {number}      attended
 * @param {number|null} futureAvailable
 * @returns {{ kind: 'impossible', maxPct: number|null, maxDisplayPct: number|null }}
 */
function _impossibleResult(conducted, attended, futureAvailable) {
  if (futureAvailable === null) {
    return { kind: 'impossible', maxPct: null, maxDisplayPct: null };
  }
  const maxAttended  = attended + futureAvailable;
  const maxConducted = conducted + futureAvailable;
  const maxPct = (maxAttended / maxConducted) * 100;
  const maxDisplayPct = ceilPctFromRatio(maxAttended, maxConducted);
  return { kind: 'impossible', maxPct, maxDisplayPct };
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
