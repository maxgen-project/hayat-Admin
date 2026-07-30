import { useEffect, useState, useRef } from "react";
import { Plus, Trash2 } from "lucide-react";
import { getOpdById, diagnosis, updateOpd, createDiagnosis, deleteOpdDiagnosis, updateOpdDiagnosis } from "../services/opd.services";

export default function OpdDiagnosisUpdate({ id }) {
  const [opd, setOpd] = useState({ diagnosis_detail: [] });
  const [diagnosisList, setDiagnosisList] = useState(() => {
    const cached = localStorage.getItem("master_diagnosis");
    try {
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(()=>{
    console.log(opd, "opd diagnosis detail"); // Debugging log
  },[opd])
  const [isDiagnosisLoading, setIsDiagnosisLoading] = useState(false);
  const [loading, setLoading] = useState({});

  // 🔹 Guards against race conditions: only the latest fetch's result is applied
  const fetchIdRef = useRef(0);

  // ADD FORM
  const [form, setForm] = useState({
    diagnosis_name: "",
    diagnosis_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Keyboard navigation states
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  // Refs for input fields
  const diagnosisInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const dropdownRef = useRef(null);
  const suggestionRefs = useRef([]);

  useEffect(() => {
    fetchOpd();
    fetchDiagnosis();
  }, [id]);

  // Reset selected index when search results change
  useEffect(() => {
    setSelectedSuggestionIndex(-1);
    // Reset refs array when search results change
    suggestionRefs.current = suggestionRefs.current.slice(0, searchResults.length);
  }, [searchResults]);

  // Scroll selected suggestion into view for diagnosis
  useEffect(() => {
    if (selectedSuggestionIndex >= 0 && suggestionRefs.current[selectedSuggestionIndex]) {
      suggestionRefs.current[selectedSuggestionIndex].scrollIntoView({
        block: 'nearest',
        behavior: 'smooth'
      });
    }
  }, [selectedSuggestionIndex]);

  // 🔹 FETCH OPD
  const fetchOpd = async () => {
    const currentFetchId = ++fetchIdRef.current;
    try {
      const res = await getOpdById(id);

      console.log(res, "Fetched OPD data"); // Debugging log
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;

      // If a newer fetch has started since this one began, ignore this stale result
      if (currentFetchId !== fetchIdRef.current) return;

      // Transform the data
      const transformedDiagnosis = (opdData?.diagnosis_detail || []).map((item, index) => ({
        index: index,
        diagnosis_id: item.diagnosis_data?.id,
        diagnosis_name: item.diagnosis_data?.diagnosis_name
      }));
console.log(transformedDiagnosis, "Transformed diagnosis detail"); // Debugging log
      setOpd({
        ...opdData,
        diagnosis_detail: transformedDiagnosis,
      });
    } catch (error) {
      console.error("Error fetching OPD:", error);
    }
  };

  // 🔹 FETCH MASTER DIAGNOSIS
  const fetchDiagnosis = async () => {
    // Already initialized from cache in useState
    const cached = localStorage.getItem("master_diagnosis");
    if (!cached) {
      setIsDiagnosisLoading(true);
    }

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
      // Update cache
      localStorage.setItem("master_diagnosis", JSON.stringify(data));
    } catch (error) {
      console.error("Error fetching diagnosis:", error);
      if (!cached) setDiagnosisList([]);
    } finally {
      setIsDiagnosisLoading(false);
    }
  };

  // 🔹 HANDLE SEARCH INPUT
  const handleSearchInput = (value) => {
    setForm({ ...form, diagnosis_name: value });
    setSelectedSuggestionIndex(-1);

    if (value.trim()) {
      const filtered = diagnosisList.filter(d =>
        d.diagnosis_name?.toLowerCase().includes(value.toLowerCase())
      );

      // Filter out duplicates by name
      const uniqueResults = [];
      const seenNames = new Set();

      filtered.forEach(d => {
        const name = d.diagnosis_name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) {
          seenNames.add(name);
          uniqueResults.push(d);
        }
      });

      setSearchResults(uniqueResults);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  // 🔹 SELECT FROM DROPDOWN
  const selectDiagnosis = (diag) => {
    setForm({
      ...form,
      diagnosis_name: diag.diagnosis_name,
      diagnosis_id: diag.id,
    });
    setShowDropdown(false);
    setSelectedSuggestionIndex(-1);
    // Focus on add button after selecting diagnosis
    setTimeout(() => {
      addButtonRef.current?.focus();
    }, 100);
  };

  // 🔹 KEYBOARD NAVIGATION FOR DIAGNOSIS DROPDOWN
  const handleDiagnosisKeyDown = (e) => {
    if (!showDropdown || searchResults.length === 0) {
      // If no dropdown, handle Enter to trigger add
      if (e.key === 'Enter' && form.diagnosis_name.trim()) {
        e.preventDefault();
        handleAdd();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedSuggestionIndex(prev =>
          prev < searchResults.length - 1 ? prev + 1 : prev
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
        break;

      case 'Enter':
        e.preventDefault();
        if (selectedSuggestionIndex >= 0 && selectedSuggestionIndex < searchResults.length) {
          selectDiagnosis(searchResults[selectedSuggestionIndex]);
        } else if (form.diagnosis_name.trim()) {
          handleAdd();
        }
        break;

      case 'Escape':
        e.preventDefault();
        setShowDropdown(false);
        setSelectedSuggestionIndex(-1);
        break;

      case 'Tab':
        // Allow tab to work normally
        setShowDropdown(false);
        setSelectedSuggestionIndex(-1);
        break;

      default:
        break;
    }
  };

  // 🔹 FIND OR CREATE DIAGNOSIS
  const findOrCreateDiagnosis = async (name) => {
    // Check if it exists locally
    const existing = diagnosisList.find(
      d => d.diagnosis_name?.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      return { id: existing.id, isNew: false };
    }

    // Create new
    try {
      const newDiagnosis = await createDiagnosis({ diagnosis_name: name });
      const createdDiagnosis = newDiagnosis.data || newDiagnosis;

      // Add to local list
      setDiagnosisList(prev => [...prev, createdDiagnosis]);

      return { id: createdDiagnosis.id, isNew: true };
    } catch (error) {
      console.error("Error creating diagnosis:", error);
      throw error;
    }
  };

  // 🔹 ADD NEW DIAGNOSIS ENTRY
  const handleAdd = async () => {
    if (!form.diagnosis_name.trim()) {
      alert("Please enter diagnosis");
      return;
    }

    try {
      setLoading({ add: true });

      // 1️⃣ get diagnosis id (existing or new)
      const result = await findOrCreateDiagnosis(form.diagnosis_name);

      // 2️⃣ build new entry
      const newEntry = {
        diagnosis_data: result.id,
      };

      const updatedDiagnosis = [newEntry];

      // 4️⃣ PATCH whole array
      await updateOpd(id, {
        diagnosis_detail: updatedDiagnosis,
      });

      // 5️⃣ reset UI
      setForm({
        diagnosis_name: "",
        diagnosis_id: null,
      });
      setSearchResults([]);
      setShowDropdown(false);
      setSelectedSuggestionIndex(-1);

      await fetchOpd();
    } catch (error) {
      console.error("Error adding diagnosis:", error);
      alert("Failed to add diagnosis");
    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE DIAGNOSIS ENTRY
  const handleDelete = async (index) => {
    if (loading[index]) return; // prevent double-click race condition

    const previousList = opd.diagnosis_detail;

    // Optimistically remove from UI immediately
    setOpd(prev => ({
      ...prev,
      diagnosis_detail: prev.diagnosis_detail.filter(item => item.index !== index)
    }));

    try {
      setLoading({ [index]: true });

      // Use the specific delete endpoint
      await deleteOpdDiagnosis(id, index);

      // Confirm with server (race-guarded fetchOpd above)
      await fetchOpd();

    } catch (error) {
      console.error("Error deleting diagnosis:", error);
      alert("Failed to delete diagnosis");
      // Rollback UI on failure
      setOpd(prev => ({ ...prev, diagnosis_detail: previousList }));
    } finally {
      setLoading({ [index]: false });
    }
  };

  return (
    <div className="w-full px-6 py-1">
      <>
        {/* ADD SECTION - Inline title + fields */}
        <div className="">
          <div className="flex items-start gap-4">
            {/* Title - inline */}
            <h2 className="text-base font-semibold text-gray-800 whitespace-nowrap pt-2 w-[140px] flex-shrink-0">Diagnosis Detail</h2>

            {/* Input fields row */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">

              {/* Diagnosis Input with Dropdown */}
              <div className="relative md:col-span-2">
                <input
                  ref={diagnosisInputRef}
                  placeholder="Type diagnosis name"
                  value={form.diagnosis_name}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onKeyDown={handleDiagnosisKeyDown}
                  onFocus={() => {
                    if (form.diagnosis_name) {
                      handleSearchInput(form.diagnosis_name);
                    }
                  }}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  className="border border-black rounded-xl px-4 py-2 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  autoFocus
                />

                {/* Dropdown Suggestions */}
                {showDropdown && searchResults.length > 0 && (
                  <div
                    ref={dropdownRef}
                    className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-auto"
                  >
                    {searchResults.map((d, idx) => (
                      <div
                        key={d.id}
                        ref={el => suggestionRefs.current[idx] = el}
                        onMouseDown={() => selectDiagnosis(d)}
                        onMouseEnter={() => setSelectedSuggestionIndex(idx)}
                        className={`diagnosis-suggestion-item px-4 py-2 cursor-pointer border-b last:border-b-0 transition-colors ${idx === selectedSuggestionIndex
                            ? 'bg-blue-100'
                            : 'hover:bg-blue-50'
                          }`}
                      >
                        <div className="font-medium">{d.diagnosis_name}</div>
                        {d.description && (
                          <div className="text-sm text-gray-500">{d.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* No results message */}
                {showDropdown && form.diagnosis_name && searchResults.length === 0 && !isDiagnosisLoading && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg p-3">
                    <div className="text-gray-500">
                      No matches found. Press "Enter" or click "Add" to create "{form.diagnosis_name}"
                    </div>
                  </div>
                )}

                {/* Loading message */}
                {showDropdown && isDiagnosisLoading && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg p-3">
                    <div className="text-gray-500 flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                      Searching...
                    </div>
                  </div>
                )}
              </div>

              {/* Add Button */}
              <div className="w-full">
                <button
                  type="button"
                  ref={addButtonRef}
                  onClick={handleAdd}
                  disabled={loading.add}
                  className="w-full bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-bold hover:bg-blue-700 shadow-sm transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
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
        </div>

        {/* LIST OF DIAGNOSES - In one line like complaints */}
        <div className="mt-2">
          {opd.diagnosis_detail.length === 0 ? (
            ""
          ) : (
            <div className="flex flex-wrap gap-2">
              {opd.diagnosis_detail.map((item) => (
                <div
                  key={item.index}
                  className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-4 py-2"
                >
                  <span className="font-medium text-blue-800 text-sm">
                    {item.diagnosis_name}
                  </span>

                  <button
                    onClick={() => handleDelete(item.index)}
                    disabled={loading[item.index]}
                    className="text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full p-1 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                    title="Delete diagnosis"
                  >
                    {loading[item.index] ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    </div>
  );
}