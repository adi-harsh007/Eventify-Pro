import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, X, Calendar as CalendarIcon, Clock, MapPin } from 'lucide-react';
import { EventItem } from '../../types';
import { cn } from '../../lib/utils';
import { parseLocalDate, formatTime12h } from '../../lib/eventThemes';


interface CalendarViewProps {
  events: EventItem[]; // The events that the user is registered for (My Tickets)
  onEventClick?: (eventId: number) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ events, onEventClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    setSelectedDate(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    setSelectedDate(null);
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const eventsByDay = useMemo(() => {
    const map = new Map<number, EventItem[]>();
    for (const e of events) {
      const eventDate = parseLocalDate(e.date);
      if (!eventDate) continue;
      if (eventDate.getMonth() === month && eventDate.getFullYear() === year) {
        const day = eventDate.getDate();
        const existing = map.get(day);
        if (existing) existing.push(e);
        else map.set(day, [e]);
      }
    }
    return map;
  }, [events, month, year]);

  const eventsForDate = (day: number) => eventsByDay.get(day) || [];

  const selectedDateEvents = selectedDate ? eventsForDate(selectedDate.getDate()) : [];

  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(<div key={`empty-${i}`} className="h-20 sm:h-28 border border-white/5 bg-transparent" />);
  }

  for (let i = 1; i <= daysInMonth; i++) {
    const dayEvents = eventsForDate(i);
    const hasEvents = dayEvents.length > 0;
    const isSelected = selectedDate?.getDate() === i;

    days.push(
      <button
        key={`day-${i}`}
        type="button"
        disabled={!hasEvents}
        aria-label={`${monthName} ${i}, ${year}${hasEvents ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`}
        aria-pressed={hasEvents ? isSelected : undefined}
        onClick={() => {
            if (hasEvents) {
                setSelectedDate(new Date(year, month, i));
            } else {
                setSelectedDate(null);
            }
        }}
        className={cn(
          "relative h-20 sm:h-28 border border-white/5 p-1.5 sm:p-2 transition-all duration-300 flex flex-col items-start justify-start group hover:bg-white/[0.02]",
          hasEvents ? "cursor-pointer" : "cursor-default",
          isSelected ? "bg-rose-500/15 border-rose-500/40" : "bg-background/50"
        )}
      >
        <span className={cn(
          "text-xs sm:text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full mb-1 transition-colors",
          isSelected ? "bg-rose-500 text-white" : "text-slate-400 group-hover:text-slate-200",
          hasEvents && !isSelected ? "text-white" : ""
        )}>
          {i}
        </span>
        
        {/* Indicators for events */}
        <div className="flex flex-col gap-1 w-full mt-1 overflow-hidden">
          {dayEvents.slice(0, 2).map((e, idx) => (
            <div key={idx} className="w-full text-left truncate text-[10px] sm:text-xs rounded-md px-1.5 py-0.5 bg-rose-500/20 text-rose-200 border border-rose-500/30">
              {e.title}
            </div>
          ))}
          {dayEvents.length > 2 && (
            <div className="text-[10px] text-slate-400 pl-1 w-full text-left mt-0.5">
              +{dayEvents.length - 2} more
            </div>
          )}
        </div>

        {/* Selected date glow */}
        {isSelected && (
             <div className="absolute inset-0 bg-rose-500/5 blur-xl -z-10 pointer-events-none" />
        )}
      </button>
    );
  }

  const formatTime = (timeStr: string) => formatTime12h(timeStr);

  return (
    <div className="flex flex-col xl:flex-row gap-6 w-full max-w-7xl mx-auto items-start">
        {/* Calendar Grid Section */}
        <div className="flex-1 w-full rounded-3xl overflow-hidden border border-white/10 bg-card/90 shadow-2xl">
            
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6 border-b border-white/10 bg-white/[0.02]">
                <div className="flex items-center gap-3">
                     <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-500/25">
                        <CalendarIcon size={20} />
                     </div>
                     <div>
                         <h2 className="text-xl font-bold text-white tracking-tight">{monthName} {year}</h2>
                         <p className="text-sm text-slate-400">Manage your event schedule</p>
                     </div>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" onClick={prevMonth} aria-label="Previous month" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer">
                        <ChevronLeft size={20} />
                    </button>
                    <button type="button" onClick={nextMonth} aria-label="Next month" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-xl border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer">
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            {/* Days row */}
            <div className="grid grid-cols-7 border-b border-white/10 bg-black/20">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        {day}
                    </div>
                ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 ">
                {days}
            </div>
        </div>

        {/* Side Panel for Selected Date Events */}
        {selectedDate && (
        <div className="w-full xl:w-[400px] shrink-0 transition-all duration-300">
           <div className="rounded-3xl border border-white/10 p-6 bg-card/95">
                    <div className="h-full flex flex-col">
                        <div className="flex items-center justify-between mb-8 pb-4 border-b border-white/10">
                            <div>
                                <h3 className="text-lg font-semibold text-white">
                                    {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                                </h3>
                                <p className="text-amber-400 text-sm">{selectedDateEvents.length} Event{selectedDateEvents.length !== 1 ? 's' : ''}</p>
                            </div>
                            <button type="button" onClick={() => setSelectedDate(null)} aria-label="Close day schedule" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-4 pr-2" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.2) transparent' }}>
                            {selectedDateEvents.map((event) => (
                                <button
                                     type="button"
                                     key={event.id} 
                                     onClick={() => onEventClick?.(event.id)}
                                     className="w-full text-left group relative rounded-2xl p-4 border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] transition-all duration-300 cursor-pointer overflow-hidden">
                                    <span className="block absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-rose-500 to-amber-500 opacity-50 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                                    
                                    <span className="block text-white font-medium mb-2 group-hover:text-amber-300 transition-colors line-clamp-2">{event.title}</span>
                                    
                                    <span className="block space-y-2 mt-3">
                                        <span className="flex items-center gap-2 text-xs text-slate-400">
                                            <Clock size={12} className="text-amber-400" aria-hidden="true" />
                                            <span>{formatTime(event.time)}</span>
                                        </span>
                                        <span className="flex items-center gap-2 text-xs text-slate-400">
                                            <MapPin size={12} className="text-rose-400" aria-hidden="true" />
                                            <span className="truncate">{event.location}</span>
                                        </span>
                                    </span>

                                    {/* Action button mock */}
                                    <span className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{event.category}</span>
                                        <span className="flex items-center gap-1 text-xs text-amber-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-300">
                                            View details <ChevronRight size={14} aria-hidden="true" />
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
           </div>
        </div>
        )}
    </div>
  );
};
