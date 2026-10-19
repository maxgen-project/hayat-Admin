import { useEffect, useState, useRef } from "react";
import { getIpdById,personalHo,updateIpd,createPersonalHo,deletePersonalHo,updatePersonalHo} from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";

export default function IpdPersonalHoUpdate({id}) {

  const [ipd, setIpd] = useState({ personal_H_O: [] });
  const [personalHoList, setPersonalHoList] = useState([]);
  const [loading, setLoading] = useState({});
  const [editMode, setEditMode] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // ADD FORM
  const [form, setForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    others: "",
    personalHo_name: "",
    personalHo_id: null,
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    others: "",
    personalHo_name: "",
    personalHo_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [historyHighlightIndex, setHistoryHighlightIndex] = useState(-1);
  const [durationSuggestions, setDurationSuggestions] = useState([]);
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [durationHighlightIndex, setDurationHighlightIndex] = useState(-1);

  // Refs for input fields
  const personalHoInputRef = useRef(null);
  const durationInputRef = useRef(null);
  const othersInputRef = useRef(null);
  const addButtonRef = useRef(null);

  const durationUnits = [
    { value: "hours", label: "Hours", singular: "hour" },
    { value: "days", label: "Days", singular: "day" },
    { value: "weeks", label: "Weeks", singular: "week" },
    { value: "months", label: "Months", singular: "month" },
    { value: "years", label: "Years", singular: "year" }
  ];

  const personalHoListRef = useRef(personalHoList);
  useEffect(() => {
    personalHoListRef.current = personalHoList;
  }, [personalHoList]);

  const getCachedPersonalHo = () => {
    try {
      const raw = localStorage.getItem("personal_ho") || localStorage.getItem("personal_ho_cache");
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
      const cached = getCachedPersonalHo();
      if (cached.length > 0) {
        setPersonalHoList(cached);
        personalHoListRef.current = cached;
      }

      // 2. Fetch master personal history & IPD in parallel
      const [masterList] = await Promise.all([
        fetchPersonalHo(),
        fetchIpd(cached)
      ]);

      // 3. Re-resolve personal histories once master list is available
      if (isMounted && Array.isArray(masterList) && masterList.length > 0) {
        setPersonalHoList(masterList);
        personalHoListRef.current = masterList;

        setIpd((prev) => {
          if (!prev?.personal_H_O?.length) return prev;
          let hasChanges = false;
          const updated = prev.personal_H_O.map((item) => {
            if (!item.personalHo_name || item.personalHo_name === "-") {
              const foundName = resolvePersonalHoName(item.personalHo_id, masterList);
              if (foundName && foundName !== "-") {
                hasChanges = true;
                return { ...item, personalHo_name: foundName };
              }
            }
            return item;
          });
          return hasChanges ? { ...prev, personal_H_O: updated } : prev;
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
      othersInputRef.current?.focus();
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

  // Helper to resolve name from master list
  const resolvePersonalHoName = (id, currentList = personalHoList) => {
    if (!id) return "-";
    const list = Array.isArray(currentList) ? currentList : [];
    const found = list.find(h => String(h.id) === String(id));
    return found ? found.name : "-";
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
        : (personalHoListRef.current?.length > 0
            ? personalHoListRef.current
            : getCachedPersonalHo());
      
      // Transform the data
      const transformedPersonalHo = (ipdData?.personal_H_O || []).map((item, index) => {
        const hId = item["personal_H/O_data"]?.id ?? item["personal_H/O_data"] ?? item.personalHo_data ?? item.id;
        // Resolve name if missing
        let hName = item["personal_H/O_data"]?.name || item.personalHo_name || item.name;
        if (!hName || hName === "-") {
          const foundName = resolvePersonalHoName(hId, activeMasterList);
          hName = foundName;
        }

        const { number, unit } = parseDuration(item.duration);

        return {
          index: index, 
          duration: item.duration,
          durationNumber: number || "",
          durationUnit: unit || "",
          others: item.others,
          personalHo_id: hId,
          personalHo_name: hName
        };
      });
      
      setIpd({
        ...ipdData,
        personal_H_O: transformedPersonalHo,
      });
      return transformedPersonalHo;
    } catch (error) {
      console.error("Error fetching IPD:", error);
    }
  };

  // 🔹 FETCH MASTER PERSONAL HO
  const fetchPersonalHo = async () => {
    try {
      const res = await personalHo();
      let data = [];

      if (Array.isArray(res)) {
        data = res;
      } else if (Array.isArray(res.results)) {
        data = res.results;
      } else if (Array.isArray(res.data)) {
        data = res.data;
      }

      setPersonalHoList(data);
      personalHoListRef.current = data;
      try {
        localStorage.setItem("personal_ho", JSON.stringify(data));
        localStorage.setItem("personal_ho_cache", JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (error) {
      console.error("Error fetching personal history:", error);
      return personalHoListRef.current || [];
    }
  };

  // 🔹 HANDLE SEARCH INPUT
  const handleSearchInput = (value) => {
    setForm({ ...form, personalHo_name: value });
    setHistoryHighlightIndex(-1);
    
    if (value.trim()) {
      const filtered = personalHoList.filter(ph =>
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
  const selectPersonalHo = (history) => {
    setForm({
      ...form,
      personalHo_name: history.name,
      personalHo_id: history.id,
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
        selectPersonalHo(searchResults[historyHighlightIndex]);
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
        othersInputRef.current?.focus();
      } else {
        othersInputRef.current?.focus();
      }
    }
  };

  const handleOthersKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  // 🔹 FIND OR CREATE PERSONAL HISTORY
  const findOrCreatePersonalHo = async (name) => {
    // Check if it exists locally
    const existing = personalHoList.find(
      ph => ph.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existing) {
      return { id: existing.id, isNew: false };
    }
    
    // Create new
    try {
      const newHistory = await createPersonalHo({ name });
      const createdHistory = newHistory.data || newHistory;
      
      // Add to local list
      setPersonalHoList(prev => [...prev, createdHistory]);
      
      return { id: createdHistory.id, isNew: true };
    } catch (error) {
      console.error("Error creating personal history:", error);
      throw error;
    }
  };

  const handleAdd = async () => {
    const durationStr = form.duration || (form.durationNumber ? `${form.durationNumber} ${form.durationUnit || 'days'}` : "");
    if (!durationStr || !form.personalHo_name.trim()) {
      alert("Please fill duration and personal history");
      personalHoInputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      // 1️⃣ get personal history id (existing or new)
      const result = await findOrCreatePersonalHo(form.personalHo_name);

      // 2️⃣ build new entry (ID ONLY ✅)
      const newEntry = {
        duration: durationStr,
        others: form.others,
         "personal_H/O_data": result.id,
      };

      // 3️⃣ rebuild full array in backend format
      const updatedPastHistory = [
        newEntry,
      ];

      // 4️⃣ PATCH whole array
      await updateIpd(id, {
        personal_H_O: updatedPastHistory,
      });

      // 5️⃣ reset UI
      setForm({
        duration: "",
        durationNumber: "",
        durationUnit: "",
        others: "",
        personalHo_name: "",
        personalHo_id: null,
      });
      setSearchResults([]);
      setShowDropdown(false);
      setDurationSuggestions([]);
      setShowDurationDropdown(false);

      await fetchIpd();
      
      setTimeout(() => {
        personalHoInputRef.current?.focus();
      }, 50);
    } catch (error) {
      console.error("Error adding personal history:", error);
      alert("Failed to add personal history");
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
        await deletePersonalHo(id, index);
        
        // Refresh the list
        await fetchIpd();

      } catch (error) {
        console.error("Error deleting personal history:", error);
        alert("Failed to delete personal history");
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
      others: item.others,
      personalHo_name: item.personalHo_name || "",
      personalHo_id: item.personalHo_id,
    });
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      duration: "",
      durationNumber: "",
      durationUnit: "",
      others: "",
      personalHo_name: "",
      personalHo_id: null,
    });
    setDurationSuggestions([]);
    setShowDurationDropdown(false);
  };

  // 🔹 UPDATE PAST HISTORY ENTRY
  const handleUpdate = async (originalIndex) => {
    if (!editForm.duration || !editForm.personalHo_name.trim()) {
      alert("Please fill duration and personal history");
      return;
    }

    try {
      setLoading({ update: true });
      
      // Step 1: Get the ID (find existing or create new)
      const result = await findOrCreatePersonalHo(editForm.personalHo_name);
      
      // Step 2: Prepare payload
      const payload = {
        duration: editForm.duration,
        others: editForm.others,
        "personal_H/O_data": result.id
      };
      
      // Step 3: Use the specific update endpoint
      await updatePersonalHo(id, originalIndex, payload);

      // Step 4: Reset and refresh
      cancelEdit();
      await fetchIpd();
      
    } catch (error) {
      console.error("Error updating personal history:", error);
      alert("Failed to update personal history");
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
      {/* Add Personal History Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Personal History</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Personal History Input with Dropdown */}
          <div className="relative flex-1">
            <input
              ref={personalHoInputRef}
              placeholder="Personal history name..."
              value={form.personalHo_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleHistoryKeyDown}
              onFocus={() => form.personalHo_name && handleSearchInput(form.personalHo_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-56 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id || index}
                    onMouseDown={() => selectPersonalHo(ph)}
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

          {/* Others Input */}
          <div className="w-32">
            <input
              ref={othersInputRef}
              placeholder="Others"
              value={form.others}
              onChange={(e) => setForm({...form, others: e.target.value})}
              onKeyDown={handleOthersKeyDown}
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
            title="Add Personal History"
          >
            {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
          </button>
        </div>
      </div>

      {/* Added Personal History List - OPD style pills */}
      <div className="mt-1 ml-[142px]">
        {ipd.personal_H_O?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ipd.personal_H_O.map((item, originalIndex) => (
              <div
                key={originalIndex}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.personalHo_name} {item.duration && `: ${item.duration}`} {item.others && `(${item.others})`}
                </span>
                <button
                  type="button"
                  disabled={loading[originalIndex]}
                  onClick={() => handleDelete(originalIndex)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 disabled:opacity-50"
                  title="Delete personal history"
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
        message="Accountant and Lab roles do not have permission to delete personal history records."
      />
    </div>
  );
}