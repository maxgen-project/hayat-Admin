import { useEffect, useState, useRef } from "react";
import { Trash2, Plus, Check } from "lucide-react";
import { getOpdById, diet, updateOpd, createDiet, deleteMasterDiet } from "../services/opd.services";

export default function OpdDietUpdate({ id, data = [], onUpdate }) {
  const [dietList, setDietList] = useState([]);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ diet_name: "", diet_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dietHighlightIndex, setDietHighlightIndex] = useState(-1);

  const dietInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => { fetchDiet(); }, []);

  const fetchDiet = async () => {
    try {
      const res = await diet();
      let listData = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setDietList(listData);
    } catch (error) { console.error("Error fetching diet:", error); setDietList([]); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, diet_name: value }); setDietHighlightIndex(-1);
    if (value.trim()) {
      const filtered = dietList.filter(d => d.name?.toLowerCase().includes(value.toLowerCase()));
      setSearchResults(filtered); setShowDropdown(true);
    } else { setSearchResults([]); setShowDropdown(false); }
  };

  const selectDiet = (dt) => {
    setForm({ ...form, diet_name: dt.name, diet_id: dt.id }); setShowDropdown(false); setDietHighlightIndex(-1);
  };

  const handleDeleteMasterSuggestion = async (e, dt) => {
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm(`Are you sure you want to delete "${dt.name}" from suggestions?`)) {
      return;
    }

    try {
      if (dt.id) {
        await deleteMasterDiet(dt.id);
      }

      setSearchResults(prev => prev.filter(d => d.id !== dt.id && d.name !== dt.name));
      const updatedList = dietList.filter(d => d.id !== dt.id && d.name !== dt.name);
      setDietList(updatedList);
    } catch (error) {
      console.error("Error deleting diet suggestion:", error);
      alert("Failed to delete diet suggestion.");
    }
  };

  const handleDietKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setDietHighlightIndex(prev => prev < searchResults.length - 1 ? prev + 1 : 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setDietHighlightIndex(prev => prev > 0 ? prev - 1 : searchResults.length - 1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (showDropdown && dietHighlightIndex >= 0 && dietHighlightIndex < searchResults.length) {
        const sel = searchResults[dietHighlightIndex];
        setForm({ diet_name: sel.name, diet_id: sel.id }); setShowDropdown(false); setDietHighlightIndex(-1); handleAdd(sel.name);
      } else { handleAdd(); }
    } else if (e.key === "Escape") { e.preventDefault(); setShowDropdown(false); setDietHighlightIndex(-1); }
  };

  const findOrCreateDiet = async (name) => {
    const existing = dietList.find(d => d.name?.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id, name: existing.name, isNew: false };
    try {
      const newDiet = await createDiet({ name });
      const created = newDiet.data || newDiet;
      setDietList(prev => [...prev, created]);
      return { id: created.id, name: created.name, isNew: true };
    } catch (error) { console.error("Error creating diet:", error); throw error; }
  };

  const handleAdd = async (selectedName = null) => {
    let dietName = (selectedName ?? form.diet_name ?? "").trim();
    if (!selectedName && showDropdown && dietHighlightIndex >= 0 && dietHighlightIndex < searchResults.length) {
      dietName = searchResults[dietHighlightIndex].name;
    }

    if (!dietName) { alert("Please enter diet suggestion"); dietInputRef.current?.focus(); return; }

    const currentList = Array.isArray(data) ? data : [];
    const isDuplicate = currentList.some(item => {
      const exName = (item.name || item.diet_name || "").trim().toLowerCase();
      const exId = item.id || item.diet_id;
      return exName === dietName.toLowerCase();
    });

    if (isDuplicate) {
      alert(`Diet "${dietName}" is already added.`);
      return;
    }

    try {
      setLoading({ add: true });
      const result = await findOrCreateDiet(dietName);

      const newEntry = {
        id: result.id,
        diet_id: result.id,
        name: result.name || dietName,
        diet_name: result.name || dietName
      };

      if (onUpdate) {
        onUpdate([...currentList, newEntry]);
      }

      setForm({ diet_name: "", diet_id: null }); setSearchResults([]); setShowDropdown(false); setDietHighlightIndex(-1);
      requestAnimationFrame(() => dietInputRef.current?.focus());
    } catch (error) { console.error("Error adding diet:", error); alert("Failed to add diet"); requestAnimationFrame(() => dietInputRef.current?.focus()); }
    finally { setLoading({ add: false }); }
  };

  const handleDelete = (indexToDelete) => {
    const currentList = Array.isArray(data) ? data : [];
    const updatedList = currentList.filter((_, idx) => idx !== indexToDelete);
    if (onUpdate) {
      onUpdate(updatedList);
    }
  };

  const currentDiets = Array.isArray(data) ? data : [];

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Suggested Diet</h3>
        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <input
              ref={dietInputRef}
              type="text"
              placeholder="Type diet name"
              value={form.diet_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => form.diet_name && handleSearchInput(form.diet_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleDietKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {searchResults.map((d, index) => (
                  <div
                    key={d.id || index}
                    onMouseDown={() => selectDiet(d)}
                    onMouseEnter={() => setDietHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group ${dietHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{d.name}</div>
                    <button
                      type="button"
                      title="Delete suggestion"
                      onMouseDown={(e) => handleDeleteMasterSuggestion(e, d)}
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
            title="Add Diet"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {currentDiets.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {currentDiets.map((item, index) => {
            const dietText = item.name || item.diet_name || "--";
            return (
              <div key={index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
                <Check className="w-3.5 h-3.5 text-blue-800 flex-shrink-0" />
                <span className="font-bold text-blue-950 text-[11px]">{dietText}</span>

                <button
                  type="button"
                  onClick={() => handleDelete(index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                  title="Remove diet"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}