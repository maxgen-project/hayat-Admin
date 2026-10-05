// components/opd/AdviceForm.jsx
import React, { useState, useEffect, useRef, useImperativeHandle } from 'react';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { opinion, createOpinion } from '../../services/opd.services';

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

const isSundayVisit = (visit) => {
  if (!visit) return false;
  if (typeof visit.visit === "string" && /sunday/i.test(visit.visit)) return true;
  if (!visit.datetime) return false;
  const formatted = formatNextVisitDate(visit.datetime);
  if (formatted && /sunday/i.test(formatted)) return true;
  const parsed = new Date(visit.datetime);
  if (!isNaN(parsed.getTime())) return parsed.getDay() === 0;
  return false;
};

const AdviceForm = React.forwardRef(({ control, watch, setValue }, ref) => {
  const notes = watch('Note') || [];
  const nextVisits = watch('nextVisit') || [];
  const [opinionList, setOpinionList] = useState([]);
  const [loading, setLoading] = useState(true);

  // ---- Next Visit state ----
  const [nextVisitInput, setNextVisitInput] = useState('');
  const [visitSuggestions, setVisitSuggestions] = useState([]);
  const [showVisitSuggestions, setShowVisitSuggestions] = useState(false);
  const [visitHighlightedIndex, setVisitHighlightedIndex] = useState(-1);
  const visitInputRef = useRef(null);
  const timeUnits = ["hours", "days", "weeks", "months", "years"];

  // ---- Notes state ----
  const [noteForm, setNoteForm] = useState({
    opinion_name: '',
    opinion_id: null
  });
  const [noteSearchResults, setNoteSearchResults] = useState([]);
  const [showNoteDropdown, setShowNoteDropdown] = useState(false);
  const [noteHighlightIndex, setNoteHighlightIndex] = useState(-1);
  const noteInputRef = useRef(null);

  useEffect(() => {
    fetchOpinionList();
  }, []);

  const fetchOpinionList = async () => {
    try {
      setLoading(true);
      const data = await opinion();

      if (Array.isArray(data)) {
        setOpinionList(data);
      } else if (Array.isArray(data?.data)) {
        setOpinionList(data.data);
      } else if (Array.isArray(data?.results)) {
        setOpinionList(data.results);
      } else {
        setOpinionList([]);
      }
    } catch (error) {
      console.error('Error fetching opinions:', error);
      setOpinionList([]);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = now.getHours() >= 12 ? 'PM' : 'AM';

    return `${month}/${day}/${year} ${hours}:${minutes} ${ampm}`;
  };

  // ---- Next Visit logic ----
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

  const handleVisitSelect = (suggestion) => {
    const futureDate = calculateFutureDate(suggestion.value, suggestion.unit);
    const dateString = futureDate.toISOString().split('T')[0];
    addNextVisit(dateString, suggestion.text);
    setNextVisitInput('');
    setShowVisitSuggestions(false);
    setVisitHighlightedIndex(-1);
  };

  const handleVisitKeyDown = (e) => {
    if (!showVisitSuggestions || visitSuggestions.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = nextVisitInput.trim();
        if (val) {
          const num = parseInt(val);
          if (!isNaN(num) && num > 0) {
            handleVisitSelect({ text: `${num} days`, unit: 'days', value: num });
          } else {
            addNextVisit('', val);
            setNextVisitInput('');
          }
        }
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setVisitHighlightedIndex((prev) => (prev < visitSuggestions.length - 1 ? prev + 1 : 0));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setVisitHighlightedIndex((prev) => (prev > 0 ? prev - 1 : visitSuggestions.length - 1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const targetIndex = visitHighlightedIndex >= 0 ? visitHighlightedIndex : 0;
      if (targetIndex >= 0 && targetIndex < visitSuggestions.length) {
        handleVisitSelect(visitSuggestions[targetIndex]);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setShowVisitSuggestions(false);
      setVisitHighlightedIndex(-1);
      return;
    }
  };

  const formatVisitDate = (dateString) => {
    if (!dateString) return { visit: '', datetime: '' };

    const date = new Date(dateString);

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayName = days[date.getDay()];
    const visit = `${day}/${month}/${year} (${dayName})`;

    const datetimeMonth = String(date.getMonth() + 1).padStart(2, '0');
    const datetimeDay = String(date.getDate()).padStart(2, '0');
    const datetimeYear = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const datetime = `${datetimeDay}/${datetimeMonth}/${datetimeYear} ${hours}:${minutes} ${ampm}`;

    return { visit, datetime };
  };

  const addNextVisit = (dateString = '', visitLabel = '') => {
    const formattedDate = dateString ? formatVisitDate(dateString) : { visit: '', datetime: '' };

    if (visitLabel) {
      formattedDate.visit = visitLabel;
    }

    setValue('nextVisit', [...nextVisits, formattedDate]);
  };

  const updateNextVisit = (index, dateString) => {
    if (!dateString) return;

    const formattedDate = formatVisitDate(dateString);
    const updatedVisits = [...nextVisits];
    updatedVisits[index] = formattedDate;
    setValue('nextVisit', updatedVisits);
  };

  const removeNextVisit = (index) => {
    setValue('nextVisit', nextVisits.filter((_, i) => i !== index));
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const handleDateKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addNextVisit();
    }
  };

  // ---- Notes logic ----
  const handleNoteSearch = (value) => {
    setNoteForm(prev => ({
      ...prev,
      opinion_name: value,
      opinion_id: null
    }));
    setNoteHighlightIndex(-1);

    if (value.trim()) {
      if (Array.isArray(opinionList)) {
        const filtered = opinionList.filter(o => {
          const opinionName = o?.opinion_name || o?.name || '';
          return opinionName.toLowerCase().includes(value.toLowerCase());
        });
        setNoteSearchResults(filtered);
      }
      setShowNoteDropdown(true);
    } else {
      setNoteSearchResults([]);
      setShowNoteDropdown(false);
    }
  };

  const selectNote = (opinionItem) => {
    const opinionName = opinionItem?.opinion_name || opinionItem?.name || '';
    if (!opinionName) return;
    addNote(opinionName, opinionItem.id);
  };

  const createNewOpinion = async (name) => {
    try {
      const response = await createOpinion({ opinion_name: name });
      const created = response?.data || response;

      if (created && created.id) {
        setOpinionList(prev => Array.isArray(prev) ? [...prev, created] : [created]);
        return created.id;
      }
      throw new Error('Invalid response');
    } catch (error) {
      console.error('Error creating opinion:', error);
      throw error;
    }
  };

  const addNote = async (customName = null, customId = null) => {
    const nameToAdd = (customName !== null ? customName : noteForm.opinion_name || '').trim();
    if (!nameToAdd) {
      if (customName === null) {
        alert('Please enter note');
      }
      return;
    }

    let opinionId = customId || noteForm.opinion_id;

    if (!opinionId) {
      const existing = Array.isArray(opinionList) ? opinionList.find(
        o => {
          const opinionName = o?.opinion_name || o?.name || '';
          return opinionName.toLowerCase() === nameToAdd.toLowerCase();
        }
      ) : null;

      if (existing) {
        opinionId = existing.id;
      } else {
        try {
          opinionId = await createNewOpinion(nameToAdd);
        } catch (error) {
          alert('Failed to create new note');
          return;
        }
      }
    }

    const currentNotes = watch('Note') || [];
    const isDuplicate = currentNotes.some(item => {
      const existingId = typeof item.opinion_details_data === 'object' ? item.opinion_details_data?.id : item.opinion_details_data;
      const existingName = item.opinion_name || item.name || '';
      return (opinionId && existingId === opinionId) || (existingName.toLowerCase() === nameToAdd.toLowerCase());
    });

    if (!isDuplicate) {
      const newNote = {
        datetime: getCurrentDateTime(),
        opinion_details_data: opinionId,
        opinion_name: nameToAdd
      };
      setValue('Note', [...currentNotes, newNote], { shouldDirty: true });
    }

    setNoteForm({
      opinion_name: '',
      opinion_id: null
    });
    setShowNoteDropdown(false);
    setNoteSearchResults([]);
    setNoteHighlightIndex(-1);
  };

  const handleNoteKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setNoteHighlightIndex(prev => prev < noteSearchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setNoteHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showNoteDropdown && noteHighlightIndex >= 0 && noteHighlightIndex < noteSearchResults.length) {
        selectNote(noteSearchResults[noteHighlightIndex]);
      } else if (showNoteDropdown && noteHighlightIndex === noteSearchResults.length) {
        addNote();
      } else {
        addNote();
      }
    }
  };

  const removeNote = (index) => {
    setValue('Note', notes.filter((_, i) => i !== index), { shouldDirty: true });
  };

  useImperativeHandle(ref, () => ({
    flushPending: async () => {
      if (noteForm.opinion_name && noteForm.opinion_name.trim()) {
        await addNote(noteForm.opinion_name.trim(), noteForm.opinion_id);
      }
      if (nextVisitInput && nextVisitInput.trim()) {
        const num = parseInt(nextVisitInput);
        if (!isNaN(num) && num > 0) {
          handleVisitSelect({ text: `${num} days`, unit: 'days', value: num });
        } else {
          addNextVisit('', nextVisitInput.trim());
          setNextVisitInput('');
        }
      }
    }
  }));

  return (
    <div className="space-y-1.5">
      {/* Next Visit Section */}
      <div className="pb-0.5">
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Next Visit</h4>
          <div className="flex-1 flex gap-2 items-center">
            <div className="relative flex-1">
              <input
                ref={visitInputRef}
                type="text"
                placeholder="Enter number (e.g., 6)"
                value={nextVisitInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setNextVisitInput(val);
                  const num = parseInt(val);
                  if (val && !isNaN(num) && num > 0) {
                    const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
                    setVisitSuggestions(timeUnits.map(u => {
                      const fDate = calculateFutureDate(num, u);
                      const dayName = daysOfWeek[fDate.getDay()];
                      const dd = String(fDate.getDate()).padStart(2, "0");
                      const mm = String(fDate.getMonth() + 1).padStart(2, "0");
                      const yyyy = fDate.getFullYear();
                      return {
                        text: `${num} ${u}`,
                        unit: u,
                        value: num,
                        dayName,
                        dateFormatted: `${dd}/${mm}/${yyyy}`
                      };
                    }));
                    setShowVisitSuggestions(true);
                    setVisitHighlightedIndex(0);
                  } else {
                    setShowVisitSuggestions(false);
                    setVisitHighlightedIndex(-1);
                  }
                }}
                onKeyDown={handleVisitKeyDown}
                onBlur={() => setTimeout(() => setShowVisitSuggestions(false), 200)}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showVisitSuggestions && visitSuggestions.length > 0 && (
                <div className="absolute z-20 w-full min-w-[280px] mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {visitSuggestions.map((s, i) => (
                    <div
                      key={i}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleVisitSelect(s);
                      }}
                      onMouseEnter={() => setVisitHighlightedIndex(i)}
                      className={`px-2.5 py-1.5 cursor-pointer flex items-center justify-start gap-2.5 border-b border-gray-100 last:border-b-0 transition-colors ${i === visitHighlightedIndex ? "bg-blue-100" : "hover:bg-blue-50"
                        }`}
                    >
                      <div className="font-semibold text-gray-800 text-[11px]">{s.text}</div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="text-gray-500 font-normal">{s.dateFormatted}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.dayName === "Sunday"
                            ? "bg-red-100 text-red-700 border border-red-200"
                            : "bg-blue-100 text-blue-800 border border-blue-200"
                            }`}
                        >
                          {s.dayName}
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
                if (showVisitSuggestions && visitHighlightedIndex >= 0 && visitHighlightedIndex < visitSuggestions.length) {
                  handleVisitSelect(visitSuggestions[visitHighlightedIndex]);
                } else if (visitSuggestions.length > 0) {
                  handleVisitSelect(visitSuggestions[0]);
                } else if (nextVisitInput.trim()) {
                  const num = parseInt(nextVisitInput);
                  if (!isNaN(num) && num > 0) {
                    handleVisitSelect({ text: `${num} days`, unit: 'days', value: num });
                  } else {
                    addNextVisit('', nextVisitInput.trim());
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

        {/* Next Visit Dates List */}
        {nextVisits.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {nextVisits.map((visit, index) => {
              const dateValue = visit.datetime ?
                new Date(
                  parseInt(visit.datetime.split('/')[2].split(' ')[0]),
                  parseInt(visit.datetime.split('/')[0]) - 1,
                  parseInt(visit.datetime.split('/')[1])
                ).toISOString().split('T')[0] : '';

              const isSunday = isSundayVisit(visit);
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
                      {visit.visit}
                    </span>
                    {visit.datetime && (
                      <span
                        className={`text-[10px] font-bold ${
                          isSunday ? "text-red-800" : "text-blue-800"
                        }`}
                      >
                        ({formatNextVisitDate(visit.datetime)})
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeNextVisit(index)}
                    className={`rounded p-0.5 transition-colors ml-1 shrink-0 ${
                      isSunday
                        ? "text-red-700 hover:text-red-900 hover:bg-red-200/80"
                        : "text-red-600 hover:text-red-800 hover:bg-red-200/80"
                    }`}
                    title="Remove date"
                  >
                    <Trash2 size={13} />
                  </button>

                  <div className="hidden">
                    <Controller
                      name={`nextVisit.${index}.visit`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`nextVisit.${index}.datetime`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Notes Section */}
      <div className="pb-0.5">
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Notes</h4>
          <div className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <input
                ref={noteInputRef}
                type="text"
                placeholder="Type note"
                value={noteForm.opinion_name}
                onChange={(e) => handleNoteSearch(e.target.value)}
                onFocus={() => noteForm.opinion_name && handleNoteSearch(noteForm.opinion_name)}
                onBlur={() => setTimeout(() => setShowNoteDropdown(false), 200)}
                onKeyDown={handleNoteKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showNoteDropdown && noteSearchResults.length > 0 && (
                <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {noteSearchResults.map((o, index) => {
                    const opinionName = o?.opinion_name || o?.name || 'Unknown';
                    return (
                      <div
                        key={o.id}
                        onMouseDown={() => selectNote(o)}
                        onMouseEnter={() => setNoteHighlightIndex(index)}
                        className={`px-2 py-0.5 cursor-pointer ${noteHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                      >
                        <div className="font-medium text-[11px]">{opinionName}</div>
                      </div>
                    );
                  })}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addNote();
                    }}
                    onMouseEnter={() => setNoteHighlightIndex(noteSearchResults.length)}
                    className={`px-2 py-0.5 cursor-pointer border-t border-gray-100 ${noteHighlightIndex === noteSearchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                  >
                    <div className="font-medium text-[11px] text-emerald-600">
                      Or create new: "{noteForm.opinion_name}"
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => addNote()}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Note"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* Notes List */}
        {notes.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {notes.map((item, index) => {
              const opinionItem = Array.isArray(opinionList) ? opinionList.find(o => o.id === item.opinion_details_data) : null;
              const opinionName = 
                item.opinion_name || 
                item.name || 
                opinionItem?.opinion_name || 
                opinionItem?.name || 
                (typeof item.opinion_details_data === 'object' ? item.opinion_details_data?.opinion_name : '') || 
                'Unknown Note';

              return (
                <div key={index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
                  <span className="font-bold text-blue-950 text-[11px]">{opinionName}</span>
                  {item.datetime && (
                    <span className="text-blue-800 text-[10px] font-bold">({item.datetime})</span>
                  )}

                  <div className="hidden">
                    <Controller
                      name={`Note.${index}.datetime`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`Note.${index}.opinion_details_data`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`Note.${index}.opinion_name`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeNote(index)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                    title="Remove note"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});

export default AdviceForm;