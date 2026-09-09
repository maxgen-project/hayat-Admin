import { useEffect, useState, useRef } from "react";
import { Trash2, Plus, Check } from "lucide-react";
import { getOpdById, diet, updateOpd, createDiet } from "../services/opd.services";

export default function OpdDietUpdate({ id }) {
  const [opd, setOpd] = useState({ suggested_diet: [] });
  const [dietList, setDietList] = useState([]);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ diet_name: "", diet_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dietHighlightIndex, setDietHighlightIndex] = useState(-1);

  const dietInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => { fetchOpd(); fetchDiet(); }, [id]);

  const fetchOpd = async () => {
    try {
      const res = await getOpdById(id);
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;
      const transformedDiet = (opdData?.suggested_diet || []).map((item, index) => ({ index, diet_id: item.id, diet_name: item.name }));
      setOpd({ ...opdData, suggested_diet: transformedDiet });
    } catch (error) { console.error("Error fetching OPD:", error); }
  };

  const fetchDiet = async () => {
    try {
      const res = await diet();
      let data = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setDietList(data);
    } catch (error) { console.error("Error fetching diet:", error); setDietList([]); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, diet_name: value }); setDietHighlightIndex(-1);
    if (value.trim()) {
      const filtered = dietList.filter(d => d.name?.toLowerCase().includes(value.toLowerCase()));
      setSearchResults(filtered); setShowDropdown(true);
    } else { setSearchResults([]); setShowDropdown(false); }
  };

  const selectDiet = (diet) => {
    setForm({ ...form, diet_name: diet.name, diet_id: diet.id }); setShowDropdown(false); setDietHighlightIndex(-1);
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
    const dietName = (selectedName ?? form.diet_name).trim();
    if (!dietName) { alert("Please enter diet suggestion"); dietInputRef.current?.focus(); return; }
    try {
      setLoading({ add: true });
      const result = await findOrCreateDiet(dietName);
      const existingIds = opd.suggested_diet.map(item => item.diet_id);
      if (existingIds.includes(result.id)) { alert("Diet already added"); return; }
      await updateOpd(id, { suggested_diet: [...existingIds, result.id] });
      setForm({ diet_name: "", diet_id: null }); setSearchResults([]); setShowDropdown(false); setDietHighlightIndex(-1);
      await fetchOpd();
      requestAnimationFrame(() => dietInputRef.current?.focus());
    } catch (error) { console.error("Error adding diet:", error); alert("Failed to add diet"); requestAnimationFrame(() => dietInputRef.current?.focus()); }
    finally { setLoading({ add: false }); }
  };

  const handleDelete = async (index) => {
    try {
      setLoading({ [index]: true });
      const updatedIds = opd.suggested_diet.filter((_, i) => i !== index).map(item => item.diet_id);
      await updateOpd(id, { suggested_diet: updatedIds });
      await fetchOpd();
    } catch (error) { console.error("Error deleting diet:", error); alert("Failed to delete diet"); }
    finally { setLoading({ [index]: false }); }
  };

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
                    key={d.id}
                    onMouseDown={() => selectDiet(d)}
                    onMouseEnter={() => setDietHighlightIndex(index)}
                    className={`px-2 py-0.5 cursor-pointer ${dietHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{d.name}</div>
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
            title="Add Diet"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {opd.suggested_diet.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {opd.suggested_diet.map((item) => (
            <div key={item.index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
              <Check className="w-3.5 h-3.5 text-blue-800 flex-shrink-0" />
              <span className="font-bold text-blue-950 text-[11px]">{item.diet_name}</span>

              <button
                type="button"
                onClick={() => handleDelete(item.index)}
                disabled={loading[item.index]}
                className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                title="Remove diet"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}