import { useEffect, useState, useRef } from "react";
import { getIpdById,pastHistory,updateIpd,createPastHistory,deleteIpdPastHistory,updateIpdPastHistory} from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";

export default function IpdPastHistoryUpdate({id}) {

  const [ipd, setIpd] = useState({ past_historys: [] });
  const [pastHistoryList, setPastHistoryList] = useState([]);
  const [loading, setLoading] = useState({});
  const [editMode, setEditMode] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // ADD FORM
  const [form, setForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    optional: "",
    past_history_name: "",
    past_history_id: null,
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    optional: "",
    past_history_name: "",
    past_history_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [historyHighlightIndex, setHistoryHighlightIndex] = useState(-1);
  const [durationSuggestions, setDurationSuggestions] = useState([]);
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [durationHighlightIndex, setDurationHighlightIndex] = useState(-1);

  // Refs for input fields
  const pastHistoryInputRef = useRef(null);
  const durationInputRef = useRef(null);
  const optionalInputRef = useRef(null);
  const addButtonRef = useRef(null);

  const durationUnits = [
    { value: "hours", label: "Hours", singular: "hour" },
    { value: "days", label: "Days", singular: "day" },
    { value: "weeks", label: "Weeks", singular: "week" },
    { value: "months", label: "Months", singular: "month" },
    { value: "years", label: "Years", singular: "year" }
  ];

  const pastHistoryListRef = useRef(pastHistoryList);
  useEffect(() => {
    pastHistoryListRef.current = pastHistoryList;
  }, [pastHistoryList]);

  const getCachedPastHistory = () => {
    try {
      const raw = localStorage.getItem("past_history") || localStorage.getItem("past_history_cache");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [];
  };

  useEffect(() => {
    let isMounted = true;

    const loadAll = async () => {
      // 1. Immediately hydrate master list from local cache
      const cached = getCachedPastHistory();
      if (cached.length > 0) {
        setPastHistoryList(cached);
        pastHistoryListRef.current = cached;
      }

      // 2. Fetch master past history & IPD in parallel
      const [masterList] = await Promise.all([
        fetchPastHistory(),
        fetchIpd(cached)
      ]);

      // 3. Re-resolve past histories once master list is available
      if (isMounted && Array.isArray(masterList) && masterList.length > 0) {
        setPastHistoryList(masterList);
        pastHistoryListRef.current = masterList;

        setIpd((prev) => {
          if (!prev?.past_historys?.length) return prev;
          let hasChanges = false;
          const updated = prev.past_historys.map((item) => {
            if (!item.past_history_name || item.past_history_name === "-") {
              const found = masterList.find((p) => String(p.id) === String(item.past_history_id));
              if (found) {
                hasChanges = true;
                return { ...item, past_history_name: found.name };
              }
            }
            return item;
          });
          return hasChanges ? { ...prev, past_historys: updated } : prev;
        });
      }
    };

    loadAll();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Parse duration string into number and unit
  const parseDuration = (duration) => {
    if (!duration) return { number: "", unit: "" };
    
    const match = duration.match(/^(\d+(?:\.\d+)?)\s*(hour|day|week|month|year|hours|days|weeks|months|years)s?$/i);
    if (match) {
      const number = match[1];
      const rawUnit = match[2].toLowerCase();
      
      // Normalize unit to singular form
      let unit = rawUnit;
      if (rawUnit.endsWith('s')) {
        unit = rawUnit.slice(0, -1);
      }
      
      return { number, unit };
    }
    return { number: "", unit: "" };
  };

  // Format duration for display
  const formatDuration = (number, unit) => {
    if (!number || !unit) return "";
    
    const isPlural = number === "1" ? false : true;
    const unitLabel = isPlural ? `${unit}s` : unit;
    return `${number} ${unitLabel}`;
  };

  // Generate duration suggestions
  const generateDurationSuggestions = (value) => {
    if (!value.trim() || isNaN(value)) {
      setDurationSuggestions([]);
      return;
    }
    
    const num = parseFloat(value);
    if (num <= 0) {
      setDurationSuggestions([]);
      return;
    }
    
    const suggestions = durationUnits.map(unit => {
      const isPlural = num === 1 ? false : true;
      const unitLabel = isPlural ? unit.value : unit.singular;
      return {
        value: `${num} ${unitLabel}`,
        display: `${num} ${unitLabel}`,
        number: num.toString(),
        unit: unit.value
      };
    });
    
    setDurationSuggestions(suggestions);
  };

  // Handle duration input for add form
  const handleDurationInput = (value) => {
    setForm(prev => ({ ...prev, durationNumber: value }));
    setDurationHighlightIndex(-1);
    
    if (value.trim()) {
      generateDurationSuggestions(value);
      setShowDurationDropdown(true);
    } else {
      setDurationSuggestions([]);
      setShowDurationDropdown(false);
    }
  };

  // Handle duration input for edit form
  const handleEditDurationInput = (value) => {
    setEditForm(prev => ({ ...prev, durationNumber: value }));
    
    if (value.trim()) {
      generateDurationSuggestions(value);
      setShowDurationDropdown(true);
    } else {
      setDurationSuggestions([]);
      setShowDurationDropdown(false);
    }
  };

  // Select duration from dropdown for add form
  const selectDuration = (suggestion) => {
    setForm({
      ...form,
      duration: suggestion.value,
      durationNumber: suggestion.number,
      durationUnit: suggestion.unit
    });
    setShowDurationDropdown(false);
    setTimeout(() => {
      optionalInputRef.current?.focus();
    }, 100);
  };

  // Select duration from dropdown for edit form
  const selectEditDuration = (suggestion) => {
    setEditForm({
      ...editForm,
      duration: suggestion.value,
      durationNumber: suggestion.number,
      durationUnit: suggestion.unit
    });
    setShowDurationDropdown(false);
  };

  // 🔹 FETCH IPD
  const fetchIpd = async (currentMasterList) => {
    try {
      const res = await getIpdById(id);
      
      // Handle potential data structures: { data: { ... } }, { data: [ ... ] }, or { ... }
      let ipdData = res;
      if (res && res.data) {
        ipdData = Array.isArray(res.data) ? res.data[0] : res.data;
      }

      const activeMasterList = (Array.isArray(currentMasterList) && currentMasterList.length > 0)
        ? currentMasterList
        : (pastHistoryListRef.current?.length > 0
            ? pastHistoryListRef.current
            : getCachedPastHistory());
      
      // Transform the data
      const transformedPastHistory = (ipdData?.past_historys || []).map((item, index) => {
        const hId = item.past_history_data?.id ?? item.past_history_data ?? item.id;
        // Resolve name if missing
        let hName = item.past_history_data?.name || item.past_history_name || item.name;
        if (!hName || hName === "-") {
          const list = Array.isArray(activeMasterList) ? activeMasterList : [];
          const found = list.find(h => String(h.id) === String(hId));
          hName = found ? found.name : "-";
        }

        const { number, unit } = parseDuration(item.duration);

        return {
          index: index, 
          duration: item.duration,
          durationNumber: number || "",
          durationUnit: unit || "",
          optional: item.optional,
          past_history_id: hId,
          past_history_name: hName
        };
      });
      
      setIpd({
        ...ipdData,
        past_historys: transformedPastHistory,
      });
      return transformedPastHistory;
    } catch (error) {
      console.error("Error fetching IPD:", error);
    }
  };

  // 🔹 FETCH MASTER PAST HISTORY
  const fetchPastHistory = async () => {
    try {
      const res = await pastHistory();
      let data = [];

      if (Array.isArray(res)) {
        data = res;
      } else if (Array.isArray(res.results)) {
        data = res.results;
      } else if (Array.isArray(res.data)) {
        data = res.data;
      }

      setPastHistoryList(data);
      pastHistoryListRef.current = data;
      try {
        localStorage.setItem("past_history", JSON.stringify(data));
        localStorage.setItem("past_history_cache", JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (error) {
      console.error("Error fetching past history:", error);
      return pastHistoryListRef.current || [];
    }
  };

  // 🔹 HANDLE SEARCH INPUT
  const handleSearchInput = (value) => {
    setForm({ ...form, past_history_name: value });
    setHistoryHighlightIndex(-1);
    
    if (value.trim()) {
      const filtered = pastHistoryList.filter(ph =>
        ph.name.toLowerCase().includes(value.toLowerCase())
      );
      setSearchResults(filtered);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  // 🔹 SELECT FROM DROPDOWN
  const selectPastHistory = (history) => {
    setForm({
      ...form,
      past_history_name: history.name,
      past_history_id: history.id,
    });
    setShowDropdown(false);
    setTimeout(() => {
      durationInputRef.current?.focus();
    }, 100);
  };

  // 🔹 KEYBOARD NAVIGATION HANDLERS
  const handleHistoryKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHistoryHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHistoryHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDropdown && historyHighlightIndex >= 0 && historyHighlightIndex < searchResults.length) {
        selectPastHistory(searchResults[historyHighlightIndex]);
      } else if (showDropdown && historyHighlightIndex === searchResults.length) {
        setShowDropdown(false);
        durationInputRef.current?.focus();
      } else {
        durationInputRef.current?.focus();
      }
    }
  };

  const handleDurationKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDurationHighlightIndex(prev => prev < durationSuggestions.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDurationHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDurationDropdown && durationHighlightIndex >= 0 && durationHighlightIndex < durationSuggestions.length) {
        selectDuration(durationSuggestions[durationHighlightIndex]);
      } else if (showDurationDropdown && durationHighlightIndex === durationSuggestions.length) {
        setShowDurationDropdown(false);
        optionalInputRef.current?.focus();
      } else {
        optionalInputRef.current?.focus();
      }
    }
  };

  const handleOptionalKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  // 🔹 FIND OR CREATE PAST HISTORY
  const findOrCreatePastHistory = async (name) => {
    // Check if it exists locally
    const existing = pastHistoryList.find(
      ph => ph.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existing) {
      return { id: existing.id, isNew: false };
    }
    
    // Create new
    try {
      const newHistory = await createPastHistory({ name });
      const createdHistory = newHistory.data || newHistory;
      
      // Add to local list
      setPastHistoryList(prev => [...prev, createdHistory]);
      
      return { id: createdHistory.id, isNew: true };
    } catch (error) {
      console.error("Error creating past history:", error);
      throw error;
    }
  };

  const handleAdd = async () => {
    const durationStr = form.duration || (form.durationNumber ? `${form.durationNumber} ${form.durationUnit || 'days'}` : "");
    if (!durationStr || !form.past_history_name.trim()) {
      alert("Please fill duration and past history");
      pastHistoryInputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      // 1️⃣ get past history id (existing or new)
      const result = await findOrCreatePastHistory(form.past_history_name);

      // 2️⃣ build new entry (ID ONLY ✅)
      const newEntry = {
        duration: durationStr,
        optional: form.optional,
        past_history_data: result.id,
      };

      // 3️⃣ rebuild full array in backend format
      const updatedPastHistory = [
        newEntry,
      ];

      // 4️⃣ PATCH whole array
      await updateIpd(id, {
        past_historys: updatedPastHistory,
      });

      // 5️⃣ reset UI
      setForm({
        duration: "",
        durationNumber: "",
        durationUnit: "",
        optional: "",
        past_history_name: "",
        past_history_id: null,
      });
      setSearchResults([]);
      setShowDropdown(false);
      setDurationSuggestions([]);
      setShowDurationDropdown(false);

      await fetchIpd();
      
      setTimeout(() => {
        pastHistoryInputRef.current?.focus();
      }, 50);
    } catch (error) {
      console.error("Error adding past history:", error);
      alert("Failed to add past history");
    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE PAST HISTORY ENTRY
  const handleDelete = async (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm("Are you sure you want to delete this past history?")) {
      try {
        setLoading({ [index]: true });
        
        // Use the specific delete endpoint
        await deleteIpdPastHistory(id, index);
        
        // Refresh the list
        await fetchIpd();

      } catch (error) {
        console.error("Error deleting past history:", error);
        alert("Failed to delete past history");
      } finally {
        setLoading({ [index]: false });
      }
    }
  };

  // 🔹 START EDIT
  const startEdit = (item, originalIndex) => {
    const { number, unit } = parseDuration(item.duration);
    setEditMode(originalIndex);
    setEditForm({
      duration: item.duration,
      durationNumber: number,
      durationUnit: unit,
      optional: item.optional,
      past_history_name: item.past_history_name || "",
      past_history_id: item.past_history_id,
    });
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      duration: "",
      durationNumber: "",
      durationUnit: "",
      optional: "",
      past_history_name: "",
      past_history_id: null,
    });
    setDurationSuggestions([]);
    setShowDurationDropdown(false);
  };

  // 🔹 UPDATE PAST HISTORY ENTRY
  const handleUpdate = async (originalIndex) => {
    if (!editForm.duration || !editForm.past_history_name.trim()) {
      alert("Please fill duration and past history");
      return;
    }

    try {
      setLoading({ update: true });
      
      // Step 1: Get the ID (find existing or create new)
      const result = await findOrCreatePastHistory(editForm.past_history_name);
      
      // Step 2: Prepare payload
      const payload = {
        duration: editForm.duration,
        optional: editForm.optional,
        past_history_data: result.id
      };
      
      // Step 3: Use the specific update endpoint
      await updateIpdPastHistory(id, originalIndex, payload);

      // Step 4: Reset and refresh
      cancelEdit();
      await fetchIpd();
      
    } catch (error) {
      console.error("Error updating past history:", error);
      alert("Failed to update past history");
    } finally {
      setLoading({ update: false });
    }
  };

  // 🔹 HANDLE EDIT INPUT CHANGE
  const handleEditInputChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="pb-0.5">
      {/* Add Past History Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Past History</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Past History Input with Dropdown */}
          <div className="relative flex-1">
            <input
              ref={pastHistoryInputRef}
              placeholder="Past history name..."
              value={form.past_history_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleHistoryKeyDown}
              onFocus={() => form.past_history_name && handleSearchInput(form.past_history_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-56 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id || index}
                    onMouseDown={() => selectPastHistory(ph)}
                    onMouseEnter={() => setHistoryHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group text-xs ${historyHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{ph.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Duration Input with Suggestions */}
          <div className="relative w-36">
            <input
              ref={durationInputRef}
              placeholder="Duration (e.g. 2)"
              value={form.durationNumber}
              onChange={(e) => handleDurationInput(e.target.value)}
              onKeyDown={handleDurationKeyDown}
              onFocus={() => form.durationNumber && handleDurationInput(form.durationNumber)}
              onBlur={() => setTimeout(() => setShowDurationDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />
            {showDurationDropdown && durationSuggestions.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-48 overflow-auto">
                {durationSuggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    onMouseDown={() => selectDuration(suggestion)}
                    onMouseEnter={() => setDurationHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer border-b border-gray-50 last:border-b-0 text-[11px] ${durationHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium">{suggestion.display}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Details Input */}
          <div className="w-32">
            <input
              ref={optionalInputRef}
              placeholder="Optional details"
              value={form.optional}
              onChange={(e) => setForm({...form, optional: e.target.value})}
              onKeyDown={handleOptionalKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />
          </div>

          {/* Add Button */}
          <button
            ref={addButtonRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleAdd()}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-50"
            title="Add Past History"
          >
            {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
          </button>
        </div>
      </div>

      {/* Added Past History List - OPD style pills */}
      <div className="mt-1 ml-[142px]">
        {ipd.past_historys.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ipd.past_historys.map((item, originalIndex) => (
              <div
                key={originalIndex}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.past_history_name} {item.duration && `: ${item.duration}`} {item.optional && `(${item.optional})`}
                </span>
                <button
                  type="button"
                  disabled={loading[originalIndex]}
                  onClick={() => handleDelete(originalIndex)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 disabled:opacity-50"
                  title="Delete past history"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete past history records."
      />
    </div>
  );
}