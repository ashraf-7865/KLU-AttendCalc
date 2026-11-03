import CalculatorCard from './CalculatorCard';
import {
  IconUser,
  IconLayers,
  IconCalendarTrend,
  IconTarget,
  IconCalendarMinus,
  IconCalendarGrid,
} from './Icons';
import './CalculatorGrid.css';

/* ── Group 1: CHECK YOUR ATTENDANCE ── */
const CHECK_CALCULATORS = [
  {
    id: 'individual',
    ordinal: '01',
    icon: <IconUser />,
    title: 'Individual Attendance',
    description:
      'Calculate attendance percentage for a single subject using total classes conducted and attended.',
  },
  {
    id: 'ltps',
    ordinal: '02',
    icon: <IconLayers />,
    title: 'Overall / LTPS Attendance',
    description:
      'Combine Lecture, Tutorial, Practical, and Skill components into one weighted overall attendance percentage.',
  },
];

/* ── Group 2: PROJECT FUTURE & DECIDE ── */
const DECIDE_CALCULATORS = [
  {
    id: 'future',
    ordinal: '01',
    icon: <IconCalendarTrend />,
    title: 'Future Attendance',
    description:
      'Project what your attendance percentage will be after attending or missing a set of upcoming classes.',
  },
  {
    id: 'required',
    ordinal: '02',
    icon: <IconTarget />,
    title: 'Required Attendance',
    description:
      'Find out how many consecutive classes you need to attend to reach or maintain a target percentage.',
  },
  {
    id: 'bunk',
    ordinal: '03',
    icon: <IconCalendarMinus />,
    title: 'Bunk Calculator',
    description:
      'Calculate the maximum classes you can safely miss while staying at or above your attendance threshold.',
  },
];

function CalculatorGrid({ onOpenCalculator }) {
  return (
    <section id="calculators" className="calc-grid-section" aria-labelledby="calc-grid-heading">
      <div className="container">

        {/* Section header */}
        <div className="calc-grid-section__header">
          <h2 className="calc-grid-section__heading" id="calc-grid-heading">
            Calculators
          </h2>
          <p className="calc-grid-section__subheading">
            Pick the right tool for what you need to find out.
          </p>
        </div>

        {/* ── Group 1: CHECK ── */}
        <div className="calc-group">
          <div className="calc-group__label-row">
            <span className="calc-group__step" aria-hidden="true">01</span>
            <span className="calc-group__label">Check your attendance</span>
          </div>
          <div className="calc-grid calc-grid--2col" role="list">
            {CHECK_CALCULATORS.map((calc) => (
              <div key={calc.id} role="listitem">
                <CalculatorCard
                  id={calc.id}
                  icon={calc.icon}
                  title={calc.title}
                  description={calc.description}
                  ordinal={calc.ordinal}
                  onOpen={onOpenCalculator}
                />
              </div>
            ))}
          </div>
        </div>

        {/* ── Group 2: PROJECT & DECIDE ── */}
        <div className="calc-group">
          <div className="calc-group__label-row">
            <span className="calc-group__step" aria-hidden="true">02</span>
            <span className="calc-group__label">Project future &amp; decide</span>
          </div>
          <div className="calc-grid calc-grid--3col" role="list">
            {DECIDE_CALCULATORS.map((calc) => (
              <div key={calc.id} role="listitem">
                <CalculatorCard
                  id={calc.id}
                  icon={calc.icon}
                  title={calc.title}
                  description={calc.description}
                  ordinal={calc.ordinal}
                  onOpen={onOpenCalculator}
                />
              </div>
            ))}
          </div>
        </div>

        {/* ── Group 3: PLAN (featured) ── */}
        <div className="calc-group">
          <div className="calc-group__label-row">
            <span className="calc-group__step" aria-hidden="true">03</span>
            <span className="calc-group__label">Plan ahead</span>
          </div>
          <div
            className="calc-card-featured"
            role="region"
            aria-labelledby="calc-card-title-future-planner"
          >
            <div className="calc-card-featured__left">
              <div className="calc-card-featured__meta">
                <span className="calc-card-featured__ordinal" aria-hidden="true">03</span>
                <span className="calc-card-featured__badge">Multi-component</span>
              </div>
              <h2 className="calc-card-featured__title" id="calc-card-title-future-planner">
                Future Attendance Planner
              </h2>
              <p className="calc-card-featured__description">
                Create and compare multiple class-attendance scenarios for subjects with L / T / P / S
                components. Project your weighted overall attendance across different plans so you
                can make the right decision before it happens.
              </p>
            </div>
            <div className="calc-card-featured__right">
              <button
                id="open-calc-future-planner"
                className="calc-card-featured__btn"
                onClick={() => onOpenCalculator && onOpenCalculator('future-planner')}
                aria-label="Open Future Attendance Planner"
              >
                Open Planner
                <span className="calc-card-featured__btn-arrow" aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}

export default CalculatorGrid;
