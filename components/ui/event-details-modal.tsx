import * as React from 'react';
import { X, CalendarDays, Clock, MapPin, Users, Building, Tag, ShieldCheck, MessageSquare, Star, Send } from 'lucide-react';
import { EventItem } from '../../types';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { ConfirmModal } from './confirm-modal';
import { Modal } from './modal';
import { parseLocalDate, formatTime12h, getEventTheme, isEventPast } from '../../lib/eventThemes';
import { apiGetEventFeedback, apiSubmitEventFeedback } from '../../apiService';

interface EventDetailsModalProps {
    event: EventItem;
    isOpen: boolean;
    onClose: () => void;
    isRegistered: boolean;
    onToggleRegistration: (teamName?: string) => void;
    isAdmin?: boolean;
}

export function EventDetailsModal({
    event,
    isOpen,
    onClose,
    isRegistered,
    onToggleRegistration,
    isAdmin
}: EventDetailsModalProps) {
    const [showConfirm, setShowConfirm] = React.useState(false);

    // Event Feedbacks State & Hooks
    const [feedbacks, setFeedbacks] = React.useState<any[]>([]);
    const [isLoadingFeedbacks, setIsLoadingFeedbacks] = React.useState(false);
    const [submitting, setSubmitting] = React.useState(false);
    const [rating, setRating] = React.useState(5);
    const [comment, setComment] = React.useState('');
    const [errorMessage, setErrorMessage] = React.useState('');
    const [successMessage, setSuccessMessage] = React.useState('');
    const [feedbackError, setFeedbackError] = React.useState(false);

    const currentUser = React.useMemo(() => {
        try {
            const str = localStorage.getItem('user');
            return str ? JSON.parse(str) : null;
        } catch {
            return null;
        }
    }, [isOpen]);

    const loadFeedbacks = React.useCallback((eventId: number) => {
        setIsLoadingFeedbacks(true);
        setFeedbackError(false);
        apiGetEventFeedback(eventId)
            .then((data) => {
                if (data?.feedbacks) {
                    setFeedbacks(data.feedbacks);
                }
            })
            .catch((err) => {
                console.error("Failed to load event feedbacks:", err);
                setFeedbackError(true);
            })
            .finally(() => {
                setIsLoadingFeedbacks(false);
            });
    }, []);

    React.useEffect(() => {
        if (isOpen && event?.id) {
            setFeedbacks([]);
            setSuccessMessage('');
            setErrorMessage('');
            setRating(5);
            setComment('');
            loadFeedbacks(event.id);
        }
    }, [isOpen, event?.id, loadFeedbacks]);

    const handleFeedbackSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!comment.trim() || submitting || !event?.id) return;

        setSubmitting(true);
        setErrorMessage('');
        setSuccessMessage('');

        try {
            const res = await apiSubmitEventFeedback(event.id, { rating, comment });
            if (res?.feedback) {
                setFeedbacks((prev) => [res.feedback, ...prev]);
                setSuccessMessage('Thank you! Your feedback has been posted successfully.');
                setComment('');
            } else {
                setErrorMessage(res?.message || 'Failed to submit feedback.');
            }
        } catch (err: any) {
            console.error("Feedback submit error:", err);
            setErrorMessage(err?.message || 'Failed to submit feedback.');
        } finally {
            setSubmitting(false);
        }
    };

    const hasAlreadyReviewed = React.useMemo(() => {
        if (!currentUser) return false;
        return feedbacks.some(f =>
            typeof f.user_id === 'number' && typeof currentUser.id === 'number'
                ? f.user_id === currentUser.id
                : f.user_name === currentUser.name
        );
    }, [feedbacks, currentUser]);

    const averageRating = React.useMemo(() => {
        return feedbacks.length > 0 
            ? (feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length).toFixed(1)
            : null;
    }, [feedbacks]);

    const hasEventEnded = React.useMemo(() => {
        if (!event?.date) return false;
        return isEventPast(event.date, event.time);
    }, [event?.date, event?.time]);

    if (!isOpen) return null;

    const isSoldOut = event.registered_count >= event.capacity;

    const formatModalDateTime = (dateStr: string, timeStr: string) => {
        const d = parseLocalDate(dateStr);
        if (!d) return { date: dateStr, time: timeStr };
        const formattedDate = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
        return { date: formattedDate, time: formatTime12h(timeStr) };
    };

    const { date: formattedDate, time: formattedTime } = formatModalDateTime(event.date, event.time);

    return (
        <>
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                ariaLabel={event.title}
                className="sm:max-w-4xl bg-card border-white/10 overflow-y-auto flex flex-col p-0"
            >
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close event details"
                    className="absolute top-4 right-4 z-20 min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 bg-black/60 hover:bg-black/80 rounded-full text-slate-200 hover:text-white transition-all duration-300 cursor-pointer"
                >
                    <X className="w-5 h-5" />
                </button>

                {/* Hero Image Header */}
                {(() => {
                    const theme = getEventTheme(event.category);
                    const hasCustomImage = Boolean(event.image_url && !event.image_url.includes('picsum.photos'));
                    return (
                        <div className="relative w-full h-64 sm:h-80 shrink-0 overflow-hidden" style={{ background: theme.gradient }}>
                            {hasCustomImage ? (
                                <img
                                    src={event.image_url}
                                    alt={event.title}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <>
                                    <div className="absolute inset-0" style={{ background: theme.patternBg }} />
                                    <div className="absolute inset-0 bg-festival-grid opacity-35" />
                                </>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />

                            {/* Tags over image */}
                            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap gap-2">
                                <span className="px-3 py-1 bg-background/80 border border-white/20 rounded-full text-xs font-medium text-white shadow-sm flex items-center gap-1.5">
                                    <Tag className="w-3.5 h-3.5" /> {event.category}
                                </span>
                                <span className="px-3 py-1 bg-background/80 border border-white/20 rounded-full text-xs font-medium text-white shadow-sm flex items-center gap-1.5">
                                    <Building className="w-3.5 h-3.5" /> Dept: {event.department}
                                </span>
                                {!!event.is_team_event && (
                                    <span className="px-3 py-1 bg-rose-500/20 border border-rose-400/30 rounded-full text-xs font-semibold text-rose-200 shadow-sm flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5" /> Team Event (Max {event.max_team_size})
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* Content Area */}
                <div className="px-6 py-8 sm:px-10">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                        {/* Left Column: Details */}
                        <div className="lg:col-span-2 space-y-8">
                            <div>
                                <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">{event.title}</h2>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-slate-300 text-sm">
                                    <div className="flex items-center gap-2">
                                        <CalendarDays className="w-4 h-4 text-amber-400" />
                                        {formattedDate}
                                    </div>
                                    <div className="hidden sm:block text-white/20">•</div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-amber-400" />
                                        {formattedTime}
                                    </div>
                                    <div className="hidden sm:block text-white/20">•</div>
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-rose-400" />
                                        {event.location}
                                    </div>
                                </div>
                            </div>

                            {/* Description / Rules */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                                    <ShieldCheck className="w-5 h-5 text-amber-400" />
                                    About & Regulations
                                </h3>
                                <div className="prose prose-invert max-w-none text-white/70 text-sm sm:text-base leading-relaxed whitespace-pre-wrap">
                                    {event.description}
                                </div>
                            </div>

                            {/* Attendee Feedback & Reviews */}
                            {hasEventEnded && (
                                <div className="space-y-6 pt-6 border-t border-white/10">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                                            <MessageSquare className="w-5 h-5 text-amber-400" />
                                            Attendee Reviews
                                        </h3>
                                        {averageRating && (
                                            <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1 text-xs font-semibold text-amber-300 shadow-sm">
                                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                                {averageRating} Rating
                                            </div>
                                        )}
                                    </div>

                                    {/* Reviews List */}
                                    {isLoadingFeedbacks ? (
                                        <div className="flex items-center justify-center py-8">
                                            <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                                        </div>
                                    ) : feedbackError ? (
                                        <div role="alert" className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-6 text-center space-y-3">
                                            <p className="text-rose-200 text-sm">Could not load attendee reviews.</p>
                                            <button
                                                type="button"
                                                onClick={() => event?.id && loadFeedbacks(event.id)}
                                                className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                                            >
                                                Retry
                                            </button>
                                        </div>
                                    ) : feedbacks.length === 0 ? (
                                        <div className="bg-white/[0.02] border border-white/[0.04] rounded-2xl p-6 text-center">
                                            <p className="text-slate-400 text-sm">No reviews yet. Share what you like about this event below!</p>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                            {feedbacks.map((fb) => (
                                                <div
                                                    key={fb.id}
                                                    className="bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.05] rounded-2xl p-4 transition-all duration-300 relative overflow-hidden"
                                                >
                                                    <div className="flex items-start justify-between gap-4 mb-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-500/30 flex items-center justify-center text-amber-300 text-xs font-bold shadow-sm">
                                                                {fb.user_name?.charAt(0).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-semibold text-white">{fb.user_name}</div>
                                                                <div className="text-xs text-white/50">{fb.user_department || 'General'}</div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-0.5" aria-label={`Rated ${fb.rating} out of 5 stars`}>
                                                            {[1, 2, 3, 4, 5].map((s) => (
                                                                <Star
                                                                    key={s}
                                                                    aria-hidden="true"
                                                                    className={cn(
                                                                        "w-3.5 h-3.5",
                                                                        s <= fb.rating
                                                                            ? "fill-amber-400 text-amber-400"
                                                                            : "text-white/20"
                                                                    )}
                                                                />
                                                            ))}
                                                        </div>
                                                    </div>
                                                    <p className="text-white/80 text-sm pl-1 leading-relaxed whitespace-pre-wrap">{fb.comment}</p>
                                                    <div className="text-[10px] text-slate-400 text-right mt-2">
                                                        {new Date(fb.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Add Feedback Form */}
                                    {!isAdmin && currentUser && (
                                        <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-5 relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 blur-2xl rounded-full" />
                                            
                                            <h4 className="text-sm font-semibold text-white mb-3 flex items-center gap-1.5">
                                                Share Your Feedback
                                            </h4>

                                            {!isRegistered ? (
                                                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4 text-center">
                                                    <p className="text-slate-400 text-xs font-medium">Only registered attendees can submit a review for this event.</p>
                                                </div>
                                            ) : hasAlreadyReviewed ? (
                                                <div className="flex items-center gap-2 text-emerald-400 text-xs bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
                                                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping shrink-0" />
                                                    <span>You have successfully shared your feedback for this event. Thank you!</span>
                                                </div>
                                            ) : (
                                                <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                                                    {/* Star rating picker */}
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-xs text-slate-300">Your Rating:</span>
                                                        <div className="flex items-center gap-1" role="group" aria-label="Event rating">
                                                            {[1, 2, 3, 4, 5].map((s) => (
                                                                <button
                                                                    key={s}
                                                                    type="button"
                                                                    onClick={() => setRating(s)}
                                                                    aria-label={`Rate ${s} out of 5 stars`}
                                                                    aria-pressed={s <= rating}
                                                                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1 hover:scale-110 active:scale-95 transition-all duration-200 cursor-pointer rounded-lg"
                                                                >
                                                                    <Star
                                                                        aria-hidden="true"
                                                                        className={cn(
                                                                            "w-5 h-5 transition-colors",
                                                                            s <= rating
                                                                                ? "fill-amber-400 text-amber-400"
                                                                                : "text-slate-500 hover:text-amber-400/70"
                                                                        )}
                                                                    />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {/* Text comment field */}
                                                    <div className="relative">
                                                        <label htmlFor="event-detail-review" className="sr-only">
                                                            Your review
                                                        </label>
                                                        <textarea
                                                            id="event-detail-review"
                                                            value={comment}
                                                            onChange={(e) => setComment(e.target.value)}
                                                            placeholder="What did you like about this event? Share your thoughts..."
                                                            rows={3}
                                                            required
                                                            maxLength={500}
                                                            className="w-full bg-background/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-400 focus:border-amber-400/60 transition-all duration-300 resize-none"
                                                        />
                                                    </div>

                                                    {errorMessage && (
                                                        <div role="alert" className="text-red-400 text-xs font-medium">
                                                            {errorMessage}
                                                        </div>
                                                    )}

                                                    {successMessage && (
                                                        <div className="text-emerald-400 text-xs font-medium">
                                                            {successMessage}
                                                        </div>
                                                    )}

                                                    <div className="flex justify-end">
                                                        <Button
                                                            type="submit"
                                                            disabled={submitting || !comment.trim()}
                                                            className="min-h-[44px] px-4 py-2 bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 hover:opacity-95 transition-all duration-300"
                                                        >
                                                            {submitting ? (
                                                                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                            ) : (
                                                                <>
                                                                    <Send className="w-3.5 h-3.5" />
                                                                    Submit Feedback
                                                                </>
                                                            )}
                                                        </Button>
                                                    </div>
                                                </form>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right Column: Sidebar */}
                        <div className="space-y-6">
                            {/* Registration Card */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 blur-3xl rounded-full" />

                                <h3 className="text-white font-semibold mb-4">Registration Status</h3>

                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                                        <Users className="w-5 h-5 text-amber-400" />
                                    </div>
                                    <div>
                                        <div className="text-2xl font-bold text-white tracking-tight">
                                            {event.registered_count} <span className="text-sm font-normal text-slate-400">/ {event.capacity}</span>
                                        </div>
                                        <div className="text-xs text-slate-400">Spots Filled</div>
                                    </div>
                                </div>

                                {/* Progress bar */}
                                <div className="w-full h-1.5 bg-white/10 rounded-full mb-6 overflow-hidden">
                                    <div
                                        className={cn(
                                            "h-full rounded-full transition-all duration-1000 ease-out",
                                            (event.registered_count / event.capacity) > 0.9 ? "bg-red-500" : "bg-gradient-to-r from-rose-500 to-amber-400"
                                        )}
                                        style={{ width: `${Math.min(100, (event.registered_count / event.capacity) * 100)}%` }}
                                    />
                                </div>

                                {/* Action Button */}
                                {!isAdmin ? (
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            if (!hasEventEnded) setShowConfirm(true);
                                        }}
                                        disabled={(isSoldOut && !isRegistered) || hasEventEnded}
                                        className={cn(
                                            "w-full py-6 text-base font-semibold transition-all duration-300",
                                            hasEventEnded
                                                ? "bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed"
                                                : isRegistered
                                                    ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)]"
                                                    : isSoldOut
                                                        ? "bg-white/5 text-slate-400 cursor-not-allowed"
                                                        : "bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-lg shadow-rose-500/25 hover:opacity-95"
                                        )}
                                    >
                                        {hasEventEnded ? "Event Ended" : isRegistered ? "Leave Event" : isSoldOut ? "Sold Out" : "Register Now"}
                                    </Button>
                                ) : (
                                    <div className="w-full py-3 px-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm text-center font-medium">
                                        Admins cannot register. Manage from Dashboard.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>

            {/* Confirmation Modal */}
            {showConfirm && (
                <ConfirmModal
                    open={showConfirm}
                    type={isRegistered ? "leave" : "join"}
                    eventTitle={event.title}
                    isTeamEvent={!!event.is_team_event}
                    maxTeamSize={event.max_team_size}
                    onConfirm={(teamName) => {
                        setShowConfirm(false);
                        onToggleRegistration(teamName);
                    }}
                    onCancel={() => setShowConfirm(false)}
                />
            )}
        </>
    );
}
