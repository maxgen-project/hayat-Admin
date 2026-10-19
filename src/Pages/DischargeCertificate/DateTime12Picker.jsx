import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Clock, Check, ChevronDown } from 'lucide-react';
import { parseDate } from '../../utils/dateUtils';

/**
 * Format any date/time string or Date object into 12-hour format:
 * "DD/MM/YYYY hh:mm AM/PM" (or "DD/MM/YYYY" if no time component exists).
 */
export const format12Hour = (val) => {
  if (!val) return '';
  const d = parseDate(val);
  if (!d || isNaN(d.getTime())) return String(val);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();

  const s = String(val).trim();
  const hasTime = s.includes(':') || /am|pm/i.test(s) || /t\d{2}/i.test(s);
  if (!hasTime) {
    return `${dd}/${mm}/${yyyy}`;
  }

  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${minutes} ${ampm}`;
};

const hoursList = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const minutesList = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
const quickSlots = [
  { label: '09:00 AM', h: 9, m: 0, p: 'AM' },
  { label: '11:00 AM', h: 11, m: 0, p: 'AM' },
  { label: '02:00 PM', h: 2, m: 0, p: 'PM' },
  { label: '05:00 PM', h: 5, m: 0, p: 'PM' },
  { label: '08:00 PM', h: 8, m: 0, p: 'PM' },
];

/**
 * Compact 12-Hour Date & Time Picker
 * - Row 1: Native Date Picker (<input type="date">) + Native Time Picker (<input type="time">)
 * - Row 2: Clickable 12-Hour formatted badge preview with popover + "Now" shortcut button
 * Guaranteed zero overflow and zero overlap with neighboring fields.
 */
const DateTime12Picker = ({
  value,
  onChange,
  required = false,
  name = "date",
  disabled = false,
  className = ""
}) => {
  const [showPopover, setShowPopover] = useState(false);
  const popoverRef = useRef(null);

  // Parse incoming value into date (YYYY-MM-DD), time24 (HH:mm), hour12 (1-12), minute (0-59), ampm (AM/PM)
  const parsed = useMemo(() => {
    let d = value ? parseDate(value) : null;
    if (!d || isNaN(d.getTime())) {
      d = new Date();
    }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const h24 = d.getHours();
    const min = d.getMinutes();
    const p = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;

    return {
      date: `${yyyy}-${mm}-${dd}`,
      time24: `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
      hour12: h12,
      minute: min,
      ampm: p
    };
  }, [value]);

  const [date, setDate] = useState(parsed.date);
  const [time24, setTime24] = useState(parsed.time24);
  const [hour12, setHour12] = useState(parsed.hour12);
  const [minute, setMinute] = useState(parsed.minute);
  const [ampm, setAmpm] = useState(parsed.ampm);

  useEffect(() => {
    setDate(parsed.date);
    setTime24(parsed.time24);
    setHour12(parsed.hour12);
    setMinute(parsed.minute);
    setAmpm(parsed.ampm);
  }, [parsed]);

  // Click outside listener for the popover
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowPopover(false);
      }
    };
    if (showPopover) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showPopover]);

  const emitISO = (dStr, h24Num, minNum) => {
    const hh = String(h24Num).padStart(2, '0');
    const mm = String(minNum).padStart(2, '0');
    const isoStr = `${dStr}T${hh}:${mm}`;
    if (typeof onChange === 'function') {
      onChange({ target: { name, value: isoStr } });
    }
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setDate(newDate);
    let [h, m] = time24.split(':');
    emitISO(newDate, parseInt(h, 10) || 0, parseInt(m, 10) || 0);
  };

  // Handler for native <input type="time"> (HH:mm)
  const handleNativeTimeChange = (e) => {
    const newTime24 = e.target.value;
    if (!newTime24) return;
    setTime24(newTime24);
    const [hStr, mStr] = newTime24.split(':');
    const h24Num = parseInt(hStr, 10) || 0;
    const minNum = parseInt(mStr, 10) || 0;

    const p = h24Num >= 12 ? 'PM' : 'AM';
    const h12Val = h24Num % 12 || 12;

    setHour12(h12Val);
    setMinute(minNum);
    setAmpm(p);

    emitISO(date, h24Num, minNum);
  };

  // Handler for custom popover updates
  const updateCustomTime = (h12Val, minVal, ampmVal) => {
    const h = h12Val !== undefined ? h12Val : hour12;
    const m = minVal !== undefined ? minVal : minute;
    const p = ampmVal || ampm;

    setHour12(h);
    setMinute(m);
    setAmpm(p);

    let h24 = h;
    if (p === 'PM' && h24 !== 12) h24 += 12;
    if (p === 'AM' && h24 === 12) h24 = 0;

    const newTime24 = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setTime24(newTime24);

    emitISO(date, h24, m);
  };

  const handleSetCurrentTime = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const h24 = now.getHours();
    const min = now.getMinutes();
    const p = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 || 12;

    const todayDate = `${yyyy}-${mm}-${dd}`;
    setDate(todayDate);
    setTime24(`${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
    setHour12(h12);
    setMinute(min);
    setAmpm(p);

    emitISO(todayDate, h24, min);
    setShowPopover(false);
  };

  // 12-Hour Preview String: e.g. "19/10/2026 02:30 PM"
  const formattedPreview = useMemo(() => {
    if (!date) return '';
    const parts = date.split('-');
    if (parts.length === 3) {
      const [yyyy, mm, dd] = parts;
      const hStr = String(hour12).padStart(2, '0');
      const mStr = String(minute).padStart(2, '0');
      return `${dd}/${mm}/${yyyy} ${hStr}:${mStr} ${ampm}`;
    }
    return '';
  }, [date, hour12, minute, ampm]);

  return (
    <div className={`space-y-0.5 w-full min-w-0 ${className}`}>
      {/* Row 1: Date Picker + Time Picker (Exact 2 elements, zero overflow) */}
      <div className="flex items-center gap-1.5 w-full min-w-0">
        {/* Native Date Picker */}
        <input
          type="date"
          value={date}
          required={required}
          disabled={disabled}
          onChange={handleDateChange}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
          className="flex-1 min-w-0 px-2 py-1 text-xs rounded-md border border-gray-300 focus:outline-none focus:border-gray-400 bg-white transition-colors"
          title="Select Date"
        />

        {/* Native Time Picker (Has native browser clock icon + dialog) */}
        <input
          type="time"
          value={time24}
          required={required}
          disabled={disabled}
          onChange={handleNativeTimeChange}
          onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
          className="w-[96px] shrink-0 px-1.5 py-1 text-xs font-semibold rounded-md border border-gray-300 focus:outline-none focus:border-gray-400 bg-white cursor-pointer transition-colors"
          title="Select Time (Click clock icon to select time)"
        />
      </div>

      {/* Row 2: 12-Hour formatted badge preview with Popover trigger + "Now" button */}
      <div className="flex items-center justify-between text-[10px] text-gray-500 pt-0.5 px-0.5 min-w-0">
        <div className="relative min-w-0" ref={popoverRef}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPopover(!showPopover)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
            className={`flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border transition-colors truncate max-w-full ${
              showPopover
                ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'text-blue-700 bg-blue-50 hover:bg-blue-100/80 border-blue-200'
            }`}
            title="Click to open 12-Hour interactive time picker"
          >
            <Clock size={11} className={`shrink-0 ${showPopover ? 'text-white' : 'text-blue-600'}`} />
            <span className="truncate">{formattedPreview}</span>
            <ChevronDown size={10} className={`shrink-0 ${showPopover ? 'text-white' : 'text-blue-500'}`} />
          </button>

          {/* 12-Hour Floating Time Picker Popover */}
          {showPopover && (
            <div className="absolute left-0 top-full mt-1.5 z-50 w-64 bg-white border border-gray-200 rounded-lg shadow-xl p-2.5 text-xs animation-fade-in">
              {/* Header: Digital Clock Display & AM/PM */}
              <div className="flex items-center justify-between pb-2 border-b border-gray-100 mb-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-sm font-bold text-gray-900 tracking-tight">
                    {String(hour12).padStart(2, '0')}:{String(minute).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-extrabold text-blue-600 ml-0.5">{ampm}</span>
                </div>

                {/* AM / PM Toggle Pills */}
                <div className="flex items-center bg-gray-100 p-0.5 rounded-md border border-gray-200">
                  <button
                    type="button"
                    onClick={() => updateCustomTime(hour12, minute, 'AM')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors ${
                      ampm === 'AM'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    AM
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCustomTime(hour12, minute, 'PM')}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors ${
                      ampm === 'PM'
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    PM
                  </button>
                </div>
              </div>

              {/* Hours Grid (1 to 12) */}
              <div className="mb-2">
                <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Select Hour</div>
                <div className="grid grid-cols-6 gap-1">
                  {hoursList.map((h) => {
                    const isSelected = hour12 === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => updateCustomTime(h, minute, ampm)}
                        className={`py-1 text-center font-bold text-xs rounded transition-all ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-2xs scale-105'
                            : 'bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-700 border border-gray-100'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minutes Grid (00, 05, 10 ... 55) */}
              <div className="mb-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-gray-400 mb-1">
                  <span>Select Minute</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={minute}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!isNaN(val) && val >= 0 && val <= 59) {
                        updateCustomTime(hour12, val, ampm);
                      }
                    }}
                    className="w-10 text-center font-bold text-xs py-0.5 border border-gray-200 rounded text-gray-800 bg-gray-50 focus:outline-none focus:border-blue-400"
                    title="Enter custom minute"
                  />
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {minutesList.map((m) => {
                    const isSelected = minute === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateCustomTime(hour12, m, ampm)}
                        className={`py-1 text-center font-medium text-[11px] rounded transition-all ${
                          isSelected
                            ? 'bg-blue-600 text-white font-bold shadow-2xs scale-105'
                            : 'bg-gray-50 hover:bg-blue-50 text-gray-700 hover:text-blue-700 border border-gray-100'
                        }`}
                      >
                        {String(m).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Preset Slots */}
              <div className="mb-2 pt-1 border-t border-gray-100">
                <div className="text-[10px] font-bold uppercase text-gray-400 mb-1">Quick Slots</div>
                <div className="flex flex-wrap gap-1">
                  {quickSlots.map((slot, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => updateCustomTime(slot.h, slot.m, slot.p)}
                      className="px-1.5 py-0.5 text-[10px] font-medium bg-gray-100 hover:bg-blue-100 text-gray-700 hover:text-blue-800 rounded border border-gray-200 transition-colors"
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-1.5 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleSetCurrentTime}
                  className="px-2 py-0.5 text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors flex items-center gap-1"
                >
                  <Clock size={11} />
                  Now
                </button>
                <button
                  type="button"
                  onClick={() => setShowPopover(false)}
                  className="px-2.5 py-0.5 bg-blue-600 text-white rounded text-[11px] font-bold hover:bg-blue-700 transition-colors flex items-center gap-1 shadow-2xs"
                >
                  <Check size={11} />
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Shortcut "Now" button */}
        <button
          type="button"
          disabled={disabled}
          onClick={handleSetCurrentTime}
          className="text-[10px] text-blue-600 hover:text-blue-800 hover:underline font-bold shrink-0 ml-1"
          title="Set to Current Time"
        >
          Now
        </button>
      </div>
    </div>
  );
};

export default DateTime12Picker;
