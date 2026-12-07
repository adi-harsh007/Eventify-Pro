import { useState, useEffect, useCallback, useRef, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, MessageSquare, Send, CheckCircle, User, Quote, Pause, Play, AlertCircle, RotateCcw } from 'lucide-react';
import { apiGetFeedback, apiSubmitFeedback } from '../../apiService';

interface Feedback {
  id: number;
  name: string;
  role: string;
  rating: number;
  comment: string;
  created_at: string;
}

const roleColors: Record<string, string> = {
  Student: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  Organizer: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  'Speaker / Guest': 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  'Event Enthusiast': 'text-rose-300 bg-rose-500/10 border-rose-500/25',
  Visitor: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  // Legacy stored role values
  'CS Student': 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  'Faculty Organizer': 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  'Tech Recruiter': 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  'Startup Founder': 'text-amber-300 bg-amber-500/10 border-amber-500/25',
};

function getRoleColor(role: string) {
  return roleColors[role] || 'text-slate-300 bg-slate-500/10 border-slate-500/25';
}

function Stars({ count }: { count: number }) {
  return (
    <div role="img" className="flex gap-0.5" aria-label={`${count} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={`w-3.5 h-3.5 ${i <= count ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`}
        />
      ))}
    </div>
  );
}

function InteractiveStars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          aria-label={`Rate ${i} out of 5 stars`}
          aria-pressed={i === value}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center transition-transform hover:scale-125 cursor-pointer rounded-lg"
        >
          <Star
            aria-hidden="true"
            className={`w-6 h-6 transition-colors ${
              i <= (hover || value) ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ClampedReviewText({
  comment,
  expanded,
  onToggle,
  hideToggle,
}: {
  comment: string;
  expanded: boolean;
  onToggle: () => void;
  hideToggle?: boolean;
}) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isClamped, setIsClamped] = useState(false);

  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const measure = () => setIsClamped(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [comment, expanded]);

  return (
    <>
      <p
        ref={textRef}
        className={`text-sm text-slate-300/90 leading-relaxed ${expanded ? '' : 'line-clamp-4'}`}
      >
        &ldquo;{comment}&rdquo;
      </p>
      {(isClamped || expanded) && !hideToggle && (
        <button
          type="button"
          onClick={onToggle}
          className="min-h-[44px] inline-flex items-center text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </>
  );
}

export default function FeedbackSection() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [form, setForm] = useState({ name: '', email: '', role: 'Visitor', rating: 5, comment: '' });

  const loadFeedback = useCallback(() => {
    setIsLoading(true);
    setLoadError(false);
    apiGetFeedback()
      .then((data) => setFeedbacks(data.feedbacks || []))
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedComment = form.comment.trim();
    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!trimmedComment) {
      setError('Please write a short review.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await apiSubmitFeedback({
        ...form,
        name: trimmedName,
        email: trimmedEmail,
        comment: trimmedComment,
      });
      setFeedbacks((prev) => [res.feedback, ...prev]);
      setLoadError(false);
      setSubmitted(true);
      setForm({ name: '', email: '', role: 'Visitor', rating: 5, comment: '' });
    } catch (err: any) {
      setError(err.message || 'Failed to submit. Try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  const marqueeItems = feedbacks.length > 0 ? [...feedbacks, ...feedbacks] : [];
  const isMarqueePaused = marqueePaused || Object.values(expandedIds).some(Boolean);

  return (
    <section id="feedback-section" className="relative py-20 sm:py-24 overflow-hidden cv-auto">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 50%, rgba(244,63,94,0.07) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-rose-300 mb-3">
              <MessageSquare className="w-3.5 h-3.5" />
              Campus Voices
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Loved Across{' '}
              <span className="bg-gradient-to-r from-rose-400 to-amber-300 bg-clip-text text-transparent">
                Campus
              </span>
            </h2>
          </div>

          {!showForm && (
            <button
              type="button"
              onClick={() => { setError(''); setShowForm(true); }}
              className="self-start md:self-auto inline-flex items-center gap-2 min-h-[44px] rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-500/20 hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Share Your Experience
            </button>
          )}
        </motion.div>

        {/* Feedback Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
              className="mb-12"
            >
              <div className="max-w-lg mx-auto rounded-3xl border border-white/15 bg-card/95 p-6 sm:p-7 backdrop-blur-xl shadow-2xl">
                {submitted ? (
                  <div className="text-center py-8 space-y-3">
                    <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto" />
                    <h3 className="font-display text-xl font-bold text-white">Thanks for the shoutout!</h3>
                    <p className="text-sm text-slate-400">Your review is now live on the wall.</p>
                    <button
                      type="button"
                      onClick={() => { setSubmitted(false); setShowForm(false); }}
                      className="mt-2 inline-flex items-center justify-center min-h-[44px] rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-display text-lg font-bold text-white">Leave a Review</h3>
                      <button
                        type="button"
                        onClick={() => { setError(''); setShowForm(false); }}
                        className="min-h-[44px] px-3 text-xs text-slate-400 hover:text-white cursor-pointer rounded-xl"
                      >
                        Cancel
                      </button>
                    </div>
                    {error && (
                      <div role="alert" className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl p-2.5">
                        {error}
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="fb-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                          Your Name
                        </label>
                        <input
                          id="fb-name"
                          type="text"
                          placeholder="e.g. Ananya Sharma"
                          value={form.name}
                          onChange={(e) => { setError(''); setForm((p) => ({ ...p, name: e.target.value })); }}
                          maxLength={100}
                          required
                          className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-rose-400/50"
                        />
                      </div>
                      <div>
                        <label htmlFor="fb-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                          Your Email
                        </label>
                        <input
                          id="fb-email"
                          type="email"
                          placeholder="you@university.edu"
                          value={form.email}
                          onChange={(e) => { setError(''); setForm((p) => ({ ...p, email: e.target.value })); }}
                          maxLength={255}
                          required
                          className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-rose-400/50"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">
                      Your email is used only for submission verification and is never displayed publicly.
                    </p>
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <label htmlFor="fb-role" className="block text-xs font-medium text-slate-300 mb-1.5">
                          Role
                        </label>
                        <select
                          id="fb-role"
                          value={form.role}
                          onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                          className="min-h-[44px] rounded-xl border border-white/10 bg-[#12192B] px-3.5 py-2 text-sm text-white focus:border-rose-400/50"
                        >
                          <option className="bg-[#12192B] text-white" value="Visitor">Visitor</option>
                          <option className="bg-[#12192B] text-white" value="Student">Student</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-300">Rating:</span>
                        <InteractiveStars value={form.rating} onChange={(r) => setForm((p) => ({ ...p, rating: r }))} />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="fb-comment" className="block text-xs font-medium text-slate-300">
                          Your Review
                        </label>
                        <span className="text-xs font-mono-num text-slate-400">
                          {form.comment.length}/1000
                        </span>
                      </div>
                      <textarea
                        id="fb-comment"
                        placeholder="What stood out at your last event?"
                        value={form.comment}
                        onChange={(e) => { setError(''); setForm((p) => ({ ...p, comment: e.target.value })); }}
                        maxLength={1000}
                        rows={3}
                        required
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-rose-400/50 resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 py-3 text-sm font-bold text-white hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting ? 'Submitting...' : 'Post Review'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Testimonials: Loading skeletons, Error, Empty, Static grid (<4), or Marquee (4+) */}
      {isLoading ? (
        <div role="status" aria-busy="true" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 grid grid-cols-1 md:grid-cols-3 gap-5">
          <span className="sr-only">Loading campus stories...</span>
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-48 rounded-3xl skeleton-shimmer border border-white/10" />
          ))}
        </div>
      ) : loadError ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-3xl border border-rose-500/20 bg-rose-500/[0.04] py-10 px-6 text-center space-y-3">
            <AlertCircle className="w-9 h-9 text-rose-400 mx-auto" />
            <p className="text-sm font-semibold text-white">Couldn&apos;t load campus stories</p>
            <button
              type="button"
              onClick={loadFeedback}
              className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="rounded-3xl border border-white/[0.06] bg-white/[0.02] py-10 px-6 text-center text-sm text-slate-400">
            No campus stories posted yet—be the first to share your experience.
          </div>
        </div>
      ) : feedbacks.length < 4 ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {feedbacks.map((fb) => (
            <div
              key={fb.id}
              className="relative rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-6 backdrop-blur-md flex flex-col justify-between gap-4 hover:border-white/25 transition-colors"
            >
              <Quote aria-hidden="true" className="absolute top-5 right-5 w-6 h-6 text-white/[0.07]" />
              <div className="space-y-3">
                <Stars count={fb.rating} />
                <ClampedReviewText
                  comment={fb.comment}
                  expanded={Boolean(expandedIds[fb.id])}
                  onToggle={() => setExpandedIds((prev) => ({ ...prev, [fb.id]: !prev[fb.id] }))}
                />
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300">
                    <User aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-white">{fb.name}</span>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getRoleColor(fb.role)}`}
                >
                  {fb.role}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : marqueeItems.length > 0 && (
        <div
          tabIndex={0}
          role="region"
          aria-label="Campus stories testimonials"
          className={`marquee-group relative mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 ${isMarqueePaused ? 'overflow-x-auto' : 'overflow-hidden'}`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (isMarqueePaused) {
                  setExpandedIds({});
                  setMarqueePaused(false);
                } else {
                  setMarqueePaused(true);
                }
              }}
              aria-label={isMarqueePaused ? 'Play testimonials marquee' : 'Pause testimonials marquee'}
              className="inline-flex items-center gap-1.5 min-h-[44px] rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {isMarqueePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {isMarqueePaused ? 'Play' : 'Pause'}
            </button>
          </div>
          {!isMarqueePaused && (
            <>
              <div className="pointer-events-none absolute inset-y-0 left-0 w-16 sm:w-32 bg-gradient-to-r from-background to-transparent z-10" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-16 sm:w-32 bg-gradient-to-l from-background to-transparent z-10" />
            </>
          )}

          <div
            className="marquee-track-left gap-5 py-2"
            style={{ animationPlayState: isMarqueePaused ? 'paused' : 'running' }}
          >
            {marqueeItems.map((fb, idx) => {
              const isClone = idx >= feedbacks.length;
              return (
                <div
                  key={`${fb.id}-${idx}`}
                  aria-hidden={isClone ? true : undefined}
                  className={`w-[min(330px,85vw)] sm:w-[380px] shrink-0 relative rounded-3xl border border-white/10 bg-gradient-to-br from-card/95 to-card/80 p-6 flex flex-col justify-between gap-4 hover:border-white/25 transition-colors ${
                    isClone ? 'marquee-clone' : ''
                  }`}
                >
                  <Quote aria-hidden="true" className="absolute top-5 right-5 w-6 h-6 text-white/[0.07]" />
                  <div className="space-y-3">
                    <Stars count={fb.rating} />
                    <ClampedReviewText
                      comment={fb.comment}
                      expanded={Boolean(expandedIds[fb.id])}
                      onToggle={() => setExpandedIds((prev) => ({ ...prev, [fb.id]: !prev[fb.id] }))}
                      hideToggle={isClone}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.07]">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300">
                        <User aria-hidden="true" className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-semibold text-white">{fb.name}</span>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${getRoleColor(fb.role)}`}
                    >
                      {fb.role}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
