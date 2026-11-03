/**
 * Icons.jsx — Icons for KLU AttendCalc
 *
 * BRAND MARK (IconBrand):
 *   Vertical geometric construction — three graduated bars
 *   ascending left-to-right, unified by a single crossbar.
 *   The negative space between the two left bars forms a
 *   subtle abstract "A" — a quiet nod to Ashraf.
 *   Works at 16 px (favicon) through 60 px (launch screen).
 *   Single teal / currentColor treatment — no gradients.
 *
 * CALCULATOR ICONS:
 *   PNG images from /assets/calculator-icons/.
 *   Each component renders an <img> tag; the container
 *   controls sizing so images scale without distortion.
 *
 * Usage: <IconBrand className="some-class" aria-hidden="true" />
 */

/* PNG paths — served from the Vite public directory */
const ICON_PATHS = {
  individual:    '/assets/calculator-icons/individual-attendance.png',
  overall:       '/assets/calculator-icons/overall-attendance.png',
  future:        '/assets/calculator-icons/future-attendance.png',
  required:      '/assets/calculator-icons/required-attendance.png',
  bunk:          '/assets/calculator-icons/bunk-calculator.png',
  futurePlanner: '/assets/calculator-icons/future-attendance-planner.png',
};

/* ─────────────────────────────────────────────
   BRAND MARK — KLU AttendCalc
   ───────────────────────────────────────────────
   Three-shape architectural mark (reference image):

     ①  Short standalone left pillar
     ②  Tall center pillar — the left leg of an "A"
     ③  Right arch — apex shared with ②, sweeps
         outward and descends to the baseline;
         the gap between ② and ③ is the "A"
         in negative space

   All shapes: filled, currentColor, no stroke.
   Works cleanly from 16 px (favicon) to 60 px (launch).
   ───────────────────────────────────────────── */
export function IconBrand(props) {
  /*
   * SVG recreation of the KLU AttendCalc reference logo mark.
   *
   * viewBox: 0 0 56 56   — enough resolution to hit all pixels cleanly
   *
   * The mark is three solid teal/currentColor shapes:
   *
   *  ①  Left pillar  — shortest, leftmost column
   *  ②  Center pillar — tallest column, forms the left leg of the "A"
   *  ③  Right arch   — thick curved leg; inner edge shares apex with ②,
   *                     outer edge sweeps right then curves back down.
   *                     Negative space between ② and ③ = the open "A".
   *
   * All three shapes are filled; no stroke.
   * currentColor lets the theme control teal vs. white vs. dark.
   */
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 56 56"
      fill="currentColor"
      stroke="none"
      {...props}
      aria-hidden="true"
    >
      {/* ① Left pillar: x=0, top≈y=22, bottom=y=52, width=9 */}
      <rect x="0" y="22" width="9" height="30" rx="1.2" />

      {/* ② Center pillar: x=13, top=y=4, bottom=y=52, width=9 */}
      <rect x="13" y="4" width="9" height="48" rx="1.2" />

      {/*
        ③ Right arch — built as a filled polygon/path.

        Reference silhouette analysis:
          - Inner-left edge: starts at the top of the center pillar (22, 4),
            runs nearly straight down-right then curves outward.
          - Outer edge: starts at same apex (22, 4), curves aggressively
            outward-right (control ~56, 4) then sweeps down to (56, 52).
          - Bottom: two feet — outer foot at (56, 52), inner foot at (44, 52).
          - Inner return edge: curves back up from (44, 52) to (22, 4)
            via control (~38, 12) — this sets the arch's consistent thickness.

        Negative-space triangle between ② right edge (x=22) and ③ inner edge:
          top (y=4): 0 gap  — they meet at the shared apex
          mid (y=28): ~10 px gap
          bottom (y=52): ~22 px gap  — the spread legs of the "A"
      */}
      <path d="
        M 22 4
        C 56 4 56 52 56 52
        L 44 52
        C 44 52 38 12 22 4
        Z
      " />
    </svg>
  );
}

/* ─────────────────────────────────────────────
   CALCULATOR ICONS — six PNG images
   Each component renders an <img> pointing to
   /assets/calculator-icons/<name>.png.
   The container (card or page header) controls
   the display size; object-fit ensures no distortion.
   ───────────────────────────────────────────── */

/**
 * 1. Individual Attendance
 */
export function IconUser(props) {
  return (
    <img
      src={ICON_PATHS.individual}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/**
 * 2. Overall / LTPS Attendance
 */
export function IconLayers(props) {
  return (
    <img
      src={ICON_PATHS.overall}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/**
 * 3. Future Attendance
 */
export function IconCalendarTrend(props) {
  return (
    <img
      src={ICON_PATHS.future}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/**
 * 4. Required Attendance
 */
export function IconTarget(props) {
  return (
    <img
      src={ICON_PATHS.required}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/**
 * 5. Bunk Calculator
 */
export function IconCalendarMinus(props) {
  return (
    <img
      src={ICON_PATHS.bunk}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/**
 * 6. Future Attendance Planner
 */
export function IconCalendarGrid(props) {
  return (
    <img
      src={ICON_PATHS.futurePlanner}
      alt=""
      className="calc-icon-img"
      draggable="false"
      {...props}
    />
  );
}

/* ─────────────────────────────────────────────
   LEGACY ALIAS — kept so any import that still
   references IconBarChart compiles without error.
   ───────────────────────────────────────────── */
export { IconBrand as IconBarChart };
