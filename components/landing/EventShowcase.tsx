import { motion } from 'framer-motion';
import { Calendar, MapPin, Clock, ArrowRight, Sparkles, Ticket, AlertCircle, RotateCcw } from 'lucide-react';
import { getEventTheme, getCalendarBadgeParts, parseLocalDate, formatTime12h } from '../../lib/eventThemes';

export interface PublicEvent {
  id: number;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  image_url?: string;
  capacity?: number;
  registered_count?: number;
  is_team_event?: boolean;
  max_team_size?: number;
}

function isEventFull(ev: PublicEvent) {
  return (
    typeof ev.capacity === 'number' &&
    typeof ev.registered_count === 'number' &&
    ev.capacity - ev.registered_count <= 0
  );
}

function formatPassMeta(ev: PublicEvent) {
  const passType = ev.is_team_event ? `Squad · Max ${ev.max_team_size || 4}` : 'Solo Pass';
  if (typeof ev.capacity === 'number' && typeof ev.registered_count === 'number') {
    const left = Math.max(0, ev.capacity - ev.registered_count);
    return left === 0 ? `${passType} · Full` : `${passType} · ${left} spots left`;
  }
  return passType;
}

function formatDate(d: string) {
  const parsed = parseLocalDate(d);
  if (!parsed) return d || 'TBA';
  return parsed.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

interface EventShowcaseProps {
  onGetStarted: () => void;
  events: PublicEvent[];
  isLoading: boolean;
  loadError: boolean;
  onRetry: () => void;
}

export default function EventShowcase({
  onGetStarted,
  events: allEvents,
  isLoading,
  loadError,
  onRetry,
}: EventShowcaseProps) {
  const totalEvents = allEvents.length;
  const events = allEvents.slice(0, 5);

  const spotlight = events[0];
  const restEvents = events.slice(1);

  return (
    <section id="events-section" className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden cv-auto">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 20%, rgba(56,189,248,0.08) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-300 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              On Campus Next
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Upcoming{' '}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                Headliners
              </span>
            </h2>
          </div>
          <p className="max-w-md text-slate-400 text-sm sm:text-base">
            A sneak peek at the next events opening their doors. Sign in with your campus account to grab a pass.
          </p>
        </motion.div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div role="status" aria-busy="true" className="space-y-6">
            <span className="sr-only">Loading upcoming events...</span>
            <div className="h-64 rounded-3xl skeleton-shimmer border border-white/10" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-72 rounded-3xl skeleton-shimmer border border-white/10" />
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center py-16 bg-rose-500/[0.04] border border-rose-500/20 rounded-3xl text-center px-6">
            <AlertCircle className="w-11 h-11 text-rose-400 mb-4" />
            <h3 className="font-display text-xl font-bold text-white mb-2">Couldn&apos;t Load Upcoming Events</h3>
            <p className="text-slate-400 max-w-md text-sm mb-5">
              We had trouble reaching the event feed. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 bg-white/[0.02] border border-white/[0.06] rounded-3xl text-center px-6">
            <Calendar className="w-11 h-11 text-slate-600 mb-4" />
            <h3 className="font-display text-xl font-bold text-white mb-2">New Lineup Dropping Soon</h3>
            <p className="text-slate-400 max-w-md text-sm">
              Sign in to explore department schedules or check back shortly for upcoming campus events.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Featured Spotlight Card */}
            {spotlight && (() => {
              const theme = getEventTheme(spotlight.category);
              const badge = getCalendarBadgeParts(spotlight.date);
              return (
                <motion.article
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5 }}
                  className="group relative overflow-hidden rounded-3xl border border-white/15 bg-card grid md:grid-cols-12 transition-transform duration-300 hover:-translate-y-1 focus-within:outline focus-within:outline-2 focus-within:outline-amber-400 focus-within:outline-offset-2"
                  style={{ boxShadow: `0 24px 60px -24px ${theme.glowRgba}` }}
                >
                  {/* Visual Banner */}
                  <div className="relative md:col-span-5 min-h-[220px] overflow-hidden" style={{ background: theme.gradient }}>
                    {spotlight.image_url ? (
                      <img
                        src={spotlight.image_url}
                        alt={spotlight.title}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : (
                      <div className="absolute inset-0" style={{ background: theme.patternBg }} />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-card/90 md:to-card" />

                    <div className="relative z-10 p-6 flex flex-col justify-between h-full">
                      <div className="flex items-start justify-between">
                        <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md ${theme.pillClass}`}>
                          Featured · {spotlight.category}
                        </span>
                        <div className="rounded-2xl border border-white/20 bg-black/50 backdrop-blur-md px-3 py-1.5 text-center font-mono-num">
                          <span className="block text-[10px] font-bold text-amber-300">{badge.month}</span>
                          <span className="block text-lg font-bold text-white leading-none">{badge.day}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                    <div className="space-y-3">
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-white group-hover:text-amber-200 transition-colors">
                        {spotlight.title}
                      </h3>
                      <p className="text-slate-300/80 text-sm sm:text-base leading-relaxed line-clamp-3">
                        {spotlight.description}
                      </p>
                      <span className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-mono-num font-semibold text-emerald-300">
                        {formatPassMeta(spotlight)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-400 font-mono-num">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-amber-300" />
                          {formatDate(spotlight.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-cyan-300" />
                          {formatTime12h(spotlight.time) || 'TBA'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-sans">
                          <MapPin className="w-3.5 h-3.5 text-rose-300" />
                          {spotlight.location}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={onGetStarted}
                        aria-label={
                          isEventFull(spotlight)
                            ? `View details for ${spotlight.title} (event full)`
                            : `Sign in to claim pass for ${spotlight.title}`
                        }
                        className={`inline-flex items-center gap-2 min-h-[44px] text-sm font-bold transition-colors cursor-pointer before:absolute before:inset-0 before:content-[''] ${
                          isEventFull(spotlight)
                            ? 'text-slate-300 group-hover:text-white'
                            : 'text-white group-hover:text-amber-300'
                        }`}
                      >
                        <Ticket className="w-4 h-4" />
                        {isEventFull(spotlight) ? 'Event Full · View Details' : 'Sign in to Claim'}
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })()}

            {/* Secondary Grid */}
            {restEvents.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {restEvents.map((event, i) => {
                  const theme = getEventTheme(event.category);
                  const badge = getCalendarBadgeParts(event.date);
                  return (
                    <motion.article
                      key={event.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.06, duration: 0.45 }}
                      className="group relative overflow-hidden rounded-3xl border border-white/10 bg-card transition-transform duration-300 hover:-translate-y-1.5 hover:border-white/25 flex flex-col justify-between focus-within:outline focus-within:outline-2 focus-within:outline-amber-400 focus-within:outline-offset-2"
                    >
                      <div className="relative h-36 overflow-hidden" style={{ background: theme.gradient }}>
                        {event.image_url ? (
                          <img
                            src={event.image_url}
                            alt={event.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="absolute inset-0" style={{ background: theme.patternBg }} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-black/25" />

                        <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${theme.pillClass}`}>
                            {event.category}
                          </span>
                          <div className="rounded-xl border border-white/20 bg-black/55 backdrop-blur-md px-2.5 py-1 text-center font-mono-num">
                            <span className="block text-[11px] font-bold text-amber-300 leading-none">{badge.month}</span>
                            <span className="block text-sm font-bold text-white leading-tight">{badge.day}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <h3 title={event.title} className="font-display text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-cyan-200 transition-colors">
                            {event.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed line-clamp-2">
                            {event.description}
                          </p>
                          <p className="text-xs font-mono-num font-semibold text-emerald-300 pt-0.5">
                            {formatPassMeta(event)}
                          </p>
                        </div>
                        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                              <span className="line-clamp-1">{event.location}</span>
                            </span>
                            <span className="shrink-0 font-mono-num text-xs text-slate-400">
                              {formatTime12h(event.time) || 'TBA'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={onGetStarted}
                            aria-label={
                              isEventFull(event)
                                ? `View details for ${event.title} (event full)`
                                : `Sign in to claim pass for ${event.title}`
                            }
                            className={`w-full flex items-center justify-between min-h-[44px] text-xs font-semibold cursor-pointer before:absolute before:inset-0 before:content-[''] ${
                              isEventFull(event)
                                ? 'text-slate-300 group-hover:text-white'
                                : 'text-amber-300/90 group-hover:text-amber-300'
                            }`}
                          >
                            <span>{isEventFull(event) ? 'Event Full · View Details' : 'Sign in to Claim'}</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CTA */}
        {!isLoading && !loadError && (
          <div className="text-center mt-12">
            <button
              type="button"
              onClick={onGetStarted}
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.05] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-amber-400" />
              {totalEvents > 5 ? `Sign in to Explore All ${totalEvents} Events` : 'Sign in to Explore All Departments'}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
