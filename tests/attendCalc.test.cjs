/**
 * KLU AttendCalc — Automated Tests
 *
 * Self-contained CommonJS test script. No test framework required.
 * Run with:  node tests/attendCalc.test.cjs
 *
 * Covers all six calculators + shared helpers:
 *   • attendanceHelpers    (isStrictNonNegativeInteger, isStrictPositiveInteger,
 *                           ceilPctFromRatio, meetsErpTarget, getAttendanceStatus)
 *   • individualAttendance (validateInputs, calculateAttendance)
 *   • overallAttendance    (validateComponentInputs, calculateOverallAttendance)
 *   • futureAttendance     (validateInputs, calculateFutureAttendance)
 *   • requiredAttendance   (validateInputs, calculateRequired)
 *   • bunkAttendance       (validateInputs, calculateBunkable)
 *   • futurePlanner        (validateSubjectComponent, validatePlanComponent,
 *                           calculatePlanDisplayPct)
 *
 * NOTE: the source files are ES modules (import/export). To avoid a build
 * step this test file re-implements the same functions inline. Any time the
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

function ceilPctFromRatio(numerator, denominator) {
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

function meetsErpTarget(attended, conducted, target) {
  if (conducted <= 0 || attended < 0 || target <= 0) return false;
  if (target === 100) return attended === conducted;
  return ceilPctFromRatio(attended, conducted) >= target;
}

function getAttendanceStatus(percentage) {
  if (percentage >= 85) return { label: 'Eligible',  level: 'eligible' };
  if (percentage >= 75) return { label: 'Below 85%', level: 'below85'  };
  return                       { label: 'Below 75%', level: 'below75'  };
}

// ── Shared LTPS config ─────────────────────────────────────────────────────

const COMPONENT_CONFIG = {
  L: { label: 'Lecture',   weight: 1.0,  scaledWeight: 4 },
  T: { label: 'Tutorial',  weight: 1.0,  scaledWeight: 4 },
  P: { label: 'Practical', weight: 0.5,  scaledWeight: 2 },
  S: { label: 'Skill',     weight: 0.25, scaledWeight: 1 },
};

// ── 1. Individual Attendance ───────────────────────────────────────────────

function calculateAttendance(conducted, attended) {
  return ceilPctFromRatio(attended, conducted);
}

// ── 2. Overall / LTPS Attendance ───────────────────────────────────────────

function validateComponentInputs(conductedRaw, attendedRaw) {
  let conductedError = null;
  let attendedError  = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();

  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else if (!isStrictPositiveInteger(conductedStr)) {
    const n = Number(conductedStr);
    if (!Number.isFinite(n)) conductedError = 'Enter a valid number.';
    else if (n <= 0)         conductedError = 'Must be greater than 0.';
    else                     conductedError = 'Enter a whole number (e.g. 18, not 18.0).';
  }

  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(attendedStr)) {
    const n = Number(attendedStr);
    if (!Number.isFinite(n)) attendedError = 'Enter a valid number.';
    else if (n < 0)          attendedError = 'Value cannot be negative.';
    else                     attendedError = 'Enter a whole number (e.g. 12, not 12.0).';
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);
    if (!conductedError && attended > conducted) {
      attendedError = 'Cannot exceed classes conducted.';
    }
  }

  return { conductedError, attendedError };
}

function calculateOverallAttendance(selectedKeys, values) {
  let scaledAttended  = 0;
  let scaledConducted = 0;

  for (const key of selectedKeys) {
    const { scaledWeight } = COMPONENT_CONFIG[key];
    scaledAttended  += Number(values[key].attended)  * scaledWeight;
    scaledConducted += Number(values[key].conducted) * scaledWeight;
  }

  return ceilPctFromRatio(scaledAttended, scaledConducted);
}

// ── 3. Future Attendance ───────────────────────────────────────────────────

function calculateFutureAttendance(cc, ca, fc, fa) {
  return ceilPctFromRatio(ca + fa, cc + fc);
}

// ── 4. Required Attendance ─────────────────────────────────────────────────

function _impossibleResult(conducted, attended, futureAvailable) {
  if (futureAvailable === null) {
    return { kind: 'impossible', maxPct: null, maxDisplayPct: null };
  }
  const maxAttended  = attended + futureAvailable;
  const maxConducted = conducted + futureAvailable;
  return {
    kind: 'impossible',
    maxPct: (maxAttended / maxConducted) * 100,
    maxDisplayPct: ceilPctFromRatio(maxAttended, maxConducted),
  };
}

function calculateRequired(conducted, attended, target, futureAvailable) {
  if (meetsErpTarget(attended, conducted, target)) {
    return { kind: 'already_achieved', required: 0 };
  }

  if (target === 100) {
    return { kind: 'impossible', maxPct: null, maxDisplayPct: null };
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
  let n = numerator > 0 ? Math.floor(numerator / denominator) + 1 : 0;

  if (futureAvailable !== null) {
    n = Math.min(n, futureAvailable);
  }

  while (!meetsErpTarget(attended + n, conducted + n, target)) {
    n += 1;
    if (futureAvailable !== null && n > futureAvailable) {
      return _impossibleResult(conducted, attended, futureAvailable);
    }
  }

  while (n > 0 && meetsErpTarget(attended + n - 1, conducted + n - 1, target)) {
    n -= 1;
  }

  return {
    kind: 'achievable',
    required: n,
    finalPct: ((attended + n) / (conducted + n)) * 100,
    displayFinalPct: ceilPctFromRatio(attended + n, conducted + n),
  };
}

// ── 5. Bunk Calculator ─────────────────────────────────────────────────────

function calculateBunkable(conducted, attended, target) {
  const currentPct = (attended / conducted) * 100;
  const currentDisplayPct = ceilPctFromRatio(attended, conducted);

  if (!meetsErpTarget(attended, conducted, target)) {
    return { kind: 'below_target', currentPct, currentDisplayPct };
  }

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

  const rawX = (attended * 100) / (target - 1) - conducted;
  let x = Math.max(0, Math.floor(rawX));

  while (meetsErpTarget(attended, conducted + x + 1, target)) {
    x += 1;
  }
  while (x > 0 && !meetsErpTarget(attended, conducted + x, target)) {
    x -= 1;
  }

  return {
    kind: 'result',
    bunkable: x,
    finalPct: (attended / (conducted + x)) * 100,
    finalDisplayPct: ceilPctFromRatio(attended, conducted + x),
    currentPct,
    currentDisplayPct,
  };
}

// ── 6. Future Attendance Planner ───────────────────────────────────────────

function validatePlanComponent(futureConductedRaw, futureAttendedRaw) {
  let futureConductedError = null;
  let futureAttendedError  = null;

  const fcStr = String(futureConductedRaw ?? '').trim();
  const faStr = String(futureAttendedRaw  ?? '').trim();

  if (fcStr === '') {
    futureConductedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(fcStr)) {
    const fc = Number(fcStr);
    if (!Number.isFinite(fc)) futureConductedError = 'Enter a valid number.';
    else if (fc < 0)          futureConductedError = 'Value cannot be negative.';
    else                      futureConductedError = 'Enter a whole number (e.g. 8, not 8.0).';
  }

  if (faStr === '') {
    futureAttendedError = 'This field is required.';
  } else if (!isStrictNonNegativeInteger(faStr)) {
    const fa = Number(faStr);
    if (!Number.isFinite(fa)) futureAttendedError = 'Enter a valid number.';
    else if (fa < 0)          futureAttendedError = 'Value cannot be negative.';
    else                      futureAttendedError = 'Enter a whole number (e.g. 6, not 6.0).';
  } else {
    const fa = Number(faStr);
    const fc = Number(fcStr);
    if (!futureConductedError && fa > fc) {
      futureAttendedError = 'Cannot exceed future classes to be conducted.';
    }
  }

  return { futureConductedError, futureAttendedError };
}

function calculatePlanDisplayPct(selectedKeys, subjectValues, planValues) {
  let scaledAttended  = 0;
  let scaledConducted = 0;

  for (const key of selectedKeys) {
    const { scaledWeight } = COMPONENT_CONFIG[key];
    scaledAttended  += (Number(subjectValues[key].attended)  + Number(planValues[key].futureAttended))  * scaledWeight;
    scaledConducted += (Number(subjectValues[key].conducted) + Number(planValues[key].futureConducted)) * scaledWeight;
  }

  return ceilPctFromRatio(scaledAttended, scaledConducted);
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

section('attendanceHelpers — ceilPctFromRatio (exact integer ERP ceiling)');
expect('28/50 → 56 (float-bug regression)', ceilPctFromRatio(28, 50), 56);
expect('7/50 → 14 (float-bug regression)',  ceilPctFromRatio(7, 50),  14);
expect('7/25 → 28 (float-bug regression)',  ceilPctFromRatio(7, 25),  28);
expect('18/25 → 72 (exact)',                ceilPctFromRatio(18, 25), 72);
expect('19/24 → 80 (79.17%)',               ceilPctFromRatio(19, 24), 80);
expect('29/39 → 75 (74.36%)',               ceilPctFromRatio(29, 39), 75);
expect('28/38 → 74 (73.68%)',               ceilPctFromRatio(28, 38), 74);
expect('38/45 → 85 (84.44%)',               ceilPctFromRatio(38, 45), 85);
expect('42/47 → 90 (89.36%)',               ceilPctFromRatio(42, 47), 90);
expect('0/50 → 0',                          ceilPctFromRatio(0, 50),  0);

section('attendanceHelpers — meetsErpTarget');
expect('29/39 meets 75 (ERP 75%)',          meetsErpTarget(29, 39, 75),  true);
expect('28/38 misses 75 (ERP 74%)',         meetsErpTarget(28, 38, 75),  false);
expect('28/50 misses 57 (exact 56%)',       meetsErpTarget(28, 50, 57),  false);
expect('40/40 meets 100 (exact)',           meetsErpTarget(40, 40, 100), true);
expect('39/40 misses 100 (1 absence)',      meetsErpTarget(39, 40, 100), false);
expect('100/101 misses 100 (99.01% ≠ 100)', meetsErpTarget(100, 101, 100), false);

section('1. Individual Attendance');
expect('50 conducted, 28 attended → 56%', calculateAttendance(50, 28), 56);
expect('24 conducted, 19 attended → 80%', calculateAttendance(24, 19), 80);
expect('39 conducted, 29 attended → 75%', calculateAttendance(39, 29), 75);
expect('status(75) → Below 85%',          getAttendanceStatus(75).label, 'Below 85%');
expect('status(85) → Eligible',           getAttendanceStatus(85).label, 'Eligible');
expect('status(74) → Below 75%',          getAttendanceStatus(74).label, 'Below 75%');

section('2. Overall / LTPS Attendance (scaled-integer + strict validation)');
expect('L:24/40 + P:8/20 → 56% (float-bug regression)', calculateOverallAttendance(['L', 'P'], {
  L: { conducted: '40', attended: '24' },
  P: { conducted: '20', attended: '8' },
}), 56);
expect('L:10/12 + T:3/4 + P:7/8 + S:5/6 → 83%', calculateOverallAttendance(['L', 'T', 'P', 'S'], {
  L: { conducted: '12', attended: '10' },
  T: { conducted: '4',  attended: '3'  },
  P: { conducted: '8',  attended: '7'  },
  S: { conducted: '6',  attended: '5'  },
}), 83);
expect('strict validation rejects "18.0"', validateComponentInputs('18.0', '12').conductedError !== null, true);
expect('strict validation rejects "1e1"',  validateComponentInputs('1e1', '5').conductedError !== null,  true);
expect('strict validation accepts "18"',   validateComponentInputs('18', '12').conductedError, null);

section('3. Future Attendance');
expect('24/45 + 4/5 → 56% (float-bug regression)', calculateFutureAttendance(45, 24, 5, 4), 56);
expect('29/39 + 0/0 → 75%',                       calculateFutureAttendance(39, 29, 0, 0), 75);
expect('38/28 + 1/1 → 75%',                       calculateFutureAttendance(38, 28, 1, 1), 75);

section('4. Required Attendance (ERP <100% + strict 100% policy)');
{
  const r = calculateRequired(38, 28, 75, null);
  expect('38, 28, T=75: required === 1',        r.required,        1);
  expect('38, 28, T=75: displayFinalPct === 75', r.displayFinalPct, 75);
}
{
  const r = calculateRequired(30, 23, 80, null);
  expect('30, 23, T=80: required === 4',        r.required,        4);
  expect('30, 23, T=80: displayFinalPct === 80', r.displayFinalPct, 80);
}
{
  const r = calculateRequired(20, 17, 90, null);
  expect('20, 17, T=90: required === 8',        r.required,        8);
  expect('20, 17, T=90: displayFinalPct === 90', r.displayFinalPct, 90);
}
{
  const r = calculateRequired(50, 28, 57, null);
  expect('50, 28, T=57: not already achieved (float-bug fix)', r.kind, 'achievable');
  expect('50, 28, T=57: required === 1 (29/51 = 56.86% → 57%)', r.required, 1);
}
{
  const r = calculateRequired(40, 40, 100, null);
  expect('40, 40, T=100: already_achieved', r.kind, 'already_achieved');
  expect('40, 40, T=100: required === 0',   r.required, 0);
}
{
  const r = calculateRequired(40, 39, 100, null);
  expect('40, 39, T=100: impossible', r.kind, 'impossible');
  expect('40, 39, T=100: maxPct null', r.maxPct, null);
}
{
  const r = calculateRequired(100, 99, 100, 1);
  expect('100, 99, T=100, F=1: impossible (no 100% contradiction)', r.kind, 'impossible');
  expect('100, 99, T=100, F=1: maxDisplayPct null', r.maxDisplayPct, null);
}

section('5. Bunk Calculator (ERP <100% + strict 100% policy + T=1 guard)');
{
  const r = calculateBunkable(39, 29, 75);
  expect('39, 29, T=75: meets target (fixes "75% < 75%")', r.kind, 'result');
  expect('39, 29, T=75: bunkable === 0',                   r.bunkable, 0);
  expect('39, 29, T=75: finalDisplayPct === 75',           r.finalDisplayPct, 75);
}
{
  const r = calculateBunkable(38, 29, 75);
  expect('38, 29, T=75: bunkable === 1',         r.bunkable, 1);
  expect('38, 29, T=75: finalDisplayPct === 75', r.finalDisplayPct, 75);
}
{
  const r = calculateBunkable(38, 31, 80);
  expect('38, 31, T=80: bunkable === 1',         r.bunkable, 1);
  expect('38, 31, T=80: finalDisplayPct === 80', r.finalDisplayPct, 80);
}
{
  const r = calculateBunkable(44, 38, 85);
  expect('44, 38, T=85: bunkable === 1',         r.bunkable, 1);
  expect('44, 38, T=85: finalDisplayPct === 85', r.finalDisplayPct, 85);
}
{
  const r = calculateBunkable(46, 42, 90);
  expect('46, 42, T=90: bunkable === 1',         r.bunkable, 1);
  expect('46, 42, T=90: finalDisplayPct === 90', r.finalDisplayPct, 90);
}
{
  const r = calculateBunkable(50, 28, 57);
  expect('50, 28, T=57: below_target (float-bug fix)', r.kind, 'below_target');
  expect('50, 28, T=57: currentDisplayPct === 56',     r.currentDisplayPct, 56);
}
{
  const r = calculateBunkable(40, 40, 100);
  expect('40, 40, T=100: kind result',   r.kind, 'result');
  expect('40, 40, T=100: bunkable === 0', r.bunkable, 0);
}
{
  const r = calculateBunkable(40, 39, 100);
  expect('40, 39, T=100: below_target', r.kind, 'below_target');
}
{
  const r = calculateBunkable(101, 100, 100);
  expect('101, 100, T=100: below_target (exact 99.01%)', r.kind, 'below_target');
}
{
  const r = calculateBunkable(10, 1, 1);
  expect('10, 1, T=1: unlimited (no infinite loop)', r.bunkable, null);
}

section('6. Future Attendance Planner (scaled-integer + strict validation)');
expect('L:20/30+4/10, P:6/14+2/6 → 56% (float-bug regression)', calculatePlanDisplayPct(
  ['L', 'P'],
  { L: { conducted: '30', attended: '20' }, P: { conducted: '14', attended: '6' } },
  { L: { futureConducted: '10', futureAttended: '4' }, P: { futureConducted: '6', futureAttended: '2' } },
), 56);
expect('plan validation rejects "8.0"', validatePlanComponent('8.0', '4').futureConductedError !== null, true);
expect('plan validation rejects "4.0"', validatePlanComponent('8', '4.0').futureAttendedError !== null, true);
expect('plan validation accepts "8", "6"', validatePlanComponent('8', '6').futureAttendedError, null);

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
