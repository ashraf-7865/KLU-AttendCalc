/**
 * KLU AttendCalc — Automated Tests
 *
 * Self-contained CommonJS test script. No test framework required.
 * Run with:  node tests\attendCalc.test.cjs
 *
 * Covers:
 *   • attendanceHelpers  (isStrictNonNegativeInteger, isStrictPositiveInteger, roundPct, meetsTarget)
 *   • bunkAttendance     (validateInputs, calculateBunkable)         — BUG-01, BUG-02, BUG-03
 *   • individualAttendance (validateInputs)                          — BUG-02
 *   • futureAttendance   (validateInputs)                            — BUG-02
 *   • requiredAttendance (validateInputs, calculateRequired)         — BUG-02/03/04, BUG-05
 *
 * NOTE: the source files are ES modules (import/export).  To avoid a build
 * step this test file re-implements the same functions inline.  Any time the
 * source logic changes, this file must be kept in sync.
 */

'use strict';

/* ─────────────────────────────────────────────────────────────────────────────
 * Inline re-implementations of the helpers and utilities under test
 * ─────────────────────────────────────────────────────────────────────────── */

// ── attendanceHelpers ──────────────────────────────────────────────────────

function isStrictNonNegativeInteger(str) {
  return /^\d+$/.test(str);
}

function isStrictPositiveInteger(str) {
  return /^[1-9]\d*$/.test(str);
}

function roundPct(rawPct) {
  return Math.ceil(rawPct);
}

function meetsTarget(attended, conducted, target) {
  return Math.round((attended / conducted) * 100) >= target;
}

function meetsErpTarget(attended, conducted, target) {
  if (conducted <= 0 || attended < 0 || target <= 0) return false;
  return Math.ceil((attended / conducted) * 100) >= target;
}

// ── bunkAttendance.validateInputs ──────────────────────────────────────────

function bunkValidateInputs(conductedRaw, attendedRaw, targetRaw) {
  let conductedError = null;
  let attendedError  = null;
  let targetError    = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();
  const targetStr    = String(targetRaw).trim();

  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    const n = Number(conductedStr);
    if (!Number.isFinite(n))  conductedError = 'Enter a valid number.';
    else if (n <= 0)          conductedError = 'Must be greater than 0.';
    else                      conductedError = 'Enter a whole number (e.g. 50, not 50.0).';
  }

  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(attendedStr)) {
    const n = Number(attendedStr);
    if (!Number.isFinite(n)) attendedError = 'Enter a valid number.';
    else if (n < 0)          attendedError = 'Value cannot be negative.';
    else                     attendedError = 'Enter a whole number (e.g. 36, not 36.0).';
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);
    if (!conductedError && attended > conducted)
      attendedError = 'Cannot exceed total classes conducted.';
  }

  if (targetStr === '') {
    targetError = 'This field is required.';
  } else if (!isStrictPositiveInteger(targetStr)) {
    const n = Number(targetStr);
    if (!Number.isFinite(n)) targetError = 'Enter a valid percentage.';
    else if (n <= 0)         targetError = 'Must be greater than 0.';
    else if (n > 100)        targetError = 'Cannot exceed 100%.';
    else                     targetError = 'Enter a whole number percentage (e.g. 85, not 85.0).';
  } else {
    const n = Number(targetStr);
    if (n > 100) targetError = 'Cannot exceed 100%.';
  }

  return { conductedError, attendedError, targetError };
}

// ── bunkAttendance.calculateBunkable ──────────────────────────────────────

function calculateBunkable(conducted, attended, target) {
  const currentPct = (attended / conducted) * 100;

  if (!meetsTarget(attended, conducted, target)) {
    return { kind: 'below_target', currentPct };
  }

  if (target === 100) {
    return { kind: 'result', bunkable: 0, finalPct: currentPct, currentPct };
  }

  const rawX = (attended * 100) / target - conducted;
  let x = Math.max(0, Math.floor(rawX));

  // Step up
  while (meetsTarget(attended, conducted + x + 1, target)) {
    x += 1;
  }
  // Step down
  while (x > 0 && !meetsTarget(attended, conducted + x, target)) {
    x -= 1;
  }

  const finalPct = (attended / (conducted + x)) * 100;
  return { kind: 'result', bunkable: x, finalPct, currentPct };
}

// ── requiredAttendance.validateInputs ──────────────────────────────────────

function reqValidateInputs(conductedRaw, attendedRaw, targetRaw, futureAvailableRaw) {
  let conductedError       = null;
  let attendedError        = null;
  let targetError          = null;
  let futureAvailableError = null;

  const conductedStr       = String(conductedRaw).trim();
  const attendedStr        = String(attendedRaw).trim();
  const targetStr          = String(targetRaw).trim();
  const futureAvailableStr = String(futureAvailableRaw).trim();

  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    const n = Number(conductedStr);
    if (!Number.isFinite(n))  conductedError = 'Enter a valid number.';
    else if (n <= 0)          conductedError = 'Must be greater than 0.';
    else                      conductedError = 'Enter a whole number (e.g. 50, not 50.0).';
  }

  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(attendedStr)) {
    const n = Number(attendedStr);
    if (!Number.isFinite(n)) attendedError = 'Enter a valid number.';
    else if (n < 0)          attendedError = 'Value cannot be negative.';
    else                     attendedError = 'Enter a whole number (e.g. 36, not 36.0).';
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);
    if (!conductedError && attended > conducted)
      attendedError = 'Cannot exceed total classes conducted.';
  }

  if (targetStr === '') {
    targetError = 'This field is required.';
  } else if (!isStrictPositiveInteger(targetStr)) {
    const n = Number(targetStr);
    if (!Number.isFinite(n)) targetError = 'Enter a valid percentage.';
    else if (n <= 0)         targetError = 'Must be greater than 0.';
    else if (n > 100)        targetError = 'Cannot exceed 100%.';
    else                     targetError = 'Enter a whole number percentage (e.g. 85, not 85.0).';
  } else {
    const n = Number(targetStr);
    if (n > 100) targetError = 'Cannot exceed 100%.';
  }

  if (futureAvailableStr !== '') {
    if (!isStrictNonNegativeInteger(futureAvailableStr)) {
      const n = Number(futureAvailableStr);
      if (!Number.isFinite(n)) futureAvailableError = 'Enter a valid number.';
      else if (n < 0)          futureAvailableError = 'Value cannot be negative.';
      else                     futureAvailableError = 'Enter a whole number (e.g. 4, not 4.0).';
    }
  }

  return { conductedError, attendedError, targetError, futureAvailableError };
}

// ── requiredAttendance.calculateRequired ──────────────────────────────────

function _impossibleResult(conducted, attended, futureAvailable) {
  if (futureAvailable === null) return { kind: 'impossible', maxPct: null };
  const maxPct = ((attended + futureAvailable) / (conducted + futureAvailable)) * 100;
  return { kind: 'impossible', maxPct };
}

function calculateRequired(conducted, attended, target, futureAvailable) {
  if (meetsErpTarget(attended, conducted, target)) {
    return { kind: 'already_achieved' };
  }

  if (target === 100) {
    return _impossibleResult(conducted, attended, futureAvailable);
  }

  if (futureAvailable !== null) {
    const maxAttended  = attended + futureAvailable;
    const maxConducted = conducted + futureAvailable;
    if (!meetsErpTarget(maxAttended, maxConducted, target)) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  const numerator = (target - 1) * conducted - 100 * attended;
  const denominator = 101 - target;
  let x = numerator > 0 ? Math.floor(numerator / denominator) + 1 : 0;

  if (futureAvailable !== null) {
    x = Math.min(x, futureAvailable);
  }

  while (!meetsErpTarget(attended + x, conducted + x, target)) {
    x += 1;
    if (futureAvailable !== null && x > futureAvailable) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  while (x > 0 && meetsErpTarget(attended + x - 1, conducted + x - 1, target)) {
    x -= 1;
  }

  const finalPct = ((attended + x) / (conducted + x)) * 100;
  return { kind: 'achievable', required: x, finalPct };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Minimal test runner
 * ─────────────────────────────────────────────────────────────────────────── */

let passed = 0;
let failed = 0;
const failures = [];

function expect(label, actual, expected) {
  const ok =
    typeof expected === 'object' && expected !== null
      ? JSON.stringify(actual) === JSON.stringify(expected)
      : actual === expected;

  if (ok) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    const msg = `  ✗ ${label}\n      expected: ${JSON.stringify(expected)}\n      actual:   ${JSON.stringify(actual)}`;
    failures.push(msg);
    console.error(msg);
  }
}

function section(title) {
  console.log(`\n── ${title} ──`);
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Test suites
 * ─────────────────────────────────────────────────────────────────────────── */

section('attendanceHelpers — isStrictNonNegativeInteger');
expect('"0" accepted',   isStrictNonNegativeInteger('0'),    true);
expect('"1" accepted',   isStrictNonNegativeInteger('1'),    true);
expect('"82" accepted',  isStrictNonNegativeInteger('82'),   true);
expect('"100" accepted', isStrictNonNegativeInteger('100'),  true);
expect('"82.0" rejected',  isStrictNonNegativeInteger('82.0'),  false);
expect('"82.5" rejected',  isStrictNonNegativeInteger('82.5'),  false);
expect('"82.2" rejected',  isStrictNonNegativeInteger('82.2'),  false);
expect('"-1" rejected',    isStrictNonNegativeInteger('-1'),    false);
expect('"" rejected',      isStrictNonNegativeInteger(''),      false);
expect('" " rejected',     isStrictNonNegativeInteger(' '),     false);
expect('"1e2" rejected',   isStrictNonNegativeInteger('1e2'),   false);

section('attendanceHelpers — isStrictPositiveInteger');
expect('"1" accepted',   isStrictPositiveInteger('1'),    true);
expect('"82" accepted',  isStrictPositiveInteger('82'),   true);
expect('"100" accepted', isStrictPositiveInteger('100'),  true);
expect('"0" rejected',   isStrictPositiveInteger('0'),    false);
expect('"82.0" rejected',isStrictPositiveInteger('82.0'), false);
expect('"82.5" rejected',isStrictPositiveInteger('82.5'), false);
expect('"-1" rejected',  isStrictPositiveInteger('-1'),   false);
expect('"" rejected',    isStrictPositiveInteger(''),     false);

section('attendanceHelpers — roundPct (ERP display rule: Math.ceil)');
// Exact integers: ceil of an exact integer is itself
expect('85.000 → 85',  roundPct(85.000), 85);
expect('72.000 → 72',  roundPct(72.000), 72);
// Specified ERP bug-report cases
expect('85.4167 → 86', roundPct(85.4167), 86);
expect('85.001 → 86',  roundPct(85.001),  86);
expect('71.0526 → 72', roundPct(71.0526), 72);
expect('72.5 → 73',    roundPct(72.5),    73);
// Additional boundary checks
expect('84.615 → 85',  roundPct(84.615), 85);
expect('84.001 → 85',  roundPct(84.001), 85);
expect('69.444 → 70',  roundPct(69.444), 70);

section('attendanceHelpers — meetsTarget');
expect('22/26 meets 85',  meetsTarget(22, 26, 85), true);   // 84.615 → 85
expect('22/27 misses 85', meetsTarget(22, 27, 85), false);  // 81.48  → 81
expect('22/24 meets 85',  meetsTarget(22, 24, 85), true);   // 91.67  → 92
expect('22/25 meets 85',  meetsTarget(22, 25, 85), true);   // 88.0   → 88
expect('25/36 misses 73', meetsTarget(25, 36, 73), false);  // 69.44  → 69
expect('29/40 meets 73',  meetsTarget(29, 40, 73), true);   // 72.5   → 73
expect('29/40 misses 74', meetsTarget(29, 40, 74), false);  // 72.5   → 73

/* ── BUG-01: Bunk calculator — maximum classes missed ── */
section('BUG-01 — calculateBunkable: conducted=24, attended=22, target=85');
{
  const r = calculateBunkable(24, 22, 85);
  expect('kind is "result"',   r.kind,     'result');
  expect('bunkable === 2',     r.bunkable, 2);

  // Verify by hand: miss 1 → 22/25=88%→88≥85 ✓
  expect('22/25 meets 85', meetsTarget(22, 25, 85), true);
  // Miss 2 → 22/26=84.615%→85≥85 ✓
  expect('22/26 meets 85', meetsTarget(22, 26, 85), true);
  // Miss 3 → 22/27=81.48%→81<85 ✗
  expect('22/27 misses 85', meetsTarget(22, 27, 85), false);
}

section('BUG-01 — calculateBunkable: already below target');
{
  const r = calculateBunkable(36, 25, 85); // 69.4% → 69 < 85
  expect('kind is "below_target"', r.kind, 'below_target');
}

section('BUG-01 — calculateBunkable: bunkable=0 (right at boundary)');
{
  // 22/27 → 81% < 85 → already below; but let's use exactly at boundary
  // 17/20 = 85% → meets 85%; miss 1: 17/21=80.95→81<85 → bunkable=0
  const r = calculateBunkable(20, 17, 85);
  expect('kind is "result"',   r.kind,     'result');
  expect('bunkable === 0',     r.bunkable, 0);
}

section('BUG-01 — calculateBunkable: target=100');
{
  const r = calculateBunkable(10, 10, 100);
  expect('kind is "result"',  r.kind,     'result');
  expect('bunkable === 0',    r.bunkable, 0);
}

/* ── BUG-02: Class-count validation — bunk form ── */
section('BUG-02 — bunkValidateInputs: class-count strict notation');
expect('"82" conducted accepted',   bunkValidateInputs('82',  '0',  '75').conductedError, null);
expect('"82.0" conducted rejected', bunkValidateInputs('82.0','0',  '75').conductedError !== null, true);
expect('"82.5" conducted rejected', bunkValidateInputs('82.5','0',  '75').conductedError !== null, true);
expect('"82.2" conducted rejected', bunkValidateInputs('82.2','0',  '75').conductedError !== null, true);
expect('"0" conducted rejected',    bunkValidateInputs('0',   '0',  '75').conductedError !== null, true);
expect('"82" attended accepted',    bunkValidateInputs('82',  '82', '75').attendedError,  null);
expect('"82.0" attended rejected',  bunkValidateInputs('82',  '82.0','75').attendedError !== null, true);
expect('"0" attended accepted',     bunkValidateInputs('82',  '0',  '75').attendedError,  null);
expect('attended > conducted err',  bunkValidateInputs('10',  '12', '75').attendedError !== null, true);
expect('empty conducted error',     bunkValidateInputs('',    '0',  '75').conductedError !== null, true);
expect('empty attended error',      bunkValidateInputs('82',  '',   '75').attendedError  !== null, true);

/* ── BUG-03: Target percentage validation — bunk form ── */
section('BUG-03 — bunkValidateInputs: target strict notation');
expect('"75" target accepted',   bunkValidateInputs('82', '0', '75').targetError,  null);
expect('"85" target accepted',   bunkValidateInputs('82', '0', '85').targetError,  null);
expect('"100" target accepted',  bunkValidateInputs('82', '0', '100').targetError, null);
expect('"85.0" target rejected', bunkValidateInputs('82', '0', '85.0').targetError !== null, true);
expect('"85.5" target rejected', bunkValidateInputs('82', '0', '85.5').targetError !== null, true);
expect('"0" target rejected',    bunkValidateInputs('82', '0', '0').targetError !== null,   true);
expect('"101" target rejected',  bunkValidateInputs('82', '0', '101').targetError !== null, true);
expect('empty target error',     bunkValidateInputs('82', '0', '').targetError !== null,    true);

/* ── BUG-02/03: Required form validation ── */
section('BUG-02/03/04 — reqValidateInputs: strict notation');
expect('"36" conducted accepted',   reqValidateInputs('36','25','75','').conductedError, null);
expect('"36.0" conducted rejected', reqValidateInputs('36.0','25','75','').conductedError !== null, true);
expect('"25" attended accepted',    reqValidateInputs('36','25','75','').attendedError,  null);
expect('"25.0" attended rejected',  reqValidateInputs('36','25.0','75','').attendedError !== null, true);
expect('"75" target accepted',      reqValidateInputs('36','25','75','').targetError,    null);
expect('"75.0" target rejected',    reqValidateInputs('36','25','75.0','').targetError !== null, true);
expect('"4" futureAvail accepted',  reqValidateInputs('36','25','75','4').futureAvailableError, null);
expect('"4.0" futureAvail rejected',reqValidateInputs('36','25','75','4.0').futureAvailableError !== null, true);
expect('"4.2" futureAvail rejected',reqValidateInputs('36','25','75','4.2').futureAvailableError !== null, true);
expect('blank futureAvail accepted',reqValidateInputs('36','25','75','').futureAvailableError, null);
expect('"-1" futureAvail rejected', reqValidateInputs('36','25','75','-1').futureAvailableError !== null, true);

/* ── Required attendance calculation (ERP Upward Rounding) ── */
section('calculateRequired: ERP upward rounding — conducted=38, attended=28, target=75 (Known Example)');
{
  const r = calculateRequired(38, 28, 75, null);
  expect('target 75: kind is "achievable"', r.kind, 'achievable');
  expect('target 75: required === 1', r.required, 1);
  expect('target 75: Math.ceil(finalPct) === 75', Math.ceil(r.finalPct), 75);
}

section('calculateRequired: conducted=36, attended=25, future=4');

// Target 72%: minimum x needed
// x=0: 25/36=69.44→70 <72; x=1: 26/37=70.27→71 <72; x=2: 27/38=71.05→72 >=72 ✓
{
  const r = calculateRequired(36, 25, 72, 4);
  expect('target 72: kind is "achievable"', r.kind, 'achievable');
  expect('target 72: required === 2', r.required, 2);
  expect('target 72: finalPct > 71', r.finalPct > 71, true);
}

// Target 73%: x=3: 28/39=71.79→72 <73; x=4: 29/40=72.5→73 >=73 ✓
{
  const r = calculateRequired(36, 25, 73, 4);
  expect('target 73: kind is "achievable"', r.kind, 'achievable');
  expect('target 73: required === 4', r.required, 4);
  expect('target 73: finalPct ≈ 72.5', Math.abs(r.finalPct - 72.5) < 0.001, true);
}

// Target 74%: 29/40=72.5→73<74 → impossible
{
  const r = calculateRequired(36, 25, 74, 4);
  expect('target 74: kind is "impossible"', r.kind, 'impossible');
  expect('target 74: displayPct(maxPct) rounds to 73', roundPct(r.maxPct), 73);
}

section('calculateRequired: already achieved');
{
  const r = calculateRequired(36, 32, 85, null); // 32/36=88.8→89≥85
  expect('already achieved', r.kind, 'already_achieved');
}

section('calculateRequired: no cap, unreachable only at 100%');
{
  const r = calculateRequired(36, 25, 100, null);
  expect('target 100 unreachable', r.kind, 'impossible');
  expect('maxPct null (no cap)', r.maxPct, null);
}

section('calculateRequired: boundary case (near rounding edge)');
{
  // 22/26=84.615→85 — already at 85% target with ceil
  const r = calculateRequired(26, 22, 85, null);
  expect('22/26 already meets 85', r.kind, 'already_achieved');
}

{
  // 22/27=81.48→82 — below 85, need to find x
  // x=1: 23/28=82.14→83; x=2: 24/29=82.75→83; x=3: 25/30=83.33→84;
  // x=4: 26/31=83.87→84; x=5: 27/32=84.375→85 >= 85 ✓
  const r = calculateRequired(27, 22, 85, null);
  expect('22/27 below 85: kind achievable', r.kind, 'achievable');
  expect('22/27 below 85: required 5',      r.required, 5);
}

section('calculateRequired: required < available (not all needed)');
{
  // 25/36 needs 2 for 72%, but 4 are available
  const r = calculateRequired(36, 25, 72, 4);
  expect('required 2 < available 4', r.required < 4, true);
}

/* ── Summary ── */
console.log(`\n══════════════════════════════════════════`);
console.log(`Results: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('\nFailed tests:');
  failures.forEach(f => console.error(f));
  process.exit(1);
} else {
  console.log('All tests passed ✓');
}
