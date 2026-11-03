import './Footer.css';

/**
 * Footer
 *
 * Props:
 *   onNavigate(sectionId) — same callback as Header; ensures footer
 *     links navigate home + scroll even when a calculator page is active.
 */
function Footer({ onNavigate }) {
  function handleNavClick(e, sectionId) {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(sectionId);
    }
  }

  return (
    <footer className="footer" id="about" role="contentinfo">
      <div className="container footer__inner">
        <div className="footer__brand">
          <img
            src="/images/klu-attendcalc-logo-transparent.png"
            alt="KLU AttendCalc by Ashraf"
            className="footer__logo-img"
          />
        </div>

        <nav className="footer__links" aria-label="Footer links">
          <a
            href="#feedback"
            className="footer__link"
            onClick={(e) => handleNavClick(e, 'feedback')}
          >
            Leave Feedback
          </a>
          <a
            href="#calculators"
            className="footer__link"
            onClick={(e) => handleNavClick(e, 'calculators')}
          >
            Calculators
          </a>
        </nav>

        <p className="footer__disclaimer">
          This is an independent student project and is not officially affiliated with KLU.
        </p>
      </div>
    </footer>
  );
}

export default Footer;