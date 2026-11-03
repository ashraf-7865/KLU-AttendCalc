/**
 * attendanceHelpers.js — Shared validation and rounding helpers
 *
 * Rounding policy
 * ───────────────
 * TWO distinct rounding contexts exist in this app:
 *
 * 1. DISPLAY  — roundPct() / displayPct()
 *    Attendance percentages shown to the user are ceiling-rounded (Math.ceil).
 *    This matches the observed KLU Student ERP and Parent ERP display behaviour:
 *
 *      41/48 × 100 = 85.4167% → Math.ceil → 86  (displayed as 86%)
 *      41/48 × 100 = 85.000%  → Math.ceil → 85  (displayed as 85%)
 *      27/38 × 100 = 71.0526% → Math.ceil → 72  (displayed as 72%)
 *
 * 2. ELIGIBILITY — meetsTarget()
 *    Target-gate decisions use Math.round (standard half-up rounding) so that
 *    the bunk and required calculators correctly determine the maximum classes
 *    that can be missed / the minimum classes that must be attended:
 *
 *      22/26 × 100 = 84.615…% → Math.round → 85  (meets an 85% target ✓)
 *      22/27 × 100 = 81.481…% → Math.round → 81  (does NOT meet 85% target ✗)
 *
 * roundPct() and displayPct() are intentionally the same function (Math.ceil)
 * and serve as the single authoritative display-rounding call throughout the
 * app.  meetsTarget() always uses Math.round independently.
 */

/**
 * Returns true when the raw input string represents a non-negative integer
 * in strict whole-number notation (no decimal point, no leading sign other
 * than an optional minus, no scientific notation).
 *
 * Crucially this rejects "82.0", "82.5", "1e2", etc. even though
 * Number("82.0") === 82 and Number.isInteger(82) === true.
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
 * Rejected: "0", "82.0", "-1", ""
 *
 * @param {string} str - Already-trimmed raw input string
 * @returns {boolean}
 */
export function isStrictPositiveInteger(str) {
  return /^[1-9]\d*$/.test(str);
}

/**
 * Rounds a raw attendance percentage to a whole number for DISPLAY purposes
 * using ceiling rounding (Math.ceil), matching the observed KLU ERP behaviour.
 *
 * Examples:
 *   85.4167 → 86   (85.001 → 86)   (85.000 → 85)   (71.0526 → 72)
 *
 * @param {number} rawPct - e.g. 85.4167
 * @returns {number}      - e.g. 86
 */
export function roundPct(rawPct) {
  return Math.ceil(rawPct);
}

/**
 * Alias for roundPct — makes the display intent explicit at call sites.
 *
 * @param {number} rawPct
 * @returns {number}
 */
export function displayPct(rawPct) {
  return Math.ceil(rawPct);
}

/**
 * Returns true when the attendance meets or exceeds the target.
 *
 * Uses Math.round (half-up) for eligibility decisions — intentionally
 * independent of the Math.ceil display rounding in roundPct()/displayPct().
 * This preserves correct bunk calculation boundaries.
 *
 * @param {number} attended  - Attended class count
 * @param {number} conducted - Conducted class count (> 0)
 * @param {number} target    - Whole-number target percentage (e.g. 85)
 * @returns {boolean}
 */
export function meetsTarget(attended, conducted, target) {
  return Math.round((attended / conducted) * 100) >= target;
}

/**
 * Returns true when the ERP-displayed attendance meets or exceeds target.
 *
 * Uses Math.ceil (upward rounding) matching KLU ERP's whole-number display rule:
 *   CEILING((attended / conducted) * 100) >= target
 *
 * Used by Required Attendance Calculator so students are told the minimum
 * classes needed for KLU ERP to actually display their target percentage.
 *
 * @param {number} attended  - Attended class count
 * @param {number} conducted - Conducted class count (> 0)
 * @param {number} target    - Whole-number target percentage (e.g. 75)
 * @returns {boolean}
 */
export function meetsErpTarget(attended, conducted, target) {
  if (conducted <= 0 || attended < 0 || target <= 0) return false;
  return Math.ceil((attended / conducted) * 100) >= target;
}
