'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Calendar, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface DatePickerProps {
  value: string; // YYYY-MM-DD format
  onChange: (date: string) => void;
  min?: string; // YYYY-MM-DD format
  max?: string; // YYYY-MM-DD format
  placeholder?: string;
  label?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateParts(iso: string): { year: number; month: number; day: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { year: y, month: m - 1, day: d }; // month is 0-indexed
}

function toDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function toStartWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDisplay(iso: string): string {
  const parts = toDateParts(iso);
  if (!parts) return '';
  const { year, month, day } = parts;
  return `${MONTHS[month].slice(0, 3)} ${String(day).padStart(2, '0')}, ${year}`;
}

type ViewMode = 'days' | 'months' | 'years';

export function DatePicker({
  value,
  onChange,
  min,
  max,
  placeholder = 'Select date',
  label,
  id,
  className = '',
  disabled = false,
}: DatePickerProps) {
  const today = new Date();
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());

  const initialParts = toDateParts(value) ?? toDateParts(min ?? '') ?? {
    year: today.getFullYear(),
    month: today.getMonth(),
    day: today.getDate(),
  };

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const [viewMode, setViewMode] = useState<ViewMode>('days');
  const [yearRangeStart, setYearRangeStart] = useState(
    Math.floor(initialParts.year / 16) * 16
  );
  const [direction, setDirection] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setViewMode('days');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    if (disabled) return;
    const parts = toDateParts(value) ?? toDateParts(min ?? '') ?? {
      year: today.getFullYear(),
      month: today.getMonth(),
      day: today.getDate(),
    };
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setYearRangeStart(Math.floor(parts.year / 16) * 16);
    setViewMode('days');
    setOpen(true);
  };

  const isDateDisabled = (iso: string): boolean => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const selectDate = (year: number, month: number, day: number) => {
    const iso = toIso(year, month, day);
    if (!isDateDisabled(iso)) {
      onChange(iso);
      setOpen(false);
      setViewMode('days');
    }
  };

  const navigate = (delta: number) => {
    setDirection(delta);
    let nm = viewMonth + delta;
    let ny = viewYear;
    if (nm < 0) { nm = 11; ny--; }
    if (nm > 11) { nm = 0; ny++; }
    setViewMonth(nm);
    setViewYear(ny);
  };

  const navigateYear = (delta: number) => {
    setDirection(delta);
    setViewYear(y => y + delta);
  };

  const daysInMonth = toDaysInMonth(viewYear, viewMonth);
  const startWeekday = toStartWeekday(viewYear, viewMonth);
  const daysInPrev = toDaysInMonth(viewYear, viewMonth - 1 < 0 ? 11 : viewMonth - 1);
  const prevMonthYear = viewMonth === 0 ? viewYear - 1 : viewYear;
  const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
  const nextMonthYear = viewMonth === 11 ? viewYear + 1 : viewYear;
  const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;

  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
  const cells: { year: number; month: number; day: number; current: boolean }[] = [];

  for (let i = 0; i < totalCells; i++) {
    if (i < startWeekday) {
      cells.push({ year: prevMonthYear, month: prevMonth, day: daysInPrev - startWeekday + i + 1, current: false });
    } else if (i < startWeekday + daysInMonth) {
      cells.push({ year: viewYear, month: viewMonth, day: i - startWeekday + 1, current: true });
    } else {
      cells.push({ year: nextMonthYear, month: nextMonth, day: i - startWeekday - daysInMonth + 1, current: false });
    }
  }

  const selectedParts = toDateParts(value);

  const calendarVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 20 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -20 }),
  };

  return (
    <div ref={containerRef} className={`relative ${className}`} id={id}>
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled}
        className={`
          w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 text-left
          ${open
            ? 'border-primary-500 ring-2 ring-primary-500/20'
            : 'border-surface-200 dark:border-surface-700 hover:border-primary-400 dark:hover:border-primary-600'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          bg-transparent
        `}
      >
        <Calendar className={`w-4 h-4 flex-shrink-0 transition-colors ${open ? 'text-primary-500' : 'text-surface-400'}`} />
        <span className={`flex-1 text-sm ${value ? 'text-surface-900 dark:text-surface-100 font-medium' : 'text-surface-400'}`}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <ChevronRight className={`w-4 h-4 text-surface-400 transition-transform duration-200 ${open ? 'rotate-90' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute z-[200] mt-2 w-[320px] bg-white dark:bg-surface-900 rounded-2xl shadow-2xl border border-surface-200 dark:border-surface-700 overflow-hidden"
            style={{ left: '50%', transform: 'translateX(-50%)' }}
          >
            {viewMode === 'days' && (
              <div>
                <div className="flex items-center gap-1 px-4 py-3 border-b border-surface-100 dark:border-surface-800">
                  <button
                    onClick={() => navigate(-1)}
                    className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4 text-surface-500" />
                  </button>
                  <button
                    onClick={() => setViewMode('months')}
                    className="flex-1 text-center font-bold text-sm hover:text-primary-600 dark:hover:text-primary-400 transition-colors py-1 rounded-lg hover:bg-surface-50 dark:hover:bg-surface-800"
                  >
                    {MONTHS[viewMonth]}
                  </button>
                  <button
                    onClick={() => setViewMode('years')}
                    className="px-3 py-1 rounded-lg text-sm font-bold hover:text-primary-600 dark:hover:text-primary-400 hover:bg-surface-50 dark:hover:bg-surface-800 transition-colors"
                  >
                    {viewYear}
                  </button>
                  <button
                    onClick={() => navigate(1)}
                    className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4 text-surface-500" />
                  </button>
                </div>

                <div className="grid grid-cols-7 px-3 pt-2 pb-1">
                  {DAYS_SHORT.map(d => (
                    <div key={d} className="text-center text-[11px] font-semibold text-surface-400 py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <AnimatePresence mode="wait" custom={direction}>
                  <motion.div
                    key={`${viewYear}-${viewMonth}`}
                    custom={direction}
                    variants={calendarVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.15 }}
                    className="grid grid-cols-7 px-3 pb-3 gap-y-0.5"
                  >
                    {cells.map((cell, idx) => {
                      const iso = toIso(cell.year, cell.month, cell.day);
                      const isDisabled = isDateDisabled(iso);
                      const isSelected = selectedParts &&
                        selectedParts.year === cell.year &&
                        selectedParts.month === cell.month &&
                        selectedParts.day === cell.day;
                      const isToday = iso === todayIso;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => selectDate(cell.year, cell.month, cell.day)}
                          disabled={isDisabled}
                          className={`
                            relative h-9 w-full flex items-center justify-center rounded-full text-sm transition-all duration-150
                            ${isSelected
                              ? 'bg-primary-500 text-white font-bold shadow-lg shadow-primary-500/30'
                              : isToday && !isDisabled
                              ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 font-semibold'
                              : !cell.current
                              ? 'text-surface-300 dark:text-surface-600'
                              : isDisabled
                              ? 'text-surface-300 dark:text-surface-700 cursor-not-allowed'
                              : 'text-surface-700 dark:text-surface-200 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-700 dark:hover:text-primary-300 font-medium'
                            }
                          `}
                        >
                          {cell.day}
                          {isToday && !isSelected && (
                            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary-500" />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>

                <div className="px-3 pb-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      const t = new Date();
                      const iso = toIso(t.getFullYear(), t.getMonth(), t.getDate());
                      if (!isDateDisabled(iso)) {
                        setViewYear(t.getFullYear());
                        setViewMonth(t.getMonth());
                        selectDate(t.getFullYear(), t.getMonth(), t.getDate());
                      }
                    }}
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium transition-colors"
                  >
                    Today
                  </button>
                </div>
              </div>
            )}

            {viewMode === 'months' && (
              <div>
                <div className="flex items-center gap-1 px-4 py-3 border-b border-surface-100 dark:border-surface-800">
                  <button onClick={() => navigateYear(-1)} className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
                    <ChevronLeft className="w-4 h-4 text-surface-500" />
                  </button>
                  <button
                    onClick={() => setViewMode('years')}
                    className="flex-1 text-center font-bold text-sm hover:text-primary-600 dark:hover:text-primary-400 transition-colors py-1 rounded-lg hover:bg-surface-50 dark:hover:bg-surface-800"
                  >
                    {viewYear}
                  </button>
                  <button onClick={() => navigateYear(1)} className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors">
                    <ChevronRight className="w-4 h-4 text-surface-500" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 p-4">
                  {MONTHS.map((m, idx) => {
                    const isSelected = selectedParts?.year === viewYear && selectedParts?.month === idx;
                    const lastDayIso = toIso(viewYear, idx, toDaysInMonth(viewYear, idx));
                    const firstDayIso = toIso(viewYear, idx, 1);
                    const isDisabled = (max && firstDayIso > max) || (min && lastDayIso < min);
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={!!isDisabled}
                        onClick={() => {
                          setViewMonth(idx);
                          setViewMode('days');
                        }}
                        className={`
                          py-2.5 px-2 rounded-xl text-sm font-medium transition-all duration-150
                          ${isSelected ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30' : ''}
                          ${!isSelected && !isDisabled ? 'hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-700 dark:hover:text-primary-300 text-surface-700 dark:text-surface-200' : ''}
                          ${isDisabled ? 'text-surface-300 dark:text-surface-700 cursor-not-allowed' : ''}
                        `}
                      >
                        {m.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {viewMode === 'years' && (
              <div>
                <div className="flex items-center gap-1 px-4 py-3 border-b border-surface-100 dark:border-surface-800">
                  <button
                    onClick={() => setYearRangeStart(s => s - 16)}
                    className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                  >
                    <ChevronsLeft className="w-4 h-4 text-surface-500" />
                  </button>
                  <div className="flex-1 text-center text-sm font-bold text-surface-600 dark:text-surface-300">
                    {yearRangeStart} – {yearRangeStart + 15}
                  </div>
                  <button
                    onClick={() => setYearRangeStart(s => s + 16)}
                    className="p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                  >
                    <ChevronsRight className="w-4 h-4 text-surface-500" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-4">
                  {Array.from({ length: 16 }, (_, i) => yearRangeStart + i).map(yr => {
                    const isSelected = selectedParts?.year === yr;
                    const lastDayIso = toIso(yr, 11, 31);
                    const firstDayIso = toIso(yr, 0, 1);
                    const isDisabled = (max && firstDayIso > max) || (min && lastDayIso < min);
                    return (
                      <button
                        key={yr}
                        type="button"
                        disabled={!!isDisabled}
                        onClick={() => {
                          setViewYear(yr);
                          setViewMode('months');
                        }}
                        className={`
                          py-2 px-1 rounded-xl text-sm font-medium transition-all duration-150 text-center
                          ${isSelected ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30' : ''}
                          ${!isSelected && !isDisabled ? 'hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-700 dark:hover:text-primary-300 text-surface-700 dark:text-surface-200' : ''}
                          ${isDisabled ? 'text-surface-300 dark:text-surface-700 cursor-not-allowed' : ''}
                        `}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
