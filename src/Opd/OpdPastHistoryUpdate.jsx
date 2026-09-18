import { useEffect, useState, useRef } from "react";
import { pastHistory, createPastHistory, deleteOpdPastHistory, deleteMasterPastHistory } from "../services/opd.services";
import { Plus, Trash2, History } from "lucide-react";

export default function OpdPastHistoryUpdate({ id, data, onUpdate }) {
  const [pastHistoryList, setPastHistoryList] = useState(() => {
    const cached = localStorage.getItem("master_past_history");
    try { return cached ? JSON.parse(cached) : []; } catch (e) { return []; }
  });
  const [isPastHistoryLoading, setIsPastHistoryLoading] = useState(false);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ past_history_name: "", past_history_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [historyHighlightIndex, setHistoryHighlightIndex] = useState(-1);

  const historyInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => { fetchPastHistory(); }, []);

  const fetchPastHistory = async () => {
    const cached = localStorage.getItem("master_past_history");
    if (!cached) setIsPastHistoryLoading(true);
    try {
      const res = await pastHistory();
      let data = Array.isArray(res) ? res : (res.results || res.data || []);
      setPastHistoryList(data);
      localStorage.setItem("master_past_history", JSON.stringify(data));
    } catch (error) {
      console.error("Error fetching past history:", error);
    } finally {
      setIsPastHistoryLoading(false);
    }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, past_history_name: value });
    setHistoryHighlightIndex(-1);
    if (value.trim()) {
      const filtered = pastHistoryList.filter(ph => ph.name?.toLowerCase().includes(value.toLowerCase()));
      const uniqueResults = [];
      const seenNames = new Set();
      filtered.forEach(ph => {
        const name = ph.name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) { seenNames.add(name); uniqueResults.push(ph); }
      });
      setSearchResults(uniqueResults);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const selectPastHistory = (history) => {
    setForm({ ...form, past_history_name: history.name, past_history_id: history.id });
    setShowDropdown(false);
    setSearchResults([]);
    setHistoryHighlightIndex(-1);
  };

  const handleDeleteMasterSuggestion = async (e, historyItem) => {
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm(`Are you sure you want to delete "${historyItem.name}" from suggestions?`)) {
      return;
    }

    try {
      if (historyItem.id) {
        await deleteMasterPastHistory(historyItem.id);
      }

      setSearchResults(prev => prev.filter(ph => ph.id !== historyItem.id && ph.name !== historyItem.name));
      const updatedList = pastHistoryList.filter(ph => ph.id !== historyItem.id && ph.name !== historyItem.name);
      setPastHistoryList(updatedList);
      localStorage.setItem("master_past_history", JSON.stringify(updatedList));
    } catch (error) {
      console.error("Error deleting past history suggestion:", error);
      alert("Failed to delete past history suggestion.");
    }
  };

  const findOrCreatePastHistory = async (name) => {
    const existing = pastHistoryList.find(ph => ph.name.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id };
    try {
      const res = await createPastHistory({ name });
      const created = res.data || res;
      setPastHistoryList(prev => [...prev, created]);
      return { id: created.id };
    } catch (error) {
      console.error("Error creating past history:", error);
      throw error;
    }
  };

  const handleHistoryKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!searchResults.length) return;
      setHistoryHighlightIndex(prev => prev < searchResults.length - 1 ? prev + 1 : 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!searchResults.length) return;
      setHistoryHighlightIndex(prev => prev > 0 ? prev - 1 : searchResults.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showDropdown && historyHighlightIndex >= 0 && historyHighlightIndex < searchResults.length) {
        const selectedHistory = searchResults[historyHighlightIndex];
        handleAdd({ name: selectedHistory.name, id: selectedHistory.id });
        return;
      }
      handleAdd();
    }
  };

  const handleAdd = async (selectedHistory = null) => {
    let name = (selectedHistory?.name || form.past_history_name || "").trim();
    let selectedId = selectedHistory?.id || form.past_history_id;

    if (!selectedHistory && showDropdown && historyHighlightIndex >= 0 && historyHighlightIndex < searchResults.length) {
      const sel = searchResults[historyHighlightIndex];
      name = sel.name;
      selectedId = sel.id;
    }

    if (!name) {
      alert("Please enter past history name");
      requestAnimationFrame(() => historyInputRef.current?.focus());
      return;
    }
    try {
      setLoading({ add: true });
      let result;
      if (selectedId) { result = { id: selectedId }; }
      else { result = await findOrCreatePastHistory(name); }
      const newEntry = { past_history_data: { id: result.id, name } };
      const updatedList = [...(data || []), newEntry];
      onUpdate(updatedList);
      setForm({ past_history_name: "", past_history_id: null });
      setSearchResults([]);
      setShowDropdown(false);
      setHistoryHighlightIndex(-1);
    } catch (error) {
      console.error("Error adding past history:", error);
      alert("Failed to add past history");
    } finally {
      setLoading({ add: false });
      requestAnimationFrame(() => historyInputRef.current?.focus());
    }
  };

  const handleDelete = async (index) => {
    if (loading[`delete-${index}`]) return;

    const previousList = data || [];
    const updatedList = previousList.filter((_, i) => i !== index);

    // Optimistically update UI
    onUpdate(updatedList);

    if (!id) return;

    try {
      setLoading(prev => ({ ...prev, [`delete-${index}`]: true }));
      await deleteOpdPastHistory(id, index);
      window.dispatchEvent(new Event('opd_info_updated'));
    } catch (error) {
      console.error("Error deleting OPD past history:", error);
      alert("Failed to delete past history");
      // Rollback UI
      onUpdate(previousList);
    } finally {
      setLoading(prev => ({ ...prev, [`delete-${index}`]: false }));
    }
  };

  return (
    <div className="pb-0.5">
      {/* Add History Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Past History</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* History Input */}
          <div className="relative flex-1">
            <input
              ref={historyInputRef}
              type="text"
              placeholder="Type medical history"
              value={form.past_history_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => form.past_history_name && handleSearchInput(form.past_history_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleHistoryKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id || index}
                    onMouseDown={() => selectPastHistory(ph)}
                    onMouseEnter={() => setHistoryHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group ${historyHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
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

          <button
            type="button"
            ref={addButtonRef}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleAdd()}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add History"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="mt-1 ml-[142px]">
        {(data || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(data || []).map((history, index) => (
              <div
                key={index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {history.past_history_data?.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                  title="Remove history"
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