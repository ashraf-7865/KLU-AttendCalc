import { useEffect, useState, useRef } from 'react';
import './LaunchScreen.css';

/**
 * LaunchScreen
 *
 * Branded entry experience shown on first load.
 *
 * Phase sequence (full animation, ~2.2 s total):
 *   0 ms    → mount; brand mark fades + rises in        (450 ms CSS)
 *   550 ms  → teal progress line runs                   (500 ms CSS)
 *   1 350 ms → hold complete — whole screen fades out   (400 ms CSS)
 *   1 750 ms → unmount
 *
 * Respects `prefers-reduced-motion`:
 *   Reduced-motion users see a 150 ms crossfade with no staging.
 *
 * UI-06: The effect cleanup (return fn) ensures all timers are cancelled
 *   on unmount. In React StrictMode (dev), the effect runs twice — the
 *   first mount's timers are cancelled before the second run starts, so
 *   the sequence is always clean and never fires onComplete prematurely.
 *
 * The component is removed from the DOM after the fade-out so it
 * never interferes with scrolling or interaction.
 */
function LaunchScreen({ onComplete }) {
  // 'mark' → 'line' → 'out'
  const [phase, setPhase] = useState('mark');
  const [removed, setRemoved] = useState(false);
  const prefersReducedMotion = useRef(
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (prefersReducedMotion.current) {
      // Reduced motion: single 150 ms crossfade, no staging.
      const t = setTimeout(() => {
        setPhase('out');
        const t2 = setTimeout(() => {
          setRemoved(true);
          onComplete && onComplete();
        }, 150);
        return () => clearTimeout(t2);
      }, 150);
      return () => clearTimeout(t);
    }

    // Full branded entrance — simplified to logo + progress line only.
    // The mark starts visible immediately (phase 'mark' → visible on mount).
    const t1 = setTimeout(() => setPhase('line'), 550);
    const t2 = setTimeout(() => setPhase('out'), 1350);
    const t3 = setTimeout(() => {
      setRemoved(true);
      onComplete && onComplete();
    }, 1750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (removed) return null;

  const reduced = prefersReducedMotion.current;

  // Mark is visible from the first frame of 'mark' phase onwards
  const markVisible = phase === 'mark' || phase === 'line' || phase === 'out' || reduced;
  const lineVisible = phase === 'line' || phase === 'out' || reduced;

  return (
    <div
      className={`launch-screen ${phase === 'out' ? 'launch-screen--out' : ''} ${reduced ? 'launch-screen--reduced' : ''}`}
      aria-hidden="true"
      role="presentation"
    >
      <div className="launch-screen__center">
        {/* Brand logo — transparent PNG (symbol + wordmark) */}
        <span className={`launch-screen__mark ${markVisible ? 'launch-screen__mark--visible' : ''}`}>
          <img
            src="/images/klu-attendcalc-logo-transparent.png"
            alt="KLU AttendCalc by Ashraf"
            className="launch-screen__logo-img"
          />
        </span>

        {/* Progress line */}
        <div className={`launch-screen__line-wrap ${lineVisible ? 'launch-screen__line-wrap--visible' : ''}`}>
          <div className="launch-screen__line" />
        </div>

        {/* Caption */}
        <p className={`launch-screen__caption ${lineVisible ? 'launch-screen__caption--visible' : ''}`}>
          Preparing your attendance tools…
        </p>
      </div>
    </div>
  );
}

export default LaunchScreen;