import { useEffect, useState, useRef } from "react";
import { Plus, Trash2, FileText } from "lucide-react";
import { getOpdById, diagnosis, updateOpd, createDiagnosis, deleteOpdDiagnosis } from "../services/opd.services";

export default function OpdDiagnosisUpdate({ id }) {
  const [opd, setOpd] = useState({ diagnosis_detail: [] });
  const [diagnosisList, setDiagnosisList] = useState(() => {
    const cached = localStorage.getItem("master_diagnosis");
    try { return cached ? JSON.parse(cached) : []; } catch (e) { return []; }
  });
  const [isDiagnosisLoading, setIsDiagnosisLoading] = useState(false);
  const [loading, setLoading] = useState({});
  const fetchIdRef = useRef(0);

  const [form, setForm] = useState({ diagnosis_name: "", diagnosis_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);

  const diagnosisInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const dropdownRef = useRef(null);
  const suggestionRefs = useRef([]);

  useEffect(() => {
    fetchOpd();
    fetchDiagnosis();
  }, [id]);

  useEffect(() => {
    setSelectedSuggestionIndex(-1);
    suggestionRefs.current = suggestionRefs.current.slice(0, searchResults.length);
  }, [searchResults]);

  useEffect(() => {
    if (selectedSuggestionIndex >= 0 && suggestionRefs.current[selectedSuggestionIndex]) {
      suggestionRefs.current[selectedSuggestionIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedSuggestionIndex]);

  const fetchOpd = async () => {
    const currentFetchId = ++fetchIdRef.current;
    try {
      const res = await getOpdById(id);
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;
      if (currentFetchId !== fetchIdRef.current) return;
      const transformedDiagnosis = (opdData?.diagnosis_detail || []).map((item, index) => ({
        index,
        diagnosis_id: item.diagnosis_data?.id,
        diagnosis_name: item.diagnosis_data?.diagnosis_name
      }));
      setOpd({ ...opdData, diagnosis_detail: transformedDiagnosis });
    } catch (error) { console.error("Error fetching OPD:", error); }
  };

  const fetchDiagnosis = async () => {
    const cached = localStorage.getItem("master_diagnosis");
    if (!cached) setIsDiagnosisLoading(true);
    try {
      const res = await diagnosis();
      let data = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setDiagnosisList(data);
      localStorage.setItem("master_diagnosis", JSON.stringify(data));
    } catch (error) {
      console.error("Error fetching diagnosis:", error);
    } finally { setIsDiagnosisLoading(false); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, diagnosis_name: value });
    setSelectedSuggestionIndex(-1);
    if (value.trim()) {
      const filtered = diagnosisList.filter(d => d.diagnosis_name?.toLowerCase().includes(value.toLowerCase()));
      const uniqueResults = [];
      const seenNames = new Set();
      filtered.forEach(d => {
        const name = d.diagnosis_name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) { seenNames.add(name); uniqueResults.push(d); }
      });
      setSearchResults(uniqueResults);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const selectDiagnosis = (diag) => {
    setForm({ ...form, diagnosis_name: diag.diagnosis_name, diagnosis_id: diag.id });
    setShowDropdown(false);
    setSelectedSuggestionIndex(-1);
  };

  const handleDiagnosisKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!searchResults.length) return;
      setSelectedSuggestionIndex(prev => prev < searchResults.length - 1 ? prev + 1 : 0);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!searchResults.length) return;
      setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : searchResults.length - 1);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (showDropdown && selectedSuggestionIndex >= 0 && selectedSuggestionIndex < searchResults.length) {
        const sel = searchResults[selectedSuggestionIndex];
        handleAdd({ name: sel.diagnosis_name, id: sel.id });
        return;
      }
      if (form.diagnosis_name.trim()) handleAdd();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setShowDropdown(false);
      setSelectedSuggestionIndex(-1);
      return;
    }
    if (e.key === "Tab") { setShowDropdown(false); setSelectedSuggestionIndex(-1); }
  };

  const findOrCreateDiagnosis = async (name) => {
    const existing = diagnosisList.find(d => d.diagnosis_name?.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id, isNew: false };
    try {
      const newDiagnosis = await createDiagnosis({ diagnosis_name: name });
      const created = newDiagnosis.data || newDiagnosis;
      setDiagnosisList(prev => [...prev, created]);
      return { id: created.id, isNew: true };
    } catch (error) { console.error("Error creating diagnosis:", error); throw error; }
  };

  const handleAdd = async (selectedDiagnosis = null) => {
    const name = selectedDiagnosis?.name || form.diagnosis_name.trim();
    const selectedId = selectedDiagnosis?.id || form.diagnosis_id;
    if (!name) {
      alert("Please enter diagnosis");
      requestAnimationFrame(() => diagnosisInputRef.current?.focus());
      return;
    }
    try {
      setLoading({ add: true });
      let result = selectedId ? { id: selectedId, isNew: false } : await findOrCreateDiagnosis(name);
      await updateOpd(id, { diagnosis_detail: [{ diagnosis_data: result.id }] });
      setForm({ diagnosis_name: "", diagnosis_id: null });
      setSearchResults([]);
      setShowDropdown(false);
      setSelectedSuggestionIndex(-1);
      await fetchOpd();
    } catch (error) {
      console.error("Error adding diagnosis:", error);
      alert("Failed to add diagnosis");
    } finally {
      setLoading({ add: false });
      requestAnimationFrame(() => diagnosisInputRef.current?.focus());
    }
  };

  const handleDelete = async (index) => {
    if (loading[index]) return;
    const previousList = opd.diagnosis_detail;
    setOpd(prev => ({ ...prev, diagnosis_detail: prev.diagnosis_detail.filter(item => item.index !== index) }));
    try {
      setLoading({ [index]: true });
      await deleteOpdDiagnosis(id, index);
      await fetchOpd();
    } catch (error) {
      console.error("Error deleting diagnosis:", error);
      alert("Failed to delete diagnosis");
      setOpd(prev => ({ ...prev, diagnosis_detail: previousList }));
    } finally { setLoading({ [index]: false }); }
  };

  return (
    <div className="pb-0.5">
      {/* Add Diagnosis Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Diagnosis</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Diagnosis Input */}
          <div className="relative flex-1">
            <input
              ref={diagnosisInputRef}
              type="text"
              placeholder="Type diagnosis name"
              value={form.diagnosis_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => { if (form.diagnosis_name) handleSearchInput(form.diagnosis_name); }}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleDiagnosisKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div ref={dropdownRef} className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-auto">
                {searchResults.map((d, idx) => (
                  <div
                    key={d.id}
                    ref={el => suggestionRefs.current[idx] = el}
                    onMouseDown={() => selectDiagnosis(d)}
                    onMouseEnter={() => setSelectedSuggestionIndex(idx)}
                    className={`px-2 py-0.5 cursor-pointer ${idx === selectedSuggestionIndex ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{d.diagnosis_name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            ref={addButtonRef}
            onClick={handleAdd}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Diagnosis"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="mt-1 ml-[142px]">
        {opd.diagnosis_detail.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {opd.diagnosis_detail.map((item) => (
              <div
                key={item.index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.diagnosis_name}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(item.index)}
                  disabled={loading[item.index]}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                  title="Remove diagnosis"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}