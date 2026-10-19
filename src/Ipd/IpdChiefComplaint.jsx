import { useEffect, useState, useRef } from "react";
import { getIpdById,complaint,updateIpd,createComplaint,deleteIpdComplaint,updateIpdChiefComplaint,deleteMasterComplaint} from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";

export default function IpdComplaintUpdate({id}) {

  const [ipd, setIpd] = useState({ daily_chief_complaints: [] });
  const [complaintList, setComplaintList] = useState([]);
  const [loading, setLoading] = useState({});
  const [editMode, setEditMode] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // ADD FORM
  const [form, setForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    complaint_name: "",
    complaint_id: null,
    status:""
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    duration: "",
    durationNumber: "",
    durationUnit: "",
    complaint_name: "",
    complaint_id: null,
    status:""
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [complaintHighlightIndex, setComplaintHighlightIndex] = useState(-1);
  const [durationSuggestions, setDurationSuggestions] = useState([]);
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [durationHighlightIndex, setDurationHighlightIndex] = useState(-1);

  // Refs for input fields
  const complaintInputRef = useRef(null);
  const durationInputRef = useRef(null);
  const statusInputRef = useRef(null);
  const addButtonRef = useRef(null);

  const durationUnits = [
    { value: "hours", label: "Hours", singular: "hour" },
    { value: "days", label: "Days", singular: "day" },
    { value: "weeks", label: "Weeks", singular: "week" },
    { value: "months", label: "Months", singular: "month" },
    { value: "years", label: "Years", singular: "year" }
  ];

  const complaintListRef = useRef(complaintList);
  useEffect(() => {
    complaintListRef.current = complaintList;
  }, [complaintList]);

  const getCachedComplaints = () => {
    try {
      const raw = localStorage.getItem("chief_complaints") || localStorage.getItem("chief_complaints_cache");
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
      const cached = getCachedComplaints();
      if (cached.length > 0) {
        setComplaintList(cached);
        complaintListRef.current = cached;
      }

      // 2. Fetch master complaints & IPD in parallel
      const [masterList] = await Promise.all([
        fetchComplaint(),
        fetchIpd(cached)
      ]);

      // 3. Re-resolve complaints once master list is available
      if (isMounted && Array.isArray(masterList) && masterList.length > 0) {
        setComplaintList(masterList);
        complaintListRef.current = masterList;

        setIpd((prev) => {
          if (!prev?.daily_chief_complaints?.length) return prev;
          let hasChanges = false;
          const updated = prev.daily_chief_complaints.map((item) => {
            if (!item.complaint_name || item.complaint_name === "-") {
              const found = masterList.find((c) => String(c.id) === String(item.complaint_id));
              if (found) {
                hasChanges = true;
                return { ...item, complaint_name: found.name };
              }
            }
            return item;
          });
          return hasChanges ? { ...prev, daily_chief_complaints: updated } : prev;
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
      statusInputRef.current?.focus();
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
        : (complaintListRef.current?.length > 0
            ? complaintListRef.current
            : getCachedComplaints());
      
      // Transform the data
      const transformedComplaints = (ipdData?.daily_chief_complaints || []).map((item, index) => {
        const cId = item.complaints_data?.id ?? item.complaints_data ?? item.complaint_data ?? item.id;
        
        // Resolve name if missing
        let cName = item.complaints_data?.name || item.complaint_name || item.name;
        if (!cName || cName === "-") {
          const list = Array.isArray(activeMasterList) ? activeMasterList : [];
          const found = list.find(c => String(c.id) === String(cId));
          cName = found ? found.name : "-";
        }

        const { number, unit } = parseDuration(item.duration);

        return {
          index: index, 
          duration: item.duration,
          durationNumber: number || "",
          durationUnit: unit || "",
          complaint_id: cId,
          complaint_name: cName,
          status: item.status
        };
      });
      
      setIpd({
        ...ipdData,
        daily_chief_complaints: transformedComplaints,
      });
      return transformedComplaints;
    } catch (error) {
      console.error("Error fetching IPD:", error);
    }
  };

  // 🔹 FETCH MASTER COMPLAINTS
  const fetchComplaint = async () => {
    try {
      const res = await complaint();
      let data = [];

      if (Array.isArray(res)) {
        data = res;
      } else if (Array.isArray(res.results)) {
        data = res.results;
      } else if (Array.isArray(res.data)) {
        data = res.data;
      }

      setComplaintList(data);
      complaintListRef.current = data;
      try {
        localStorage.setItem("chief_complaints", JSON.stringify(data));
        localStorage.setItem("chief_complaints_cache", JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (error) {
      console.error("Error fetching complaint:", error);
      return complaintListRef.current || [];
    }
  };

  // 🔹 HANDLE SEARCH INPUT
  const handleSearchInput = (value) => {
    setForm({ ...form, complaint_name: value });
    setComplaintHighlightIndex(-1);
    
    if (value.trim()) {
      const filtered = complaintList.filter(ph =>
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
  const selectComplaint = (history) => {
    setForm({
      ...form,
      complaint_name: history.name,
      complaint_id: history.id,
    });
    setShowDropdown(false);
    setTimeout(() => {
      durationInputRef.current?.focus();
    }, 100);
  };

  const handleDeleteMasterSuggestion = async (e, complaintItem) => {
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm(`Are you sure you want to delete "${complaintItem.name}" from suggestions?`)) {
      return;
    }

    try {
      if (complaintItem.id) {
        await deleteMasterComplaint(complaintItem.id);
      }

      setSearchResults(prev => prev.filter(c => c.id !== complaintItem.id && c.name !== complaintItem.name));
      const updatedList = complaintList.filter(c => c.id !== complaintItem.id && c.name !== complaintItem.name);
      setComplaintList(updatedList);
      localStorage.setItem("chief_complaints", JSON.stringify(updatedList));
    } catch (error) {
      console.error("Error deleting complaint suggestion:", error);
      alert("Failed to delete complaint suggestion.");
    }
  };

  // 🔹 KEYBOARD NAVIGATION HANDLERS
  const handleComplaintKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setComplaintHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setComplaintHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDropdown && complaintHighlightIndex >= 0 && complaintHighlightIndex < searchResults.length) {
        selectComplaint(searchResults[complaintHighlightIndex]);
      } else if (showDropdown && complaintHighlightIndex === searchResults.length) {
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
        statusInputRef.current?.focus();
      } else {
        statusInputRef.current?.focus();
      }
    }
  };

  const handleStatusKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  // 🔹 FIND OR CREATE COMPLAINT
  const findOrCreateComplaint = async (name) => {
    // Check if it exists locally
    const existing = complaintList.find(
      ph => ph.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existing) {
      return { id: existing.id, isNew: false };
    }
    
    // Create new
    try {
      const newComplaint = await createComplaint({ name });
      const createdComplaint = newComplaint.data || newComplaint;
      
      // Add to local list
      setComplaintList(prev => [...prev, createdComplaint]);
      
      return { id: createdComplaint.id, isNew: true };
    } catch (error) {
      console.error("Error creating complaint:", error);
      throw error;
    }
  };

  const handleAdd = async () => {
    if (!form.complaint_name.trim()) {
      alert("Please fill complaint name");
      complaintInputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      // 1️⃣ get complaint id (existing or new)
      const result = await findOrCreateComplaint(form.complaint_name);

      // 2️⃣ build new entry (ID ONLY ✅)
      const newEntry = {
        duration: form.duration || (form.durationNumber ? `${form.durationNumber} ${form.durationUnit || 'days'}` : ""),
        complaint_data: result.id,
        status: form.status
      };

      // 3️⃣ rebuild full array in backend format
      const updatedComplaints = [
        newEntry,
      ];

      // 4️⃣ PATCH whole array
      await updateIpd(id, {
        daily_chief_complaints: updatedComplaints,
      });

      // 5️⃣ reset UI
      setForm({
        duration: "",
        durationNumber: "",
        durationUnit: "",
        complaint_name: "",
        complaint_id: null,
        status:""
      });
      setSearchResults([]);
      setShowDropdown(false);
      setDurationSuggestions([]);
      setShowDurationDropdown(false);

      await fetchIpd();
      
      setTimeout(() => {
        complaintInputRef.current?.focus();
      }, 50);
    } catch (error) {
      console.error("Error adding complaint:", error);
      alert("Failed to add complaint");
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
    if (window.confirm("Are you sure you want to delete this complaint?")) {
      try {
        setLoading({ [index]: true });
        
        // Use the specific delete endpoint
        await deleteIpdComplaint(id, index);
        
        // Refresh the list
        await fetchIpd();

      } catch (error) {
        console.error("Error deleting complaint:", error);
        alert("Failed to delete complaint");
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
      complaint_name: item.complaint_name || "",
      complaint_id: item.complaint_id,
      status:item.status
    });
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      duration: "",
      durationNumber: "",
      durationUnit: "",
      complaint_name: "",
      complaint_id: null,
      status:""
    });
    setDurationSuggestions([]);
    setShowDurationDropdown(false);
  };

  // 🔹 UPDATE PAST HISTORY ENTRY
  const handleUpdate = async (originalIndex) => {
    if (!editForm.complaint_name.trim()) {
      alert("Please fill duration and complaint");
      return;
    }

    try {
      setLoading({ update: true });
      
      // Step 1: Get the ID (find existing or create new)
      const result = await findOrCreateComplaint(editForm.complaint_name);
      
      // Step 2: Prepare payload
      const payload = {
        duration: editForm.duration,
        complaint_data: result.id,
        status:editForm.status
      };
      
      // Step 3: Use the specific update endpoint
      await updateIpdChiefComplaint(id, originalIndex, payload);

      // Step 4: Reset and refresh
      cancelEdit();
      await fetchIpd();
      
    } catch (error) {
      console.error("Error updating complaint:", error);
      alert("Failed to update complaint");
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
      {/* Add Complaint Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Chief Complaints</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Complaint Input with Dropdown */}
          <div className="relative flex-1">
            <input
              ref={complaintInputRef}
              placeholder="Complaint name..."
              value={form.complaint_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleComplaintKeyDown}
              onFocus={() => form.complaint_name && handleSearchInput(form.complaint_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-56 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id || index}
                    onMouseDown={() => selectComplaint(ph)}
                    onMouseEnter={() => setComplaintHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group text-xs ${complaintHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{ph.name}</div>
                    <button
                      type="button"
                      title="Delete suggestion"
                      onMouseDown={(e) => handleDeleteMasterSuggestion(e, ph)}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className="p-0.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-100/80 transition-colors ml-2 shrink-0"
                    >
                      <Trash2 size={12} />
                    </button>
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

          {/* Status Input */}
          <div className="w-32">
            <input
              ref={statusInputRef}
              placeholder="Status (e.g. Better)"
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value})}
              onKeyDown={handleStatusKeyDown}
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
            title="Add Complaint"
          >
            {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
          </button>
        </div>
      </div>

      {/* Added Complaints List - OPD style pills */}
      <div className="mt-1 ml-[142px]">
        {ipd.daily_chief_complaints.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ipd.daily_chief_complaints.map((item, originalIndex) => (
              <div
                key={originalIndex}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.complaint_name} {item.duration && `: ${item.duration}`} {item.status && `(${item.status})`}
                </span>
                <button
                  type="button"
                  disabled={loading[originalIndex]}
                  onClick={() => handleDelete(originalIndex)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 disabled:opacity-50"
                  title="Delete complaint"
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
        message="Accountant and Lab roles do not have permission to delete chief complaints."
      />
    </div>
  );
}