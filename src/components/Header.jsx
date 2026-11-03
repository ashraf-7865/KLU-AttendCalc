import './Header.css';
/**
 * Header
 *
 * Props:
 *   onNavigate(sectionId) — called when a nav link is clicked.
 *   App.jsx uses this to return to the homepage and then scroll
 *   to the right section. Plain #hash links only work when the
 *   homepage sections are in the DOM; the callback handles the
 *   calculator-page case.
 */
function Header({ onNavigate }) {
  function handleNavClick(e, sectionId) {
    e.preventDefault();

    if (onNavigate) {
      onNavigate(sectionId);
    }
  }

  return (
    <header className="header">
      <div className="container header__inner">
        <div className="header__brand">
          {/* Logo — always returns to homepage top */}
          <a
            href="/"
            className="header__logo-link"
            aria-label="KLU AttendCalc Home"
            onClick={(e) => {
              e.preventDefault();

              if (onNavigate) {
                onNavigate('top');
              }
            }}
          >
            <img
              src="/images/klu-attendcalc-logo-transparent.png"
              alt="KLU AttendCalc"
              className="header__logo-img"
            />
          </a>
        </div>

        <nav
          className="header__nav"
          aria-label="Main navigation"
        >
          <a
            href="#calculators"
            className="header__nav-link"
            onClick={(e) =>
              handleNavClick(e, 'calculators')
            }
          >
            Calculators
          </a>

          <a
            href="#feedback"
            className="header__nav-link"
            onClick={(e) =>
              handleNavClick(e, 'feedback')
            }
          >
            Feedback
          </a>

          <a
            href="#about"
            className="header__nav-link"
            onClick={(e) =>
              handleNavClick(e, 'about')
            }
          >
            About
          </a>
        </nav>
      </div>
    </header>
  );
}

export default Header;