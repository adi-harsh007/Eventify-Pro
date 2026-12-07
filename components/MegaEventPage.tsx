import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User } from '../types';
import { Sparkles, Calendar, Music, Star, Ticket, CheckCircle2, Edit3, X, AlertCircle } from 'lucide-react';
import { apiGetMegaEventStatus, apiJoinMegaEvent, apiGetMegaEventLineup, apiAdminUpdateMegaEventLineup } from '../apiService';
import { DatePicker } from './ui/DatePicker';
import { TimePicker } from './ui/TimePicker';
import { Modal } from './ui/modal';
import { parseLocalDate, formatTime12h, isEventPast } from '../lib/eventThemes';

interface MegaEventPageProps {
    user: User;
    embedded?: boolean;
}

export interface LineupItem {
    id: number;
    day_label: string;
    title: string;
    description: string;
    event_date: string | null;
    event_time: string | null;
    icon_name: 'Calendar' | 'Music' | 'Star';
}

const getIconFromName = (name: string, className: string) => {
    switch (name) {
        case 'Music': return <Music className={className} />;
        case 'Star': return <Star className={className} />;
        default: return <Calendar className={className} />;
    }
};

const colorForIcon = (name: string) => {
    switch (name) {
        case 'Music': return 'text-rose-300';
        case 'Star': return 'text-cyan-300';
        default: return 'text-amber-300';
    }
};

const MegaEventPage: React.FC<MegaEventPageProps> = ({ user, embedded = false }) => {
    const [hasTicket, setHasTicket] = useState(false);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [schedule, setSchedule] = useState<LineupItem[]>([]);
    const [editingItem, setEditingItem] = useState<LineupItem | null>(null);
    const [editForm, setEditForm] = useState<Partial<LineupItem>>({});
    const [actionError, setActionError] = useState<string | null>(null);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [editError, setEditError] = useState<string | null>(null);
    const [savingEdit, setSavingEdit] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        setFetchError(null);
        try {
            const [statusData, lineupData] = await Promise.all([
                apiGetMegaEventStatus(),
                apiGetMegaEventLineup()
            ]);
            setHasTicket(statusData.hasTicket);
            setSchedule(lineupData);
        } catch (err: any) {
            console.error("Failed to fetch mega event data", err);
            setFetchError(err?.message || 'Could not load Mega Event schedule. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCollectTicket = async () => {
        setProcessing(true);
        setActionError(null);
        try {
            await apiJoinMegaEvent();
            setHasTicket(true);
        } catch (err: any) {
            setActionError(err.message || 'Failed to collect ticket.');
        } finally {
            setProcessing(false);
        }
    };

    const handleEditClick = (item: LineupItem) => {
        setEditError(null);
        setEditingItem(item);
        setEditForm({
            day_label: item.day_label,
            title: item.title,
            description: item.description,
            event_date: item.event_date ? item.event_date.split('T')[0] : '',
            event_time: item.event_time ? item.event_time.slice(0, 5) : '',
            icon_name: item.icon_name
        });
    };

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setEditForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSaveEdit = async () => {
        if (!editingItem || savingEdit) return;
        setEditError(null);
        setSavingEdit(true);
        try {
            await apiAdminUpdateMegaEventLineup(editingItem.id, editForm as Record<string, unknown>);
            setSchedule(prev => prev.map(item => item.id === editingItem.id ? { ...item, ...editForm as LineupItem } : item));
            setEditingItem(null);
        } catch (err: any) {
            setEditError(err.message || "Failed to update lineup");
        } finally {
            setSavingEdit(false);
        }
    };

    const formatDate = (dateStr: string | null) => {
        const d = parseLocalDate(dateStr);
        if (!d) return '';
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const formatTime = (timeStr: string | null) => formatTime12h(timeStr);

    const validItems = schedule.filter(item => item.event_date);
    const isMegaEventCompleted = validItems.length > 0 && validItems.every(item =>
        isEventPast(item.event_date, item.event_time || '23:59:59')
    );

    const TitleTag = embedded ? 'h2' : 'h1';
    const SectionTag = embedded ? 'h3' : 'h2';

    return (
        <div className={embedded ? 'relative w-full' : 'relative min-h-[calc(100vh-64px)] w-full overflow-y-auto bg-background'}>
            {/* Atmospheric Festival Glow */}
            <div
                aria-hidden="true"
                className={embedded ? 'pointer-events-none absolute inset-0' : 'pointer-events-none fixed inset-0'}
                style={{
                    background:
                        'radial-gradient(ellipse 65% 55% at 50% 15%, rgba(244,63,94,0.14) 0%, transparent 60%), radial-gradient(ellipse 50% 50% at 80% 45%, rgba(139,92,246,0.14) 0%, transparent 65%)',
                }}
            />

            <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16 flex flex-col items-center">
                {/* Title Section (GPU animated, zero canvas overhead) */}
                <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-center space-y-4 mb-12 w-full flex flex-col items-center"
                >
                    <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/10 px-4 py-1.5 text-xs font-bold tracking-widest text-rose-200 uppercase">
                        <Sparkles size={14} className="text-amber-300" />
                        3-Day Signature Festival
                    </div>

                    <TitleTag className="font-display text-5xl sm:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-rose-400 to-violet-400 bg-clip-text text-transparent">
                        The Mega Fest
                    </TitleTag>

                    <p className="max-w-xl mx-auto text-base sm:text-lg text-slate-300/80">
                        Three nights of live stage performances, DJ sets, and celebration. Claim your All-Access VIP pass in one click.
                    </p>
                </motion.div>

                {/* VIP Pass Card */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.45, delay: 0.1 }}
                    className="w-full max-w-md p-[1px] rounded-3xl mb-16"
                    style={{ background: 'linear-gradient(135deg, rgba(251,113,133,0.6) 0%, rgba(251,191,36,0.35) 50%, rgba(139,92,246,0.5) 100%)' }}
                >
                    <div className="bg-card rounded-[23px] p-8 flex flex-col items-center text-center">
                        {loading ? (
                            <div className="w-8 h-8 rounded-full border-2 border-rose-400 border-t-transparent animate-spin" />
                        ) : isMegaEventCompleted ? (
                            <div className="flex flex-col items-center space-y-4">
                                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                                    <CheckCircle2 className="w-8 h-8 text-slate-400" />
                                </div>
                                <SectionTag className="font-display text-2xl font-bold text-white">Mega Fest Completed</SectionTag>
                                <p className="text-sm text-slate-400">Thanks for celebrating with us!</p>
                            </div>
                        ) : hasTicket ? (
                            <div className="flex flex-col items-center space-y-4 w-full">
                                <div className="w-16 h-16 bg-emerald-500/15 rounded-full flex items-center justify-center border border-emerald-400/30">
                                    <CheckCircle2 className="w-8 h-8 text-emerald-300" />
                                </div>
                                <SectionTag className="font-display text-2xl font-bold text-white">VIP Pass Secured</SectionTag>
                                <p className="text-sm text-emerald-300/90">You have All-Access entry for all 3 days.</p>

                                <div className="mt-4 w-full rounded-2xl border border-dashed border-white/15 p-5 relative overflow-hidden bg-white/[0.03]">
                                    <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-card rounded-full border-r border-white/15" />
                                    <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-card rounded-full border-l border-white/15" />
                                    <p className="text-[10px] font-mono-num uppercase tracking-[0.3em] text-amber-300 mb-1">Admit One · VIP</p>
                                    <p className="text-lg font-mono-num font-bold text-white">{user.name}</p>
                                    <p className="text-xs text-slate-400 mt-1">3-Day Mega Fest Pass</p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center space-y-6 w-full">
                                <div className="w-16 h-16 bg-rose-500/15 rounded-full flex items-center justify-center border border-rose-400/30">
                                    <Ticket className="w-8 h-8 text-rose-300" />
                                </div>
                                <div>
                                    <SectionTag className="font-display text-2xl font-bold text-white mb-1">All-Access Pass</SectionTag>
                                    <p className="text-sm text-slate-400">Grants entry to Cultural, DJ, and Star Night.</p>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleCollectTicket}
                                    disabled={processing}
                                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-500 px-6 py-4 font-bold text-white shadow-lg shadow-rose-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                                >
                                    {processing ? (
                                        <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                                    ) : (
                                        <>Claim VIP Pass <Ticket size={18} /></>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>

                {/* Schedule Grid */}
                <div className="w-full max-w-4xl">
                    <div className="flex items-center justify-center mb-8 border-b border-white/[0.07] pb-4">
                        <SectionTag className="font-display text-2xl font-bold text-white text-center">3-Day Lineup</SectionTag>
                    </div>
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[0, 1, 2].map(n => <div key={n} className="h-52 rounded-3xl skeleton-shimmer border border-white/10" />)}
                        </div>
                    ) : fetchError ? (
                        <div role="alert" className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-6 text-center space-y-3">
                            <p className="text-sm text-rose-200">{fetchError}</p>
                            <button
                                type="button"
                                onClick={fetchData}
                                className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 px-5 py-2 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
                            >
                                Retry
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {schedule.map((item, idx) => {
                                const cardBody = (
                                    <>
                                        {user.isAdmin && (
                                            <span className="absolute top-4 right-4 text-slate-400 group-hover:text-amber-300 transition-colors" aria-hidden="true">
                                                <Edit3 size={16} />
                                            </span>
                                        )}
                                        <span className="relative z-10 flex flex-col items-center text-center space-y-3">
                                            <span className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white/[0.06] border border-white/10 mb-1" aria-hidden="true">
                                                {getIconFromName(item.icon_name, `w-6 h-6 ${colorForIcon(item.icon_name)}`)}
                                            </span>
                                            <span className="block text-xs font-mono-num font-bold uppercase tracking-widest text-amber-300">
                                                {item.day_label}
                                            </span>
                                            <span className="block font-display text-xl font-bold text-white">{item.title}</span>

                                            {(item.event_date || item.event_time) && (
                                                <span className="inline-block text-xs font-mono-num font-semibold text-cyan-200 bg-cyan-500/10 border border-cyan-400/20 px-3 py-1 rounded-full">
                                                    {formatDate(item.event_date)} {item.event_time && `· ${formatTime(item.event_time)}`}
                                                </span>
                                            )}

                                            <span className="block text-sm text-slate-400 leading-relaxed mt-1">{item.description}</span>
                                        </span>
                                    </>
                                );

                                return user.isAdmin ? (
                                    <motion.button
                                        type="button"
                                        key={item.id}
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.08 }}
                                        onClick={() => handleEditClick(item)}
                                        className="group relative rounded-3xl p-6 transition-transform duration-300 text-left w-full h-full block border border-white/10 bg-card/90 cursor-pointer hover:-translate-y-1 hover:border-amber-400/40"
                                    >
                                        {cardBody}
                                    </motion.button>
                                ) : (
                                    <motion.div
                                        key={item.id}
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.08 }}
                                        className="group relative rounded-3xl p-6 text-left w-full h-full block border border-white/10 bg-card/90"
                                    >
                                        {cardBody}
                                    </motion.div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {actionError && (
                <div role="alert" className="mx-auto max-w-2xl mb-6 flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span className="flex-1">{actionError}</span>
                    <button
                        type="button"
                        onClick={() => setActionError(null)}
                        aria-label="Dismiss error"
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {/* Admin Edit Modal */}
            {editingItem && (
                <Modal
                    onClose={() => setEditingItem(null)}
                    ariaLabelledBy="mega-edit-modal-title"
                    className="max-w-lg bg-card border-white/15 p-6"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h3 id="mega-edit-modal-title" className="font-display text-xl font-bold text-white">Edit Schedule Item</h3>
                        <button
                            type="button"
                            onClick={() => setEditingItem(null)}
                            aria-label="Close schedule modal"
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="mega-day-label" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Day Label</label>
                            <input id="mega-day-label" type="text" name="day_label" value={editForm.day_label || ''} onChange={handleFormChange}
                                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-amber-400/50" />
                        </div>
                        <div>
                            <label htmlFor="mega-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Title</label>
                            <input id="mega-title" type="text" name="title" value={editForm.title || ''} onChange={handleFormChange}
                                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-amber-400/50" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label id="mega-date-label" htmlFor="mega-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Date</label>
                                <DatePicker id="mega-date" ariaLabelledBy="mega-date-label" value={editForm.event_date || ''} onChange={(date) => setEditForm(prev => ({ ...prev, event_date: date }))} />
                            </div>
                            <div>
                                <label id="mega-time-label" htmlFor="mega-time" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Time</label>
                                <TimePicker id="mega-time" ariaLabelledBy="mega-time-label" align="right" value={editForm.event_time || ''} onChange={(time) => setEditForm(prev => ({ ...prev, event_time: time }))} />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="mega-icon" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Icon</label>
                            <select id="mega-icon" name="icon_name" value={editForm.icon_name || 'Calendar'} onChange={handleFormChange}
                                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#151D33] px-4 py-3 text-sm text-white outline-none focus:border-amber-400/50">
                                <option className="bg-[#151D33] text-white" value="Calendar">Calendar</option>
                                <option className="bg-[#151D33] text-white" value="Music">Music</option>
                                <option className="bg-[#151D33] text-white" value="Star">Star / Celebrity</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="mega-desc" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">Description</label>
                            <textarea id="mega-desc" name="description" value={editForm.description || ''} onChange={handleFormChange} rows={3}
                                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-amber-400/50 resize-none" />
                        </div>
                    </div>

                    {editError && (
                        <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                            <span>{editError}</span>
                        </div>
                    )}

                    <div className="mt-6 flex gap-3">
                        <button type="button" onClick={() => setEditingItem(null)}
                            className="w-1/3 min-h-[44px] rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-white/10 cursor-pointer">
                            Cancel
                        </button>
                        <button type="button" onClick={handleSaveEdit} disabled={savingEdit}
                            className="w-2/3 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-4 py-3 text-sm font-bold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer">
                            {savingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default MegaEventPage;
