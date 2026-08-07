import { useEffect, useState, useRef } from "react";
import { pastHistory, createPastHistory } from "../services/opd.services";
import { Plus, Trash2 } from "lucide-react";

export default function OpdPastHistoryUpdate({ id, data, onUpdate }) {

  const [pastHistoryList, setPastHistoryList] = useState(() => {
    const cached = localStorage.getItem("master_past_history");
    try {
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [isPastHistoryLoading, setIsPastHistoryLoading] = useState(false);
  const [loading, setLoading] = useState({});

  // ADD FORM
  const [form, setForm] = useState({
    past_history_name: "",
    past_history_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [historyHighlightIndex, setHistoryHighlightIndex] = useState(-1);

  // Refs for input fields
  const historyInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => {
    fetchPastHistory();
  }, []);

  const fetchPastHistory = async () => {
    const cached = localStorage.getItem("master_past_history");
    if (!cached) {
      setIsPastHistoryLoading(true);
    }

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
      const filtered = pastHistoryList.filter(ph =>
        ph.name?.toLowerCase().includes(value.toLowerCase())
      );

      const uniqueResults = [];
      const seenNames = new Set();
      filtered.forEach(ph => {
        const name = ph.name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) {
          seenNames.add(name);
          uniqueResults.push(ph);
        }
      });

      setSearchResults(uniqueResults);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const selectPastHistory = (history) => {
    setForm({
      ...form,
      past_history_name: history.name,
      past_history_id: history.id,
    });

    setShowDropdown(false);
    setSearchResults([]);
    setHistoryHighlightIndex(-1);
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

      setHistoryHighlightIndex((prev) =>
        prev < searchResults.length - 1 ? prev + 1 : 0
      );

    } else if (e.key === "ArrowUp") {
      e.preventDefault();

      if (!searchResults.length) return;

      setHistoryHighlightIndex((prev) =>
        prev > 0 ? prev - 1 : searchResults.length - 1
      );

    } else if (e.key === "Enter") {
      e.preventDefault();

      // Highlighted option hai → direct Add
      if (
        showDropdown &&
        historyHighlightIndex >= 0 &&
        historyHighlightIndex < searchResults.length
      ) {
        const selectedHistory = searchResults[historyHighlightIndex];

        // Directly selected value ke saath add karo
        handleAdd({
          name: selectedHistory.name,
          id: selectedHistory.id,
        });

        return;
      }

      // Koi option highlighted nahi hai → normal Add
      handleAdd();
    }
  };
  const handleAdd = async (selectedHistory = null) => {
    const name = selectedHistory?.name || form.past_history_name.trim();
    const selectedId = selectedHistory?.id || form.past_history_id;

    if (!name) {
      alert("Please enter past history name");
      requestAnimationFrame(() => {
        historyInputRef.current?.focus();
      });
      return;
    }

    try {
      setLoading({ add: true });

      let result;

      // Dropdown se existing option select hua hai
      if (selectedId) {
        result = { id: selectedId };
      } else {
        // Manually typed value hai
        result = await findOrCreatePastHistory(name);
      }

      const newEntry = {
        past_history_data: {
          id: result.id,
          name: name,
        },
      };

      const updatedList = [...(data || []), newEntry];
      onUpdate(updatedList);

      // Clear everything
      setForm({
        past_history_name: "",
        past_history_id: null,
      });

      setSearchResults([]);
      setShowDropdown(false);
      setHistoryHighlightIndex(-1);

    } catch (error) {
      console.error("Error adding past history:", error);
      alert("Failed to add past history");

    } finally {
      setLoading({ add: false });

      // Input clear hone ke baad wapas focus
      requestAnimationFrame(() => {
        historyInputRef.current?.focus();
      });
    }
  };
  const handleDelete = (index) => {
    const updatedList = (data || []).filter((_, i) => i !== index);
    onUpdate(updatedList);
  };

  return (
    <div className="w-full px-6 py-1">
      <div className="flex items-start gap-4">
        <h2 className="text-base font-semibold text-gray-800 whitespace-nowrap pt-2 w-[140px] flex-shrink-0">Past History</h2>
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <input
              ref={historyInputRef}
              placeholder="Type past history name"
              value={form.past_history_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleHistoryKeyDown}
              onFocus={() => form.past_history_name && handleSearchInput(form.past_history_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              className="border border-black rounded-xl px-4 py-2 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-60 overflow-auto">
                {searchResults.map((ph, index) => (
                  <div
                    key={ph.id}
                    onMouseDown={() => selectPastHistory(ph)}
                    onMouseEnter={() => setHistoryHighlightIndex(index)}
                    className={`px-4 py-2 cursor-pointer border-b last:border-b-0 ${historyHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium">{ph.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="w-full">
            <button
              type="button"
              ref={addButtonRef}
              onClick={handleAdd}
              disabled={loading.add}
              className="w-full bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-bold hover:bg-blue-700 shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            ><Plus size={14} />
              {loading.add ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}