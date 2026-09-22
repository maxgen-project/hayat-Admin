import { useEffect, useState, useRef } from "react";
import { Plus, Trash2, CalendarDays } from "lucide-react";
import { formatDateWithDay, parseDate } from "../utils/dateUtils";

export default function OpdNextVisitUpdate({ id, data = [], onUpdate }) {
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ visit: "" });
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedDatetime, setSelectedDatetime] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const timeUnits = ["hours", "days", "weeks", "months", "years"];

  const inputRef = useRef(null);
  const addButtonRef = useRef(null);
  const suggestionsRef = useRef(null);
  const dateInputRef = useRef(null);

  const calculateFutureDate = (value, unit) => {
    const now = new Date();
    const futureDate = new Date(now);
    switch (unit.toLowerCase()) {
      case 'hours': futureDate.setHours(now.getHours() + parseInt(value)); break;
      case 'days': futureDate.setDate(now.getDate() + parseInt(value)); break;
      case 'weeks': futureDate.setDate(now.getDate() + (parseInt(value) * 7)); break;
      case 'months': futureDate.setMonth(now.getMonth() + parseInt(value)); break;
      case 'years': futureDate.setFullYear(now.getFullYear() + parseInt(value)); break;
      default: return now;
    }
    return futureDate;
  };

  const formatDateForStorage = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  const formatDateTimeForDisplay = (datetime) => {
    if (!datetime) return "";
    try {
      let date;
      if (datetime.includes("T")) { date = new Date(datetime); }
      else {
        try {
          const [datePart, timePart] = datetime.split(" ");
          const [year, month, day] = datePart.split("-").map(Number);
          const [hours, minutes, seconds] = timePart ? timePart.split(":").map(Number) : [0, 0, 0];
          date = new Date(year, month - 1, day, hours, minutes, seconds);
        } catch { return datetime; }
      }
      return formatDateWithDay(date);
    } catch (error) { return datetime; }
  };

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const generateSuggestions = (value) => {
    if (!value || !value.trim()) {
      setSuggestions([]); setShowSuggestions(false); setHighlightedIndex(-1); return;
    }

    const trimmed = value.trim();

    // Check if input is a recognized date format (e.g. DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD)
    const parsedDate = parseDate(trimmed);
    if (parsedDate && !isNaN(parsedDate.getTime()) && !/^\d+$/.test(trimmed)) {
      const dayName = daysOfWeek[parsedDate.getDay()];
      const dd = String(parsedDate.getDate()).padStart(2, "0");
      const mm = String(parsedDate.getMonth() + 1).padStart(2, "0");
      const yyyy = parsedDate.getFullYear();
      const formattedDate = `${dd}/${mm}/${yyyy}`;
      const storageDate = formatDateForStorage(parsedDate);

      setSuggestions([{
        text: `${formattedDate}, ${dayName}`,
        value: `${formattedDate}, ${dayName}`,
        datetime: storageDate,
        dateFormatted: formattedDate,
        dayName,
        unit: 'date'
      }]);
      setShowSuggestions(true);
      setHighlightedIndex(0);
      return;
    }

    const numericValue = parseInt(trimmed, 10);
    if (!isNaN(numericValue) && numericValue > 0) {
      const unitQuery = trimmed.replace(/^\d+\s*/, "").toLowerCase();
      const filteredUnits = unitQuery 
        ? timeUnits.filter(u => u.startsWith(unitQuery))
        : timeUnits;

      const unitsToUse = filteredUnits.length > 0 ? filteredUnits : timeUnits;

      const newSuggestions = unitsToUse.map((unit) => {
        const calculatedDate = calculateFutureDate(numericValue, unit);
        const formattedDate = formatDateForStorage(calculatedDate);
        const dayName = daysOfWeek[calculatedDate.getDay()];
        const dd = String(calculatedDate.getDate()).padStart(2, "0");
        const mm = String(calculatedDate.getMonth() + 1).padStart(2, "0");
        const yyyy = calculatedDate.getFullYear();
        const dateFormatted = `${dd}/${mm}/${yyyy}`;

        return {
          text: `${numericValue} ${unit}`,
          value: `${numericValue} ${unit}`,
          datetime: formattedDate,
          dateFormatted,
          dayName,
          unit
        };
      });

      setSuggestions(newSuggestions);
      setShowSuggestions(true);
      setHighlightedIndex(-1);
      return;
    }

    setSuggestions([]);
    setShowSuggestions(false);
    setHighlightedIndex(-1);
  };

  const handleInputChange = (value) => {
    setForm(prev => ({ ...prev, visit: value }));
    if (value && value.trim()) {
      generateSuggestions(value);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };

  const handleSuggestionKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") { e.preventDefault(); if (!loading.add && form.visit.trim()) handleAdd(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlightedIndex(prev => prev < suggestions.length - 1 ? prev + 1 : 0); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); setHighlightedIndex(prev => prev > 0 ? prev - 1 : suggestions.length - 1); return; }
    if (e.key === "Enter") {
      e.preventDefault();
      if (loading.add) return;
      const selIndex = highlightedIndex >= 0 ? highlightedIndex : 0;
      if (selIndex >= 0 && selIndex < suggestions.length) {
        const sel = suggestions[selIndex];
        selectSuggestion(sel);
        return;
      }
      if (form.visit.trim()) handleAdd();
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); setShowSuggestions(false); setSuggestions([]); setHighlightedIndex(-1); }
  };

  const selectSuggestion = (suggestion) => {
    setForm({ visit: suggestion.text });
    setSelectedDatetime(suggestion.datetime);
    setShowSuggestions(false);
    setSuggestions([]);
    setHighlightedIndex(-1);
    handleAdd(suggestion.text, suggestion.datetime);
  };

  const parseVisitToDatetime = (visitText) => {
    if (!visitText) return formatDateForStorage(new Date());
    if (visitText.includes('-') && (visitText.includes(':') || visitText.includes(' '))) return visitText;

    const parsed = parseDate(visitText);
    if (parsed && !isNaN(parsed.getTime())) {
      return formatDateForStorage(parsed);
    }

    const match = visitText.match(/^(\d+)\s+(day|week|month|hour|year)s?$/i);
    if (match) {
      return formatDateForStorage(calculateFutureDate(parseInt(match[1], 10), match[2].toLowerCase()));
    }
    return formatDateForStorage(new Date());
  };

  const handleCustomDateSelect = (dateStr) => {
    if (!dateStr) return;
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d, 10, 0, 0);
    const dayName = daysOfWeek[dateObj.getDay()];
    const dd = String(d).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    const formattedDate = `${dd}/${mm}/${y}`;
    const storageDate = formatDateForStorage(dateObj);

    handleAdd(`${formattedDate}, ${dayName}`, storageDate);
    if (dateInputRef.current) {
      dateInputRef.current.value = "";
    }
  };

  const handleAdd = async (selectedVisit = null, selectedDateTime = null) => {
    let visit = (selectedVisit || form.visit || "").trim();
    let datetime = selectedDateTime || selectedDatetime;

    if (!selectedVisit && showSuggestions && highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
      const sel = suggestions[highlightedIndex];
      visit = sel.text;
      datetime = sel.datetime;
    }

    if (!visit) { alert("Please enter next visit details"); inputRef.current?.focus(); return; }
    try {
      setLoading({ add: true });
      if (!datetime) datetime = parseVisitToDatetime(visit);

      const newEntry = { visit, datetime };

      const currentList = Array.isArray(data) ? data : [];
      if (onUpdate) {
        onUpdate([...currentList, newEntry]);
      }

      setForm({ visit: "" }); setSelectedDatetime(null); setSuggestions([]); setShowSuggestions(false); setHighlightedIndex(-1);
      requestAnimationFrame(() => inputRef.current?.focus());
    } catch (error) {
      console.error("Error adding next visit:", error);
      alert("Failed to add next visit");
      requestAnimationFrame(() => inputRef.current?.focus());
    } finally { setLoading({ add: false }); }
  };

  const handleDelete = (indexToDelete) => {
    const currentList = Array.isArray(data) ? data : [];
    const updatedList = currentList.filter((_, idx) => idx !== indexToDelete);
    if (onUpdate) {
      onUpdate(updatedList);
    }
  };

  const currentNextVisits = Array.isArray(data) ? data : [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target) && inputRef.current && !inputRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatNextVisitDate = (datetimeStr) => {
    if (!datetimeStr) return "";
    const datePart = datetimeStr.split(" ")[0];

    let year, month, day;

    if (datePart.includes("-")) {
      const parts = datePart.split("-");
      if (parts.length === 3 && parts[0].length === 4) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10);
        day = parseInt(parts[2], 10);
      }
    } else if (datePart.includes("/")) {
      const parts = datePart.split("/");
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          year = parseInt(parts[0], 10);
          month = parseInt(parts[1], 10);
          day = parseInt(parts[2], 10);
        } else if (parts[2].length === 4) {
          const p1 = parseInt(parts[0], 10);
          const p2 = parseInt(parts[1], 10);
          year = parseInt(parts[2], 10);

          if (!isNaN(p1) && !isNaN(p2)) {
            if (p2 > 12) {
              month = p1;
              day = p2;
            } else if (p1 > 12) {
              day = p1;
              month = p2;
            } else {
              month = p1;
              day = p2;
            }
          }
        }
      }
    }

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    if (year && month && day) {
      const dateObj = new Date(year, month - 1, day);
      if (!isNaN(dateObj.getTime())) {
        const dayName = days[dateObj.getDay()];
        const d = String(day).padStart(2, "0");
        const m = String(month).padStart(2, "0");
        return `${d}/${m}/${year}, ${dayName}`;
      }
    }

    const fallbackObj = new Date(datetimeStr);
    if (!isNaN(fallbackObj.getTime())) {
      const dayName = days[fallbackObj.getDay()];
      const d = String(fallbackObj.getDate()).padStart(2, "0");
      const m = String(fallbackObj.getMonth() + 1).padStart(2, "0");
      const y = fallbackObj.getFullYear();
      return `${d}/${m}/${y}, ${dayName}`;
    }

    return datePart;
  };

  const isSundayVisit = (item) => {
    if (!item) return false;
    if (typeof item.visit === "string" && /sunday/i.test(item.visit)) return true;
    if (!item.datetime) return false;

    const formatted = formatNextVisitDate(item.datetime);
    if (formatted && /sunday/i.test(formatted)) return true;

    const parsed = parseDate(item.datetime);
    if (parsed && !isNaN(parsed.getTime())) {
      return parsed.getDay() === 0;
    }
    return false;
  };

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Next Visit</h3>
        <div className="flex-1 flex gap-2 items-center" ref={suggestionsRef}>
          <div className="relative flex-1">
            <input
              ref={inputRef}
              placeholder="Enter number (e.g., 6) or date"
              value={form.visit}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleSuggestionKeyDown}
              onFocus={() => {
                if (form.visit && form.visit.trim()) {
                  generateSuggestions(form.visit);
                }
              }}
              className="w-full pl-2.5 pr-8 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                try {
                  dateInputRef.current?.showPicker();
                } catch {
                  dateInputRef.current?.focus();
                }
              }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600 transition-colors p-0.5 rounded cursor-pointer"
              title="Select date from calendar"
            >
              <CalendarDays size={15} />
            </button>
            <input
              ref={dateInputRef}
              type="date"
              className="sr-only"
              onChange={(e) => handleCustomDateSelect(e.target.value)}
            />

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-30 w-full min-w-[280px] mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    onMouseDown={(e) => { e.preventDefault(); selectSuggestion(suggestion); }}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`px-2.5 py-1.5 cursor-pointer font-medium text-[11px] flex items-center justify-start gap-2.5 border-b border-gray-100 last:border-b-0 transition-colors ${
                      highlightedIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'
                    }`}
                  >
                    <span className="font-semibold text-gray-800">{suggestion.text}</span>
                    <div className="flex items-center gap-1.5 text-[11px]">
                      {suggestion.dateFormatted && (
                        <span className="text-gray-500 font-normal">{suggestion.dateFormatted}</span>
                      )}
                      {suggestion.dayName && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            suggestion.dayName === 'Sunday'
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {suggestion.dayName}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleAdd()}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Next Visit"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {currentNextVisits.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {currentNextVisits.map((item, index) => {
            const isSunday = isSundayVisit(item);
            return (
              <div
                key={index}
                className={`inline-flex items-center gap-1.5 border rounded-md px-2 py-0.5 shadow-2xs ${
                  isSunday
                    ? "bg-red-100 border-red-200"
                    : "bg-blue-100 border-gray-200"
                }`}
              >
                <div className="flex items-center gap-1.5 leading-tight">
                  <span
                    className={`text-[11px] font-bold uppercase ${
                      isSunday ? "text-red-950" : "text-blue-950"
                    }`}
                  >
                    {item.visit}
                  </span>
                  {item.datetime && (
                    <span
                      className={`text-[10px] font-bold ${
                        isSunday ? "text-red-800" : "text-blue-800"
                      }`}
                    >
                      ({formatNextVisitDate(item.datetime)})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(index)}
                  className={`rounded p-0.5 transition-colors ml-1 shrink-0 ${
                    isSunday
                      ? "text-red-700 hover:text-red-900 hover:bg-red-200/80"
                      : "text-red-600 hover:text-red-800 hover:bg-red-200/80"
                  }`}
                  title="Remove date"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}