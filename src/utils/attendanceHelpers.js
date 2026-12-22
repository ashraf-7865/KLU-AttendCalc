/**
 * attendanceHelpers.js — Shared validation, rounding, status, and eligibility helpers
 *
 * Rounding & eligibility policy (KLU ERP)
 * ───────────────────────────────────────
 * 1. DISPLAY & ERP ELIGIBILITY (< 100%) — ceilPctFromRatio() / meetsErpTarget()
 *    Attendance percentages are ceiling-rounded (upward) to whole numbers,
 *    matching observed KLU Student ERP and Parent ERP display behaviour:
 *
 *      72.34% → 73%    72.63% → 73%    79.17% → 80%    72.00% → 72%
 *
 *    Exact integer arithmetic is used in ceilPctFromRatio(numerator, denominator)
 *    to avoid IEEE-754 floating-point errors from (numerator / denominator) * 100
 *    (e.g. (28 / 50) * 100 === 56.00000000000001 → wrong Math.ceil = 57, whereas
 *    ceilPctFromRatio(28, 50) === 56).
 *
 * 2. 100% ATTENDANCE POLICY (exact)
 *    A 100% target mathematically requires attended === conducted (zero absences).
 *    If even one class has been missed (attended < conducted), exact 100% cannot
 *    be achieved regardless of future classes attended.
 *
 *    meetsErpTarget(attended, conducted, 100) therefore returns true ONLY when
 *    attended === conducted.
 */

/**
 * Returns true when the raw input string represents a non-negative integer
 * in strict whole-number notation (no decimal point, no leading sign,
 * no scientific notation).
 *
 * Allowed:  "0", "1", "82", "100", "36"
 * Rejected: "82.0", "82.5", "-1", "1e2", "", " "
 *
 * @param {string} str - Already-trimmed raw input string
 * @returns {boolean}
 */
export function isStrictNonNegativeInteger(str) {
  return /^\d+$/.test(str);
}

/**
 * Returns true when the raw input string represents a positive integer
 * in strict whole-number notation (no decimal point).
 *
 * Allowed:  "1", "82", "100"
 * Rejected: "0", "82.0", "-1", "1e2", ""
 *
 * @param {string} str - Already-trimmed raw input string
 * @returns {boolean}
 */
export function isStrictPositiveInteger(str) {
  return /^[1-9]\d*$/.test(str);
}

/**
 * Computes CEILING((numerator / denominator) * 100) using exact integer
 * arithmetic whenever both arguments are safe integers.
 *
 * Examples:
 *   ceilPctFromRatio(28, 50)  → 56  (avoids float bug 56.00000000000001 → 57)
 *   ceilPctFromRatio(7, 50)   → 14  (avoids float bug 14.000000000000002 → 15)
 *   ceilPctFromRatio(7, 25)   → 28  (avoids float bug 28.000000000000004 → 29)
 *   ceilPctFromRatio(29, 39)  → 75  (74.3589... → 75)
 *   ceilPctFromRatio(19, 24)  → 80  (79.1666... → 80)
 *   ceilPctFromRatio(18, 25)  → 72  (72.00 exact → 72)
 *
 * For LTPS weighted totals, pass scaled integer totals (L×4, T×4, P×2, S×1).
 *
 * @param {number} numerator   - Attended count or scaled weighted attended (>= 0)
 * @param {number} denominator - Conducted count or scaled weighted conducted (> 0)
 * @returns {number} Whole-number ceiling percentage
 */
export function ceilPctFromRatio(numerator, denominator) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) return 0;
  if (denominator <= 0 || numerator <= 0) return 0;

  if (
    Number.isSafeInteger(numerator) &&
    Number.isSafeInteger(denominator) &&
    numerator <= Math.floor((Number.MAX_SAFE_INTEGER - (denominator - 1)) / 100)
  ) {
    return Math.floor((numerator * 100 + denominator - 1) / denominator);
  }

  return Math.ceil((numerator / denominator) * 100);
}

/**
 * Rounds a raw percentage value upward to a whole number (Math.ceil).
 * Prefer ceilPctFromRatio(numerator, denominator) when exact counts are known.
 *
 * @param {number} rawPct - e.g. 85.4167
 * @returns {number}      - e.g. 86
 */
export function roundPct(rawPct) {
  return Math.ceil(rawPct);
}

/**
 * Alias for roundPct — makes display rounding intent explicit at call sites.
 *
 * @param {number} rawPct
 * @returns {number}
 */
export function displayPct(rawPct) {
  return Math.ceil(rawPct);
}

/**
 * Returns true when attendance meets or exceeds the selected target percentage.
 *
 * - For target === 100: requires exact 100% (attended === conducted).
 * - For target < 100:   uses exact integer ERP ceiling rounding:
 *                       ceilPctFromRatio(attended, conducted) >= target
 *
 * @param {number} attended  - Attended class count (>= 0)
 * @param {number} conducted - Conducted class count (> 0)
 * @param {number} target    - Whole-number target percentage (1..100)
 * @returns {boolean}
 */
export function meetsErpTarget(attended, conducted, target) {
  if (conducted <= 0 || attended < 0 || target <= 0) return false;
  if (target === 100) return attended === conducted;
  return ceilPctFromRatio(attended, conducted) >= target;
}

/**
 * Shared attendance status thresholds for whole-number ERP percentages.
 *
 * @param {number} percentage - Whole-number attendance percentage
 * @returns {{ label: string, level: 'eligible'|'below85'|'below75' }}
 */
export function getAttendanceStatus(percentage) {
  if (percentage >= 85) return { label: 'Eligible',  level: 'eligible' };
  if (percentage >= 75) return { label: 'Below 85%', level: 'below85'  };
  return                       { label: 'Below 75%', level: 'below75'  };
}
