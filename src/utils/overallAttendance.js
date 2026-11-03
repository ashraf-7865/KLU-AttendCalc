/**
 * Overall / LTPS Attendance Calculator — utility functions
 *
 * Weights are based on KLU documented credit allocation.
 * They are NOT confirmed to match the exact KLU ERP attendance formula.
 * Centralised here so they can be updated in one place if needed.
 *
 * Formula:
 *   Overall % = Σ(attended × weight) / Σ(conducted × weight) × 100
 *   Displayed as Math.ceil of the raw value, consistent with Individual calc.
 */

/**
 * Component weight definitions.
 * ONE source of truth for the entire project.
 *
 * @type {Record<string, { label: string; weight: number }>}
 */
export const COMPONENT_CONFIG = {
  L: { label: 'Lecture',    weight: 1.0  },
  T: { label: 'Tutorial',   weight: 1.0  },
  P: { label: 'Practical',  weight: 0.5  },
  S: { label: 'Skill',      weight: 0.25 },
};

/** Ordered list of component keys for consistent rendering. */
export const COMPONENT_KEYS = ['L', 'T', 'P', 'S'];

/**
 * Validates inputs for a single component.
 *
 * @param {string} conductedRaw - Raw string from the conducted input
 * @param {string} attendedRaw  - Raw string from the attended input
 * @returns {{ conductedError: string|null, attendedError: string|null }}
 */
export function validateComponentInputs(conductedRaw, attendedRaw) {
  let conductedError = null;
  let attendedError  = null;

  const conductedStr = String(conductedRaw).trim();
  const attendedStr  = String(attendedRaw).trim();

  /* ── Conducted ── */
  if (conductedStr === '') {
    conductedError = 'This field is required.';
  } else {
    const conducted = Number(conductedStr);
    if (!Number.isFinite(conducted)) {
      conductedError = 'Enter a valid number.';
    } else if (conducted < 0) {
      conductedError = 'Value cannot be negative.';
    } else if (conducted === 0) {
      conductedError = 'Must be greater than 0.';
    } else if (!Number.isInteger(conducted)) {
      conductedError = 'Enter a whole number.';
    }
  }

  /* ── Attended ── */
  if (attendedStr === '') {
    attendedError = 'This field is required.';
  } else {
    const attended  = Number(attendedStr);
    const conducted = Number(conductedStr);

    if (!Number.isFinite(attended)) {
      attendedError = 'Enter a valid number.';
    } else if (attended < 0) {
      attendedError = 'Value cannot be negative.';
    } else if (!Number.isInteger(attended)) {
      attendedError = 'Enter a whole number.';
    } else if (!conductedError && attended > conducted) {
      attendedError = 'Cannot exceed classes conducted.';
    }
  }

  return { conductedError, attendedError };
}

/**
 * Validates all selected components' inputs.
 *
 * @param {string[]} selectedKeys - Array of selected component keys, e.g. ['L', 'P']
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {Record<string, { conductedError: string|null; attendedError: string|null }>}
 */
export function validateAllComponents(selectedKeys, values) {
  const errors = {};
  for (const key of selectedKeys) {
    const { conducted, attended } = values[key] ?? { conducted: '', attended: '' };
    errors[key] = validateComponentInputs(conducted, attended);
  }
  return errors;
}

/**
 * Returns true if the errors object has no errors.
 *
 * @param {Record<string, { conductedError: string|null; attendedError: string|null }>} errors
 * @returns {boolean}
 */
export function hasNoErrors(errors) {
  return Object.values(errors).every(
    ({ conductedError, attendedError }) => !conductedError && !attendedError,
  );
}

/**
 * Computes the weighted overall attendance percentage.
 * Assumes inputs are already validated (all numeric, conducted > 0, attended <= conducted).
 *
 * @param {string[]} selectedKeys
 * @param {Record<string, { conducted: string; attended: string }>} values
 * @returns {number} Percentage as a whole number (Math.ceil applied)
 */
export function calculateOverallAttendance(selectedKeys, values) {
  let weightedAttended  = 0;
  let weightedConducted = 0;

  for (const key of selectedKeys) {
    const { weight } = COMPONENT_CONFIG[key];
    const conducted  = Number(values[key].conducted);
    const attended   = Number(values[key].attended);

    weightedAttended  += attended  * weight;
    weightedConducted += conducted * weight;
  }

  const rawPercentage = (weightedAttended / weightedConducted) * 100;
  return Math.ceil(rawPercentage);
}

/**
 * Returns a status descriptor for the given attendance percentage.
 * Shared logic — identical thresholds to the Individual calculator.
 *
 * @param {number} percentage
 * @returns {{ label: string, level: 'eligible'|'below85'|'below75' }}
 */
export function getAttendanceStatus(percentage) {
  if (percentage >= 85) return { label: 'Eligible',   level: 'eligible' };
  if (percentage >= 75) return { label: 'Below 85%',  level: 'below85'  };
  return                       { label: 'Below 75%',  level: 'below75'  };
}
