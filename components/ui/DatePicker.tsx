import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { parseLocalDate } from '../../lib/eventThemes';

interface DatePickerProps {
    id?: string;
    ariaLabelledBy?: string;
    value: string; // YYYY-MM-DD
    onChange: (date: string) => void;
    className?: string;
    required?: boolean;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const DatePicker: React.FC<DatePickerProps> = ({ id, ariaLabelledBy, value, onChange, className, required }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    // Parse current value or use today
    const parsedDate = parseLocalDate(value) || new Date();
    const [currentMonth, setCurrentMonth] = useState(parsedDate.getMonth());
    const [currentYear, setCurrentYear] = useState(parsedDate.getFullYear());

    useEffect(() => {
        const d = parseLocalDate(value);
        if (d) {
            setCurrentMonth(d.getMonth());
            setCurrentYear(d.getFullYear());
        }
    }, [value]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && isOpen) {
                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const dialog = containerRef.current?.querySelector<HTMLElement>('[role="dialog"]');
        if (!dialog) return;
        const target =
            dialog.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ||
            dialog.querySelector<HTMLButtonElement>('button[data-today="true"]') ||
            dialog.querySelector<HTMLButtonElement>('button[data-day="true"]');
        target?.focus();
    }, [isOpen]);

    const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

    const handlePrevMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11);
            setCurrentYear(currentYear - 1);
        } else {
            setCurrentMonth(currentMonth - 1);
        }
    };

    const handleNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0);
            setCurrentYear(currentYear + 1);
        } else {
            setCurrentMonth(currentMonth + 1);
        }
    };

    const handleSelectDate = (day: number) => {
        const yyyy = currentYear;
        const mm = String(currentMonth + 1).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        onChange(`${yyyy}-${mm}-${dd}`);
        setIsOpen(false);
    };

    const renderCalendar = () => {
        const daysInMonth = getDaysInMonth(currentYear, currentMonth);
        const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
        const days = [];

        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

        // Empty cells for days before the first day of the month
        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-9 w-9"></div>);
        }

        // Actual days
        for (let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const isSelected = value === dateStr;
            const isToday = todayStr === dateStr;
            const fullDateLabel = new Date(currentYear, currentMonth, i).toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
            });

            days.push(
                <button
                    key={i}
                    type="button"
                    data-day="true"
                    data-today={isToday ? 'true' : undefined}
                    aria-label={fullDateLabel}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectDate(i)}
                    className={`flex h-11 w-11 items-center justify-center rounded-full text-sm transition-all cursor-pointer
                    ${isSelected ? 'bg-primary text-primary-foreground font-bold shadow-md shadow-primary/25' :
                            isToday ? 'text-primary font-bold border border-primary/30 bg-primary/10' :
                                'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >
                    {i}
                </button>
            );
        }

        return days;
    };

    const parsedDisplay = parseLocalDate(value);
    const displayFormat = parsedDisplay ? parsedDisplay.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'Select Date';

    return (
        <div className={`relative ${className || ''}`} ref={containerRef}>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                aria-labelledby={ariaLabelledBy}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                onClick={() => setIsOpen(!isOpen)}
                className="flex w-full min-h-[44px] items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition-all focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/20 hover:border-white/20 hover:bg-white/10 cursor-pointer"
            >
                <span className={value ? 'text-foreground' : 'text-muted-foreground'}>{displayFormat}</span>
                <CalendarIcon size={16} className="text-muted-foreground" />
            </button>

            {/* Hidden input to handle required natively if needed */}
            {required && (
                <input
                    type="text"
                    tabIndex={-1}
                    aria-hidden="true"
                    value={value}
                    onChange={() => { }}
                    required
                    className="absolute bottom-0 left-1/2 -z-10 w-0 h-0 opacity-0 bg-transparent pointer-events-none"
                />
            )}

            {isOpen && (
                <div
                    role="dialog"
                    aria-label="Choose date"
                    className="absolute left-0 right-0 sm:right-auto z-50 mt-2 w-[min(344px,calc(100vw-3.5rem))] rounded-2xl border border-border bg-card p-3 shadow-2xl backdrop-blur-xl"
                >
                    <div className="mb-4 flex items-center justify-between">
                        <button type="button" onClick={handlePrevMonth} aria-label="Previous month" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
                            <ChevronLeft size={18} />
                        </button>
                        <div className="font-semibold text-foreground">
                            {MONTHS[currentMonth]} {currentYear}
                        </div>
                        <button type="button" onClick={handleNextMonth} aria-label="Next month" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
                            <ChevronRight size={18} />
                        </button>
                    </div>

                    <div className="mb-2 grid grid-cols-7 gap-0.5 text-center">
                        {DAYS.map(day => (
                            <div key={day} className="text-xs font-medium text-muted-foreground opacity-70">{day}</div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-0.5">
                        {renderCalendar()}
                    </div>
                </div>
            )}
        </div>
    );
};
