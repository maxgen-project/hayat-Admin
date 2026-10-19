import { useEffect, useState, useRef } from "react";
import {
  getIpdById,
  diagnosis,
  updateIpd,
  createDiagnosis,
  deleteIpdDiagnosis,
  updateIpdDiagnosis,
} from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";

export default function IpdProvisionalDiagnosisUpdate({ id }) {
  const [ipd, setIpd] = useState({ provisional_diagnosis: [] });
  const [diagnosisList, setDiagnosisList] = useState([]);
  const [loading, setLoading] = useState({});
  const [editMode, setEditMode] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // ADD FORM
  const [form, setForm] = useState({
    diagnosis_name: "",
    diagnosis_id: null,
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    diagnosis_name: "",
    diagnosis_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [diagnosisHighlightIndex, setDiagnosisHighlightIndex] = useState(-1);

  // Refs for input fields
  const diagnosisInputRef = useRef(null);
  const addButtonRef = useRef(null);

  const diagnosisListRef = useRef(diagnosisList);
  useEffect(() => {
    diagnosisListRef.current = diagnosisList;
  }, [diagnosisList]);

  const getCachedDiagnosis = () => {
    try {
      const raw = localStorage.getItem("diagnosis") || localStorage.getItem("diagnosis_cache");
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
      const cached = getCachedDiagnosis();
      if (cached.length > 0) {
        setDiagnosisList(cached);
        diagnosisListRef.current = cached;
      }

      // 2. Fetch master diagnosis & IPD in parallel
      const [masterList] = await Promise.all([
        fetchDiagnosis(),
        fetchIpd(cached)
      ]);

      // 3. Re-resolve diagnosis once master list is available
      if (isMounted && Array.isArray(masterList) && masterList.length > 0) {
        setDiagnosisList(masterList);
        diagnosisListRef.current = masterList;

        setIpd((prev) => {
          if (!prev?.provisional_diagnosis?.length) return prev;
          let hasChanges = false;
          const updated = prev.provisional_diagnosis.map((item) => {
            if (!item.diagnosis_name || item.diagnosis_name === "-") {
              const foundName = resolveDiagnosisName(item.diagnosis_id, masterList);
              if (foundName && foundName !== "-") {
                hasChanges = true;
                return { ...item, diagnosis_name: foundName };
              }
            }
            return item;
          });
          return hasChanges ? { ...prev, provisional_diagnosis: updated } : prev;
        });
      }
    };

    loadAll();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Helper to resolve name from master list
  const resolveDiagnosisName = (id, currentList = diagnosisList) => {
    if (!id) return "-";
    const list = Array.isArray(currentList) ? currentList : [];
    const found = list.find(d => String(d.id) === String(id));
    return found ? (found.diagnosis_name || found.name) : "-";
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
        : (diagnosisListRef.current?.length > 0
            ? diagnosisListRef.current
            : getCachedDiagnosis());

      // Transform the data
      const transformedDiagnosis = (ipdData?.provisional_diagnosis || []).map(
        (item, index) => {
          const dId = item.diagnosis_data?.id ?? item.diagnosis_data ?? item.id;
          // Resolve name if missing
          let dName = item.diagnosis_data?.diagnosis_name || item.diagnosis_data?.name || item.diagnosis_name;
          if (!dName || dName === "-") {
            dName = resolveDiagnosisName(dId, activeMasterList);
          }

          return {
            index: index,
            diagnosis_id: dId,
            diagnosis_name: dName,
          };
        }
      );

      setIpd({
        ...ipdData,
        provisional_diagnosis: transformedDiagnosis,
      });
      return transformedDiagnosis;
    } catch (error) {
      console.error("Error fetching IPD:", error);
    }
  };

  // 🔹 FETCH MASTER DIAGNOSIS
  const fetchDiagnosis = async () => {
    try {
      const res = await diagnosis();
      let data = [];

      if (Array.isArray(res)) {
        data = res;
      } else if (Array.isArray(res.results)) {
        data = res.results;
      } else if (Array.isArray(res.data)) {
        data = res.data;
      }

      setDiagnosisList(data);
      diagnosisListRef.current = data;
      try {
        localStorage.setItem("diagnosis", JSON.stringify(data));
        localStorage.setItem("diagnosis_cache", JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (error) {
      console.error("Error fetching diagnosis:", error);
      return diagnosisListRef.current || [];
    }
  };

  // 🔹 HANDLE SEARCH INPUT
  const handleSearchInput = (value) => {
    setForm({ ...form, diagnosis_name: value });
    setDiagnosisHighlightIndex(-1);

    if (value.trim()) {
      const filtered = diagnosisList.filter((ph) =>
        ph.diagnosis_name.toLowerCase().includes(value.toLowerCase())
      );
      setSearchResults(filtered);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  // 🔹 SELECT FROM DROPDOWN
  const selectDiagnosis = (history) => {
    setForm({
      ...form,
      diagnosis_name: history.diagnosis_name,
      diagnosis_id: history.id,
    });
    setShowDropdown(false);
    setTimeout(() => {
      addButtonRef.current?.focus();
    }, 100);
  };

  // 🔹 KEYBOARD NAVIGATION HANDLERS
  const handleDiagnosisKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!showDropdown && searchResults.length > 0) setShowDropdown(true);
      setDiagnosisHighlightIndex(prev => prev < searchResults.length - 1 ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDiagnosisHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setDiagnosisHighlightIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDropdown && diagnosisHighlightIndex >= 0 && diagnosisHighlightIndex < searchResults.length) {
        const sel = searchResults[diagnosisHighlightIndex];
        handleAdd(sel.diagnosis_name, sel.id);
      } else if (showDropdown && searchResults.length > 0) {
        const sel = searchResults[0];
        handleAdd(sel.diagnosis_name, sel.id);
      } else {
        handleAdd();
      }
    }
  };

  // 🔹 FIND OR CREATE DIAGNOSIS
  const findOrCreateDiagnosis = async (name) => {
    // Check if it exists locally
    const existing = diagnosisList.find(
      (ph) => ph.diagnosis_name.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      return { id: existing.id, isNew: false };
    }

    // Create new
    try {
      const newDiagnosis = await createDiagnosis({ diagnosis_name: name });
      const createdDiagnosis = newDiagnosis.data || newDiagnosis;

      // Add to local list
      setDiagnosisList((prev) => [...prev, createdDiagnosis]);

      return { id: createdDiagnosis.id, isNew: true };
    } catch (error) {
      console.error("Error creating Diagnosis:", error);
      throw error;
    }
  };

  const handleAdd = async (overrideName = null, overrideId = null) => {
    const name = (overrideName || form.diagnosis_name || "").trim();
    if (!name) {
      alert("Please enter diagnosis name");
      diagnosisInputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      // 1️⃣ Get diagnosis id (existing or new)
      let diagId = overrideId;
      if (!diagId) {
        const result = await findOrCreateDiagnosis(name);
        diagId = result.id;
      }

      // 2️⃣ Build new entry
      const newEntry = {
        diagnosis_data: diagId,
      };

      // 3️⃣ Rebuild full array in backend format
      const updatedDiagnosis = [newEntry];

      // 4️⃣ PATCH whole array
      await updateIpd(id, {
        provisional_diagnosis: updatedDiagnosis,
      });

      // 5️⃣ Reset UI
      setForm({
        diagnosis_name: "",
        diagnosis_id: null,
      });
      setSearchResults([]);
      setShowDropdown(false);
      setDiagnosisHighlightIndex(-1);

      await fetchIpd();
      
      setTimeout(() => {
        diagnosisInputRef.current?.focus();
      }, 50);
    } catch (error) {
      console.error("Error adding diagnosis:", error);
      alert("Failed to add diagnosis");
    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE DIAGNOSIS ENTRY
  const handleDelete = async (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm("Are you sure you want to delete this diagnosis?")) {
      try {
        setLoading({ [index]: true });

        // Use the specific delete endpoint
        await deleteIpdDiagnosis(id, index);

        // Refresh the list
        await fetchIpd();
      } catch (error) {
        console.error("Error deleting diagnosis:", error);
        alert("Failed to delete diagnosis");
      } finally {
        setLoading({ [index]: false });
      }
    }
  };

  // 🔹 START EDIT
  const startEdit = (item, originalIndex) => {
    setEditForm({
      diagnosis_name: item.diagnosis_name || "",
      diagnosis_id: item.diagnosis_id,
    });
    setEditMode(originalIndex);
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      diagnosis_name: "",
      diagnosis_id: null,
    });
  };

  // 🔹 UPDATE DIAGNOSIS ENTRY
  const handleUpdate = async (originalIndex) => {
    if (!editForm.diagnosis_name.trim()) {
      alert("Please enter diagnosis name");
      return;
    }

    try {
      setLoading({ update: true });

      // Step 1: Get the ID (find existing or create new)
      const result = await findOrCreateDiagnosis(editForm.diagnosis_name);

      // Step 2: Prepare payload
      const payload = {
        diagnosis_data: result.id,
      };

      // Step 3: Use the specific update endpoint
      await updateIpdDiagnosis(id, originalIndex, payload);

      // Step 4: Reset and refresh
      cancelEdit();
      await fetchIpd();
    } catch (error) {
      console.error("Error updating Diagnosis:", error);
      alert("Failed to update diagnosis");
    } finally {
      setLoading({ update: false });
    }
  };

  // 🔹 HANDLE EDIT INPUT CHANGE
  const handleEditInputChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="pb-0.5">
      {/* Add Diagnosis Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Provisional Diagnosis</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Diagnosis Input */}
          <div className="relative flex-1">
            <input
              ref={diagnosisInputRef}
              placeholder="Diagnosis name..."
              value={form.diagnosis_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleDiagnosisKeyDown}
              onFocus={() => form.diagnosis_name && handleSearchInput(form.diagnosis_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />

            {/* Dropdown Suggestions */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-56 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id || index}
                    onMouseDown={() => {
                      handleAdd(ph.diagnosis_name, ph.id);
                    }}
                    onMouseEnter={() => setDiagnosisHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group text-xs ${diagnosisHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{ph.diagnosis_name}</div>
                  </div>
                ))}
              </div>
            )}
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
            title="Add Diagnosis"
          >
            {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
          </button>
        </div>
      </div>

      {/* LIST OF DIAGNOSES - OPD style pills */}
      <div className="mt-1 ml-[142px]">
        {ipd.provisional_diagnosis.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ipd.provisional_diagnosis.map((item, originalIndex) => (
              <div
                key={originalIndex}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.diagnosis_name}
                </span>
                <button
                  type="button"
                  disabled={loading[originalIndex]}
                  onClick={() => handleDelete(originalIndex)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 disabled:opacity-50"
                  title="Delete diagnosis"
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
        message="Accountant and Lab roles do not have permission to delete provisional diagnosis records."
      />
    </div>
  );
}