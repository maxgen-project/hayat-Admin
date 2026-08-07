import { useEffect, useState, useRef } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  getOpdById,
  updateOpd,
  deleteOpdNextVisit,
} from "../services/opd.services";

export default function OpdNextVisitUpdate({ id }) {
  const [opd, setOpd] = useState({ nextVisit: [] });
  const [loading, setLoading] = useState({});

  // ADD FORM
  const [form, setForm] = useState({
    visit: "",
  });

  // SUGGESTIONS STATE
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedDatetime, setSelectedDatetime] = useState(null); // Store datetime separately
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  // SUGGESTION OPTIONS
  const timeUnits = ["hours", "days", "weeks", "months", "years"];

  const inputRef = useRef(null);
  const addButtonRef = useRef(null);
  const suggestionsRef = useRef(null);

  useEffect(() => {
    fetchOpd();
  }, [id]);

  // 🔹 CALCULATE FUTURE DATE
  const calculateFutureDate = (value, unit) => {
    const now = new Date();
    const futureDate = new Date(now);

    switch (unit.toLowerCase()) {
      case 'hours':
        futureDate.setHours(now.getHours() + parseInt(value));
        break;
      case 'days':
        futureDate.setDate(now.getDate() + parseInt(value));
        break;
      case 'weeks':
        futureDate.setDate(now.getDate() + (parseInt(value) * 7));
        break;
      case 'months':
        futureDate.setMonth(now.getMonth() + parseInt(value));
        break;
      case 'years':
        futureDate.setFullYear(now.getFullYear() + parseInt(value));
        break;
      default:
        return now;
    }

    return futureDate;
  };

  // 🔹 FORMAT DATE FOR STORAGE
  const formatDateForStorage = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");

    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  };

  // 🔹 GENERATE SUGGESTIONS BASED ON INPUT
  const generateSuggestions = (value) => {
    if (!value || isNaN(value) || parseInt(value) <= 0) {
      setSuggestions([]);
      setShowSuggestions(false);
      setHighlightedIndex(-1);
      return;
    }

    const numericValue = parseInt(value);

    const newSuggestions = timeUnits.map((unit) => {
      const calculatedDate = calculateFutureDate(numericValue, unit);
      const formattedDate = formatDateForStorage(calculatedDate);
      const displayDate = formatDateTimeForDisplay(formattedDate);

      return {
        text: `${numericValue} ${unit}`,
        value: `${numericValue} ${unit}`,
        datetime: formattedDate,
        displayDate,
        unit,
      };
    });

    setSuggestions(newSuggestions);
    setShowSuggestions(true);
    setHighlightedIndex(-1);
  };

  // 🔹 HANDLE INPUT CHANGE WITH SUGGESTIONS
  const handleInputChange = (value, isEdit = false) => {
    if (isEdit) {
      setEditForm(prev => ({ ...prev, visit: value }));
    } else {
      setForm(prev => ({ ...prev, visit: value }));
    }

    // Check if input is a valid number
    const numericValue = parseInt(value);
    if (value && !isNaN(numericValue) && numericValue > 0) {
      generateSuggestions(value);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };
  const handleSuggestionKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === "Enter") {
        e.preventDefault();

        if (!loading.add && form.visit.trim()) {
          handleAdd();
        }
      }

      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();

      setHighlightedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );

      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();

      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );

      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();

      if (loading.add) return;

      // Highlighted option hai
      if (
        highlightedIndex >= 0 &&
        highlightedIndex < suggestions.length
      ) {
        const selectedSuggestion = suggestions[highlightedIndex];

        // Important:
        // suggestion ki value + datetime set karke
        // directly Add/submit karo
        setForm({
          visit: selectedSuggestion.text,
        });

        setSelectedDatetime(selectedSuggestion.datetime);

        setShowSuggestions(false);
        setSuggestions([]);
        setHighlightedIndex(-1);

        // Direct submit
        handleAdd(
          selectedSuggestion.text,
          selectedSuggestion.datetime
        );

        return;
      }

      // Koi option highlighted nahi hai
      if (form.visit.trim()) {
        handleAdd();
      }

      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();

      setShowSuggestions(false);
      setSuggestions([]);
      setHighlightedIndex(-1);
    }
  };
  // 🔹 SELECT SUGGESTION
  const selectSuggestion = (suggestion, isEdit = false) => {
    if (isEdit) {
      setEditForm({
        visit: suggestion.text,
      });
    } else {
      setForm({
        visit: suggestion.text,
      });
    }

    setSelectedDatetime(suggestion.datetime);

    setShowSuggestions(false);
    setSuggestions([]);
    setHighlightedIndex(-1);
  };
  // 🔹 FORMAT DATETIME FOR DISPLAY
  const formatDateTimeForDisplay = (datetime) => {
    if (!datetime) return "";

    try {
      let date;
      if (datetime.includes("T")) {
        date = new Date(datetime);
      } else {
        try {
          const [datePart, timePart] = datetime.split(" ");
          const [year, month, day] = datePart.split("-").map(Number);
          const [hours, minutes, seconds] = timePart
            ? timePart.split(":").map(Number)
            : [0, 0, 0];
          date = new Date(year, month - 1, day, hours, minutes, seconds);
        } catch {
          return datetime;
        }
      }

      return date.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch (error) {
      return datetime;
    }
  };

  // 🔹 FETCH OPD
  const fetchOpd = async () => {
    try {
      const res = await getOpdById(id);
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;

      const transformedVisits = (opdData?.nextVisit || []).map((item, index) => ({
        index,
        visit: item.visit || "",
        datetime: item.datetime || "",
        formatted_datetime: formatDateTimeForDisplay(item.datetime),
      }));

      setOpd({
        ...opdData,
        nextVisit: transformedVisits,
      });
    } catch (error) {
      console.error("Error fetching OPD:", error);
    }
  };

  // 🔹 PARSE VISIT STRING TO GET DATETIME
  const parseVisitToDatetime = (visitText) => {
    if (!visitText) return formatDateForStorage(new Date());

    // Check if it's already a date string
    if (visitText.includes('-') && (visitText.includes(':') || visitText.includes(' '))) {
      return visitText;
    }

    // Parse patterns like "6 days", "2 weeks", "3 months", "24 hours"
    const match = visitText.match(/^(\d+)\s+(day|week|month|hour)s?$/i);
    if (match) {
      const value = parseInt(match[1]);
      const unit = match[2].toLowerCase();
      const futureDate = calculateFutureDate(value, unit);
      return formatDateForStorage(futureDate);
    }

    // Default to current date
    return formatDateForStorage(new Date());
  };

  // 🔹 ADD NEW NEXT VISIT ENTRY
  const handleAdd = async (selectedVisit = null, selectedDateTime = null) => {
    const visit = (selectedVisit || form.visit).trim();

    if (!visit) {
      alert("Please enter next visit details");
      inputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      let datetime = selectedDateTime || selectedDatetime;

      if (!datetime) {
        datetime = parseVisitToDatetime(visit);
      }

      const newEntry = {
        visit,
        datetime,
      };

      const existingEntries = opd.nextVisit.map((item) => ({
        visit: item.visit,
        datetime: item.datetime,
      }));

      const updatedNextVisit = [...existingEntries, newEntry];

      await updateOpd(id, {
        nextVisit: updatedNextVisit,
      });

      // Reset
      setForm({ visit: "" });
      setSelectedDatetime(null);
      setSuggestions([]);
      setShowSuggestions(false);
      setHighlightedIndex(-1);

      await fetchOpd();

      // Add ke baad input par focus
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });

    } catch (error) {
      console.error("Error adding next visit:", error);
      alert("Failed to add next visit");

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });

    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE NEXT VISIT ENTRY
  const handleDelete = async (index) => {
    try {
      setLoading({ [index]: true });

      await deleteOpdNextVisit(id, index);

      await fetchOpd();
    } catch (error) {
      console.error("Error deleting next visit:", error);
      alert("Failed to delete next visit");
    } finally {
      setLoading({ [index]: false });
    }
  };

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target) &&
        inputRef.current &&
        !inputRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="w-full px-6 py-1">
      <>
        {/* ADD SECTION - Inline title + fields */}
        <div className="">{/* INPUT WITH SUGGESTIONS */}
          <div className="flex items-start gap-4 w-full">
            {/* Title - inline */}
            <h2 className="text-base font-semibold text-gray-800 whitespace-nowrap pt-2 w-[140px] flex-shrink-0">Next Visit</h2>

            {/* Input + Button row */}
            <div className="flex-1 flex flex-col md:flex-row gap-3 items-center w-full">
              <div className="relative w-full md:w-4/5" ref={suggestionsRef}>
                <input
                  ref={inputRef}
                  placeholder="Enter number (e.g., 6)"
                  value={form.visit}
                  onChange={(e) => handleInputChange(e.target.value, false)}
                  onKeyDown={handleSuggestionKeyDown}
                  onFocus={() => {
                    const value = form.visit;
                    const numericValue = parseInt(value);

                    if (
                      value &&
                      !isNaN(numericValue) &&
                      numericValue > 0
                    ) {
                      generateSuggestions(value);
                    }
                  }}
                  className="border border-black rounded-xl px-4 py-2 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                {/* SUGGESTIONS DROPDOWN */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-20 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-auto">
                    {suggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectSuggestion(suggestion, false);
                        }}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        className={`px-4 py-3 cursor-pointer border-b last:border-b-0 transition-colors ${highlightedIndex === index
                          ? "bg-blue-100"
                          : "hover:bg-blue-50"
                          }`}
                      >
                        <div className="font-medium">
                          {suggestion.text}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                ref={addButtonRef}
                type="button"
                onClick={handleAdd}
                disabled={loading.add}
                className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-bold hover:bg-blue-700 shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 w-full md:w-1/5 h-[42px] md:h-auto disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                {loading.add ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Adding...
                  </>
                ) : (
                  <>
                    <Plus size={14} />
                    Add
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* LIST OF NEXT VISITS */}
        <div className="mt-2">
          {opd.nextVisit.length === 0 ? (
            ""
          ) : (
            <div className="space-y-3">
              {opd.nextVisit.map((item) => (
                <div key={item.index}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="font-medium text-gray-900 text-md">
                          {item.visit}
                        </div>
                        {item.datetime && (
                          <div className="flex items-center gap-1">
                            <span className="text-xs bg-blue-100 text-blue-800 font-medium px-2 py-1 rounded">
                              Scheduled for:
                            </span>
                            <span className="text-sm text-gray-600">
                              {item.formatted_datetime ||
                                formatDateTimeForDisplay(item.datetime)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(item.index)}
                        disabled={loading[item.index]}
                        className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        {loading[item.index] ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    </div>
  );
}