/**
 * Bunk Attendance Calculator — utility functions
 *
 * Rounding & target policy
 * ────────────────────────
 * 1. Targets < 100%:
 *    Target eligibility uses KLU ERP upward rounding via meetsErpTarget() and
 *    ceilPctFromRatio() (exact integer arithmetic):
 *      CEILING((attended / (conducted + x)) * 100) >= target
 *
 *    Example:
 *      conducted = 38, attended = 29, target = 75
 *      • miss 1: 29/39 = 74.36% → ERP ceil = 75% ≥ 75% ✓
 *      • miss 2: 29/40 = 72.50% → ERP ceil = 73% < 75% ✗
 *      → bunkable = 1
 *
 * 2. Target === 100% (strict mathematical policy):
 *    Exact 100% requires attended === conducted (zero absences).
 *    - If attended === conducted → bunkable = 0 (missing even 1 drops below 100%).
 *    - If attended < conducted   → below_target (exact 100% cannot be met/recovered).
 *
 * 3. Target === 1% edge case:
 *    With ceiling rounding, any attended >= 1 yields CEILING((A / (C + x)) * 100) >= 1
 *    for all finite x, so bunkable is returned as null (unlimited) to avoid an infinite loop.
 */

import {
  isStrictPositiveInteger,
  isStrictNonNegativeInteger,
  ceilPctFromRatio,
  meetsErpTarget,
} from './attendanceHelpers';

/**
 * Validates raw string inputs from the Bunk Calculator form using strict
 * whole-number notation.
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

  return { conductedError, attendedError, targetError };
}

/**
 * Computes the maximum number of additional classes that can be missed while
 * keeping attendance at or above the selected target.
 *
 * Assumes inputs have already been validated.
 *
 * Return shapes:
 *   { kind: 'below_target', currentPct: number, currentDisplayPct: number }
 *   { kind: 'result', bunkable: number|null, finalPct: number, finalDisplayPct: number, currentPct: number, currentDisplayPct: number }
 *
 * @param {number} conducted - Current classes conducted (> 0)
 * @param {number} attended  - Current classes attended (0 <= attended <= conducted)
 * @param {number} target    - Target percentage (1..100, whole number)
 * @returns {{ kind: string, bunkable?: number|null, finalPct?: number, finalDisplayPct?: number, currentPct: number, currentDisplayPct: number }}
 */
export function calculateBunkable(conducted, attended, target) {
  const currentPct = (attended / conducted) * 100;
  const currentDisplayPct = ceilPctFromRatio(attended, conducted);

  /* Already below target (exact equality required for 100%, ERP ceiling for < 100%) */
  if (!meetsErpTarget(attended, conducted, target)) {
    return { kind: 'below_target', currentPct, currentDisplayPct };
  }

  /* Special case: target === 100 (attended === conducted).
   * Missing even one class drops exact attendance below 100%. */
  if (target === 100) {
    return {
      kind: 'result',
      bunkable: 0,
      finalPct: currentPct,
      finalDisplayPct: 100,
      currentPct,
      currentDisplayPct: 100,
    };
  }

  /* Special case: target === 1 with attended >= 1.
   * Under ceiling rounding, A / (C + x) * 100 > 0 always rounds up to >= 1%. */
  if (target === 1) {
    return {
      kind: 'result',
      bunkable: null,
      finalPct: 1,
      finalDisplayPct: 1,
      currentPct,
      currentDisplayPct,
    };
  }

  /*
   * Closed-form upper bound for CEILING((A / (C + x)) * 100) >= T (2 <= T <= 99):
   *   100 * A > (T - 1) * (C + x)
   *   x < (100 * A) / (T - 1) - C
   */
  const rawX = (attended * 100) / (target - 1) - conducted;
  let x = Math.max(0, Math.floor(rawX));

  /* Step up while the next absence still satisfies the exact ERP ceiling rule */
  while (meetsErpTarget(attended, conducted + x + 1, target)) {
    x += 1;
  }

  /* Step down to guarantee the largest valid integer x */
  while (x > 0 && !meetsErpTarget(attended, conducted + x, target)) {
    x -= 1;
  }

  const finalPct = (attended / (conducted + x)) * 100;
  const finalDisplayPct = ceilPctFromRatio(attended, conducted + x);

  return {
    kind: 'result',
    bunkable: x,
    finalPct,
    finalDisplayPct,
    currentPct,
    currentDisplayPct,
  };
}
