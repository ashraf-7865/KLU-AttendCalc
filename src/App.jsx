import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header.jsx';
import Hero from './components/Hero';
import CalculatorGrid from './components/CalculatorGrid';
import FeedbackForm from './components/FeedbackForm';
import ComingSoonModal from './components/ComingSoonModal';
import LaunchScreen from './components/LaunchScreen';
import IndividualCalculatorPage from './pages/IndividualCalculatorPage';
import OverallCalculatorPage from './pages/OverallCalculatorPage';
import FutureCalculatorPage from './pages/FutureCalculatorPage';
import RequiredCalculatorPage from './pages/RequiredCalculatorPage';
import BunkCalculatorPage from './pages/BunkCalculatorPage';
import FuturePlannerPage from './pages/FuturePlannerPage';
import Footer from './components/Footer';
import './App.css';

function App() {
  const [activeCalculator, setActiveCalculator] = useState(null);
  const [launchDone, setLaunchDone] = useState(false);

  /* Scroll to top whenever the active view changes */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeCalculator]);

  function handleOpenCalculator(id) {
    setActiveCalculator(id);
  }

  function handleCloseModal() {
    setActiveCalculator(null);
  }

  /**
   * handleNavigate — used by Header and Footer nav links.
   *
   * When the user is on a calculator page and clicks a nav link,
   * we need to:
   *   1. Return to the homepage (clear activeCalculator).
   *   2. Scroll to the target section once the homepage has rendered.
   *
   * A small requestAnimationFrame delay lets React re-render the
   * homepage sections before we try to scroll to them.
   */
  const handleNavigate = useCallback((sectionId) => {
    if (sectionId === 'top') {
      // Logo click — go home and scroll to top
      setActiveCalculator(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // If a calculator page is active, go home first then scroll.
    if (activeCalculator !== null) {
      setActiveCalculator(null);
      // Wait for the homepage to render before scrolling
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      });
    } else {
      // Already on homepage — just scroll
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeCalculator]);

  const isIndividual = activeCalculator === 'individual';
  const isLtps = activeCalculator === 'ltps';
  const isFuture = activeCalculator === 'future';
  const isRequired = activeCalculator === 'required';
  const isBunk = activeCalculator === 'bunk';
  const isFuturePlanner = activeCalculator === 'future-planner';

  return (
    <>
      {/* Branded launch screen — shown once on first load */}
      {!launchDone && (
        <LaunchScreen onComplete={() => setLaunchDone(true)} />
      )}

      <Header onNavigate={handleNavigate} />

      <main id="main-content">
        {isIndividual ? (
          <IndividualCalculatorPage onBack={handleCloseModal} />
        ) : isLtps ? (
          <OverallCalculatorPage onBack={handleCloseModal} />
        ) : isFuture ? (
          <FutureCalculatorPage onBack={handleCloseModal} />
        ) : isRequired ? (
          <RequiredCalculatorPage onBack={handleCloseModal} />
        ) : isBunk ? (
          <BunkCalculatorPage onBack={handleCloseModal} />
        ) : isFuturePlanner ? (
          <FuturePlannerPage onBack={handleCloseModal} />
        ) : (
          <>
            <Hero />
            <CalculatorGrid onOpenCalculator={handleOpenCalculator} />
            <FeedbackForm />
          </>
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Only show coming-soon for calculators that are not yet implemented */}
      {!isIndividual && !isLtps && !isFuture && !isRequired && !isBunk && !isFuturePlanner && (
        <ComingSoonModal
          calculatorId={activeCalculator}
          onClose={handleCloseModal}
        />
      )}
    </>
  );
}

export default App;
