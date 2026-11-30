import React, { useEffect, useState, useRef } from 'react';
import { getStaff } from '../../services/staff.services';
import { diet, createDiet, deleteMasterDiet } from '../../services/opd.services';
import AutocompleteInput from '../AutocompleteInput';
import { Plus, Trash2 } from 'lucide-react';
import { parseDate } from '../../utils/dateUtils';
import { toast } from 'react-toastify';

const formatNextVisitDate = (datetimeStr) => {
  if (!datetimeStr) return "";
  let cleanStr = datetimeStr.trim();
  if (cleanStr.includes('|')) {
    cleanStr = cleanStr.split('|')[1].trim();
  }

  const d = parseDate(cleanStr);
  if (d && !isNaN(d.getTime())) {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const dayName = days[d.getDay()];
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();

    const hasTime = cleanStr.includes(':') || /am|pm/i.test(cleanStr) || /t\d{2}/i.test(cleanStr);
    if (hasTime) {
      let hours = d.getHours();
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const ampm = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      const hh = String(hours).padStart(2, "0");
      return `${dd}/${mm}/${yyyy}, ${dayName} (${hh}:${minutes} ${ampm})`;
    }
    return `${dd}/${mm}/${yyyy}, ${dayName}`;
  }

  return cleanStr;
};

const isSundayVisit = (visitStr) => {
  if (!visitStr) return false;
  if (/sunday/i.test(visitStr)) return true;
  let datePart = visitStr;
  if (visitStr.includes('|')) datePart = visitStr.split('|')[1].trim();
  const d = new Date(datePart);
  if (!isNaN(d.getTime())) return d.getDay() === 0;
  return false;
};

const AdditionalFieldsSection = ({
  formData,
  setFormData,
  nextVisitInput,
  setNextVisitInput,
  handleAddNextVisit,
  handleRemoveItem
}) => {
  const [staff, setStaff] = useState([]);
  const [dietSuggestions, setDietSuggestions] = useState([]);
  const [dietInput, setDietInput] = useState('');

  // Suggestions state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);

  const timeUnits = ["hours", "days", "weeks", "months", "years"];

  useEffect(() => {
    fetchStaffList();
    fetchDietList();
  }, []);

  const fetchStaffList = async () => {
    try {
      const response = await getStaff();
      setStaff(response || []);
    } catch (error) {
      console.error('Error fetching staff list:', error);
    }
  };

  const fetchDietList = async () => {
    try {
      const res = await diet();
      const list = Array.isArray(res) ? res : (res?.data || res?.results || []);
      setDietSuggestions(list.map(d => ({
        id: d.id,
        name: d.name || d.diet_name || '',
        label: d.name || d.diet_name || ''
      })));
    } catch (error) {
      console.error('Error fetching diet list:', error);
    }
  };

  const currentDiets = Array.isArray(formData.diet)
    ? formData.diet
    : (formData.dd_note
        ? String(formData.dd_note).split(/[\n,]+/).map(s => s.trim()).filter(Boolean)
        : []);

  const handleAddDiet = async (customVal = null) => {
    const raw = (customVal !== null && customVal !== undefined) ? customVal : dietInput;
    const name = (typeof raw === 'object' ? (raw.name || raw.label) : String(raw || '')).trim();
    if (!name) return;

    if (currentDiets.some(d => d.toLowerCase() === name.toLowerCase())) {
      toast.warning(`Diet "${name}" is already added`);
      setDietInput('');
      return;
    }

    const existing = dietSuggestions.find(d => (d.name || d.label || '').toLowerCase().trim() === name.toLowerCase());
    if (!existing) {
      try {
        const created = await createDiet({ name });
        const item = created?.data || created;
        const newEntry = {
          id: item?.id,
          name: item?.name || name,
          label: item?.name || name
        };
        setDietSuggestions(prev => [...prev, newEntry]);
        toast.success(`New diet "${name}" created and added to suggestions!`);
      } catch (err) {
        console.error('Error creating diet:', err);
      }
    }

    const updated = [...currentDiets, name];
    setFormData(prev => ({
      ...prev,
      diet: updated,
      dd_note: updated.join(', ')
    }));
    setDietInput('');
  };

  const handleRemoveDiet = (index) => {
    const updated = currentDiets.filter((_, i) => i !== index);
    setFormData(prev => ({
      ...prev,
      diet: updated,
      dd_note: updated.join(', ')
    }));
  };

  const handleDeleteMasterDietSuggestion = async (item) => {
    const name = item.name || item.label;
    if (!window.confirm(`Are you sure you want to delete "${name}" from suggestions?`)) {
      return;
    }
    try {
      if (item.id) {
        await deleteMasterDiet(item.id);
      }
      setDietSuggestions(prev => prev.filter(d => d.id !== item.id && (d.name || d.label) !== name));
      toast.success(`Diet "${name}" deleted from suggestions!`);
    } catch (err) {
      console.error('Error deleting diet suggestion:', err);
      toast.error('Failed to delete diet suggestion');
    }
  };

  const calculateFutureDate = (value, unit) => {
    const now = new Date();
    const futureDate = new Date(now);
    const num = parseInt(value);

    switch (unit.toLowerCase()) {
      case 'hours':
        futureDate.setHours(now.getHours() + num);
        break;
      case 'days':
        futureDate.setDate(now.getDate() + num);
        break;
      case 'weeks':
        futureDate.setDate(now.getDate() + num * 7);
        break;
      case 'months':
        futureDate.setMonth(now.getMonth() + num);
        break;
      case 'years':
        futureDate.setFullYear(now.getFullYear() + num);
        break;
      default:
        break;
    }
    return futureDate;
  };

  const formatDateForStorage = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    const hh = String(hours).padStart(2, '0');
    return `${year}-${month}-${day} ${hh}:${minutes} ${ampm}`;
  };

  const handleInputChange = (value) => {
    setNextVisitInput(value);

    const numericValue = parseInt(value);
    if (value && !isNaN(numericValue) && numericValue > 0) {
      const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const newSuggestions = timeUnits.map((unit) => {
        const calculatedDate = calculateFutureDate(numericValue, unit);
        const dayName = daysOfWeek[calculatedDate.getDay()];
        const dd = String(calculatedDate.getDate()).padStart(2, "0");
        const mm = String(calculatedDate.getMonth() + 1).padStart(2, "0");
        const yyyy = calculatedDate.getFullYear();
        let hours = calculatedDate.getHours();
        const minutes = String(calculatedDate.getMinutes()).padStart(2, "0");
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        const hh = String(hours).padStart(2, '0');
        const timeStr = unit.toLowerCase() === 'hours' ? ` (${hh}:${minutes} ${ampm})` : '';
        return {
          text: `${numericValue} ${unit}`,
          unit,
          value: numericValue,
          dayName,
          dateFormatted: `${dd}/${mm}/${yyyy}${timeStr}`,
          date: formatDateForStorage(calculatedDate)
        };
      });
      setSuggestions(newSuggestions);
      setShowSuggestions(true);
      setActiveSuggestionIndex(0);
    } else {
      setShowSuggestions(false);
      setActiveSuggestionIndex(-1);
    }
  };

  // Directly add suggestion to list
  const selectSuggestion = (suggestion) => {
    const valueToAdd = `${suggestion.text} | ${suggestion.date}`;
    handleAddNextVisit(valueToAdd);
    setNextVisitInput('');
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setActiveSuggestionIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : 0));
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (showSuggestions && suggestions.length > 0) {
        setActiveSuggestionIndex(prev => (prev > 0 ? prev - 1 : suggestions.length - 1));
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && activeSuggestionIndex >= 0 && activeSuggestionIndex < suggestions.length) {
        selectSuggestion(suggestions[activeSuggestionIndex]);
      } else if (showSuggestions && suggestions.length > 0) {
        selectSuggestion(suggestions[0]);
      } else if (nextVisitInput && nextVisitInput.trim()) {
        const num = parseInt(nextVisitInput);
        if (!isNaN(num) && num > 0) {
          const fDate = calculateFutureDate(num, 'days');
          selectSuggestion({
            text: `${num} days`,
            date: formatDateForStorage(fDate)
          });
        } else {
          handleAddNextVisit(nextVisitInput.trim());
          setNextVisitInput('');
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="space-y-1.5 pb-0.5">
      {/* Row Layout for Next Visit */}
      <div>
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Next Visit</h4>

          <div className="flex-1 flex gap-2 items-center">
            <div className="relative flex-1" ref={suggestionsRef}>
              <input
                ref={inputRef}
                type="text"
                value={nextVisitInput.split(' | ')[0]}
                onChange={(e) => handleInputChange(e.target.value)}
                onFocus={() => {
                  const numericValue = parseInt(nextVisitInput);
                  if (nextVisitInput && !isNaN(numericValue) && numericValue > 0) {
                    handleInputChange(nextVisitInput);
                  }
                }}
                onKeyDown={handleKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
                placeholder="Enter number (e.g., 6) or text"
              />

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-30 w-full min-w-[280px] left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {suggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        selectSuggestion(suggestion);
                      }}
                      onMouseEnter={() => setActiveSuggestionIndex(index)}
                      className={`px-2.5 py-1.5 cursor-pointer flex items-center justify-start gap-2.5 border-b border-gray-100 last:border-b-0 transition-colors ${
                        index === activeSuggestionIndex ? 'bg-blue-100' : 'hover:bg-blue-50'
                      }`}
                    >
                      <div className="font-semibold text-gray-800 text-[11px]">{suggestion.text}</div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="text-gray-500 font-normal">{suggestion.dateFormatted}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            suggestion.dayName === 'Sunday'
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {suggestion.dayName}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (showSuggestions && activeSuggestionIndex >= 0 && activeSuggestionIndex < suggestions.length) {
                  selectSuggestion(suggestions[activeSuggestionIndex]);
                } else if (suggestions.length > 0) {
                  selectSuggestion(suggestions[0]);
                } else if (nextVisitInput.trim()) {
                  const num = parseInt(nextVisitInput);
                  if (!isNaN(num) && num > 0) {
                    const fDate = calculateFutureDate(num, 'days');
                    selectSuggestion({
                      text: `${num} days`,
                      date: formatDateForStorage(fDate)
                    });
                  } else {
                    handleAddNextVisit(nextVisitInput.trim());
                    setNextVisitInput('');
                  }
                }
              }}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Next Visit"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* List of Visits Below the Input Row */}
        {formData.next_visit && formData.next_visit.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {formData.next_visit.map((visit, index) => {
              const parts = visit.split(' | ');
              const visitText = parts[0];
              const dateText = parts[1] || '';
              const formattedDateWithDay = formatNextVisitDate(dateText || visitText);
              const isSunday = isSundayVisit(dateText || visitText);

              return (
                <div
                  key={index}
                  className={`inline-flex items-center gap-1.5 border rounded-md px-2 py-0.5 shadow-2xs ${
                    isSunday ? 'bg-red-100 border-red-200' : 'bg-blue-100 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 leading-tight">
                    <span className={`text-[11px] font-bold uppercase ${isSunday ? 'text-red-950' : 'text-blue-950'}`}>
                      {visitText}
                    </span>
                    {dateText && formattedDateWithDay && (
                      <span className={`text-[10px] font-bold ${isSunday ? 'text-red-800' : 'text-blue-800'}`}>
                        ({formattedDateWithDay})
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem('next_visit', index)}
                    className={`rounded p-0.5 transition-colors ml-1 shrink-0 ${
                      isSunday
                        ? 'text-red-700 hover:text-red-900 hover:bg-red-200/80'
                        : 'text-red-600 hover:text-red-800 hover:bg-red-200/80'
                    }`}
                    title="Remove next visit"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Suggested Diet Row (Formerly DD Note) */}
      <div className="pb-0.5">
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Suggested Diet</h4>
          <div className="flex-1 flex gap-2 items-center">
            <div className="flex-1">
              <AutocompleteInput
                value={dietInput}
                onChange={(value) => {
                  if (value && typeof value === 'object') {
                    setDietInput(value.name || value.label || '');
                  } else {
                    setDietInput(value || '');
                  }
                }}
                onEnter={() => handleAddDiet()}
                onCreateNew={async (newVal) => {
                  await handleAddDiet(newVal);
                }}
                onDeleteSuggestion={handleDeleteMasterDietSuggestion}
                suggestions={dietSuggestions}
                label=""
                placeholder="Type diet name or select from list"
              />
            </div>
            <button
              type="button"
              onClick={() => handleAddDiet()}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Diet"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {currentDiets.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {currentDiets.map((dName, index) => (
              <div
                key={index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px]">{dName}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveDiet(index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                  title="Remove diet"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Staff Member Row */}
      <div className="flex items-center gap-3">
        <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Staff Member</h4>
        <div className="flex-1">
          <select
            value={formData.staff_data || ''}
            onChange={(e) => {
              const staffId = parseInt(e.target.value);
              const selected = staff.find((s) => s.id === staffId);
              setFormData((prev) => ({ ...prev, staff_data: selected?.id || null }));
            }}
            className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
          >
            <option value="">Select Staff Member</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.staff_name || member.name} {member.department ? `(${member.department})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default AdditionalFieldsSection;