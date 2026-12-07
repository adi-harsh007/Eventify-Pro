import { useEffect, useState, useRef, useCallback } from 'react';
import { Sparkles, Ticket, Menu, X, ArrowRight } from 'lucide-react';
import { apiGetPublicEvents } from '../apiService';
import HeroSection from './landing/HeroSection';
import AboutSection from './landing/AboutSection';
import EventShowcase, { type PublicEvent } from './landing/EventShowcase';
import FeedbackSection from './landing/FeedbackSection';

interface LandingHeroProps {
  onGetStarted: () => void;
}

const LandingHero = ({ onGetStarted }: LandingHeroProps) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [publicEvents, setPublicEvents] = useState<PublicEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const loadPublicEvents = useCallback(() => {
    setEventsLoading(true);
    setEventsError(false);
    apiGetPublicEvents()
      .then((data) => {
        setPublicEvents(data.events || []);
      })
      .catch((err) => {
        console.error('Failed to fetch public events', err);
        setEventsError(true);
      })
      .finally(() => {
        setEventsLoading(false);
      });
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadPublicEvents();
  }, [loadPublicEvents]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileNavOpen]);

  return (
    <div className="relative w-full min-h-screen bg-background text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[700] focus:rounded-xl focus:bg-amber-400 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-slate-950"
      >
        Skip to main content
      </a>
      {/* Floating Navbar */}
      <nav ref={navRef} aria-label="Primary">
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[500] w-[calc(100%-2rem)] max-w-6xl flex items-center justify-between px-4 sm:px-6 py-2.5 rounded-2xl bg-popover/80 border border-white/10 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-amber-400 text-slate-950">
              <Sparkles size={16} />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Eventify Pro
            </span>
          </a>

          <div className="hidden sm:flex items-center gap-7">
            <a href="#about-section" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
              Experience
            </a>
            <a href="#events-section" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
              Lineup
            </a>
            <a href="#feedback-section" className="text-sm font-medium text-slate-300 hover:text-white transition-colors">
              Stories
            </a>
          </div>

          <div className="flex items-center gap-2">
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="sm:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold bg-white text-slate-950 hover:bg-amber-200 transition-colors cursor-pointer"
              aria-label="Sign in to Eventify Pro"
            >
              <Ticket size={14} />
              Sign In
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div
            id="mobile-nav-drawer"
            className="sm:hidden fixed top-20 left-1/2 -translate-x-1/2 z-[499] w-[calc(100%-2rem)] max-w-6xl rounded-2xl bg-popover/95 border border-white/10 backdrop-blur-xl p-2 flex items-center justify-around shadow-2xl"
          >
            <a
              href="#about-section"
              onClick={() => setMobileNavOpen(false)}
              className="inline-flex items-center min-h-[44px] text-sm font-medium text-slate-200 hover:text-white px-3 py-2.5 rounded-xl"
            >
              Experience
            </a>
            <a
              href="#events-section"
              onClick={() => setMobileNavOpen(false)}
              className="inline-flex items-center min-h-[44px] text-sm font-medium text-slate-200 hover:text-white px-3 py-2.5 rounded-xl"
            >
              Lineup
            </a>
            <a
              href="#feedback-section"
              onClick={() => setMobileNavOpen(false)}
              className="inline-flex items-center min-h-[44px] text-sm font-medium text-slate-200 hover:text-white px-3 py-2.5 rounded-xl"
            >
              Stories
            </a>
          </div>
        )}
      </nav>

      <main id="main-content">
        {/* Section 1: Kinetic Hero */}
        <HeroSection
          onGetStarted={onGetStarted}
          events={publicEvents}
          isLoading={eventsLoading}
        />

        {/* Section 2: Experience / Bento */}
        <AboutSection />

        {/* Section 3: Upcoming Headliners */}
        <EventShowcase
          onGetStarted={onGetStarted}
          events={publicEvents}
          isLoading={eventsLoading}
          loadError={eventsError}
          onRetry={loadPublicEvents}
        />

        {/* Section 4: Campus Voices Marquee */}
        <FeedbackSection />
      </main>

      {/* Closing CTA + Footer */}
      <footer className="w-full pt-12 pb-32 sm:pb-14 px-6 text-center border-t border-white/[0.06] bg-[#06080D]">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Ready for your next campus event?
            </h2>
            <p className="text-sm text-slate-400">
              Sign in to claim solo or squad passes—or manage events, rosters, and lineups as a club organizer.
            </p>
          </div>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 min-h-[44px] rounded-2xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Ticket size={15} />
            Sign In &amp; Claim Passes
            <ArrowRight size={15} />
          </button>
          <p className="pt-4 text-slate-400 text-xs sm:text-sm">
            &copy; {new Date().getFullYear()} Eventify Pro. Campus Events, Hackathons &amp; Live Passes.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingHero;
