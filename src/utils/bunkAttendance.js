/**
 * Bunk Attendance Calculator — utility functions
 *
 * Rounding policy (BUG-01 fix)
 * ────────────────────────────
 * Target eligibility is decided using Math.round (standard half-up rounding),
 * matching the observed Parent ERP behaviour.  For example:
 *
 *   22/26 × 100 = 84.615…% → Math.round → 85  ✓ meets an 85% target
 *   22/27 × 100 = 81.481…% → Math.round → 81  ✗ below an 85% target
 *
 * The maximum bunk count is the largest x ≥ 0 such that
 *   Math.round((A / (C + x)) × 100) ≥ T
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  roundPct,
  meetsTarget,
} from './attendanceHelpers';

/**
 * Validates raw string inputs from the Bunk Calculator form.
 *
 * BUG-02 fix: class-count fields are validated against the raw string before
 * numeric conversion so that "82.0" is rejected (Number("82.0") === 82 is an
 * integer but the notation is not a whole number).
 *
 * BUG-03 fix: the target field is likewise validated against the raw string.
 *
 * @param {string} conductedRaw - Current classes conducted (required)
 * @param {string} attendedRaw  - Current classes attended  (required)
 * @param {string} targetRaw    - Target attendance %        (required)
 * @returns {{
 *   conductedError: string|null,
 *   attendedError:  string|null,
 *   targetError:    string|null,
 * }}
 */
export function validateInputs(conductedRaw, attendedRaw, targetRaw) {
  let conductedError = null;
  let attendedError  = null;
  let targetError    = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();
  const targetStr    = String(targetRaw).trim();

  /* ── Current Classes Conducted ── */
  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    // rejects decimals like "82.0", negatives, and zero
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
    // string is a valid non-negative integer — check business rules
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
    // rejects "85.0", "85.5", "0", negatives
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

  return { conductedError, attendedError, targetError };
}

/**
 * Computes the maximum number of additional classes that can be missed
 * while keeping the *rounded* attendance at or above the target percentage.
 *
 * BUG-01 fix: eligibility is now decided by Math.round (via meetsTarget),
 * not by a raw floating-point comparison.  This means, for example:
 *
 *   conducted=24, attended=22, target=85
 *   • miss 1: 22/25 = 88.0% → round → 88 ≥ 85 ✓
 *   • miss 2: 22/26 = 84.615…% → round → 85 ≥ 85 ✓
 *   • miss 3: 22/27 = 81.481…% → round → 81 < 85 ✗
 *   → bunkable = 2
 *
 * Assumes inputs have already been validated.
 *
 * Return shapes:
 *   { kind: 'below_target', currentPct: number }
 *   { kind: 'result', bunkable: number, finalPct: number, currentPct: number }
 *
 * @param {number} conducted - Current classes conducted (> 0)
 * @param {number} attended  - Current classes attended (0 <= attended <= conducted)
 * @param {number} target    - Target percentage (0 < target <= 100, whole number)
 * @returns {{ kind: string, bunkable?: number, finalPct?: number, currentPct: number }}
 */
export function calculateBunkable(conducted, attended, target) {
  const currentPct = (attended / conducted) * 100;

  /* Case: already below target (using rounded comparison) — cannot bunk anything */
  if (!meetsTarget(attended, conducted, target)) {
    return { kind: 'below_target', currentPct };
  }

  /* Special case: target === 100
   * Any additional missed class makes rounded attendance < 100%.
   * Always 0 bunkable classes. */
  if (target === 100) {
    return { kind: 'result', bunkable: 0, finalPct: currentPct, currentPct };
  }

  /*
   * Closed-form upper bound (based on raw comparison, used as starting point):
   *   x <= (A * 100 / T) - C
   *
   * We then verify using the rounded rule and step down if needed, or step up
   * to find a higher x if the closed form was conservative.
   */
  const rawX = (attended * 100) / target - conducted;
  let x = Math.max(0, Math.floor(rawX));

  /* Step up: see if we can miss even more classes (closed form may be conservative
   * when rounding pushes the boundary up) */
  while (meetsTarget(attended, conducted + x + 1, target)) {
    x += 1;
  }

  /* Step down: guard against floating-point over-estimation */
  while (x > 0 && !meetsTarget(attended, conducted + x, target)) {
    x -= 1;
  }

  const finalPct = (attended / (conducted + x)) * 100;

  return { kind: 'result', bunkable: x, finalPct, currentPct };
}
