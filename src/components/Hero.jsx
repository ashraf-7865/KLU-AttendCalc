import './Hero.css';

function Hero() {
  return (
    <section className="hero" aria-label="Hero section">
      <div className="container hero__inner">

        {/* ── Left: copy + CTAs ── */}
        <div className="hero__left">
          <p className="hero__eyebrow">For KLU Students</p>
          <h1 className="hero__heading">
            Know your attendance.<br />
            Plan what comes next.
          </h1>
          <p className="hero__description">
            Six precision tools to check attendance, project future scenarios,
            find required classes, and plan ahead — all in one place.
            Designed for accurate KLU attendance calculations.
          </p>
          <div className="hero__actions">
            <a href="#calculators" className="hero__cta hero__cta--primary">
              Explore Calculators
              <span aria-hidden="true">↓</span>
            </a>
            <a href="#feedback" className="hero__cta hero__cta--secondary">
              Leave Feedback
            </a>
          </div>
        </div>

        {/* ── Right: static attendance preview (decorative, aria-hidden) ── */}
        <div className="hero__right" aria-hidden="true">
          <div className="hero__preview">
            <p className="hero__preview-eyebrow">Attendance Check</p>
            <div className="hero__preview-pct">82%</div>
            <p className="hero__preview-detail">41 attended · 50 conducted</p>
            <div className="hero__preview-status hero__preview-status--below85">
              <span className="hero__preview-dot"></span>
              Below target (85%)
            </div>
            <div className="hero__preview-rule"></div>
            <p className="hero__preview-insight">
              Attend <strong>10 more classes</strong> to reach 85%
            </p>
          </div>
        </div>

      </div>
    </section>
  );
}

export default Hero;
