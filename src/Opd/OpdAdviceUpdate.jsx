import { useEffect, useState, useRef } from "react";
import { Plus, Trash2, ClipboardList } from "lucide-react";
import { getOpdById, opinion, updateOpd, createOpinion, deleteOpdOpinion } from "../services/opd.services";

export default function OpdAdviceUpdate({ id }) {
  const [opd, setOpd] = useState({ adviced: [] });
  const [opinionList, setOpinionList] = useState(() => {
    const cached = localStorage.getItem("master_opinion");
    try { return cached ? JSON.parse(cached) : []; } catch (e) { return []; }
  });
  const [isAdviceLoading, setIsAdviceLoading] = useState(false);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ opinion_name: "", opinion_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [adviceHighlightIndex, setAdviceHighlightIndex] = useState(-1);

  const adviceInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => { fetchOpd(); fetchOpinion(); }, [id]);

  const getCurrentDateTime = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
  };

  const formatDateTimeForDisplay = (datetime) => {
    if (!datetime) return "";
    try {
      return new Date(datetime).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
    } catch (error) { return datetime; }
  };

  const fetchOpd = async () => {
    try {
      const res = await getOpdById(id);
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;
      const transformedAdvice = (opdData?.adviced || []).map((item, index) => ({
        index, datetime: item.datetime || "", formatted_datetime: formatDateTimeForDisplay(item.datetime),
        opinion_id: item.opinion_details_data?.id, opinion_name: item.opinion_details_data?.opinion_name
      }));
      setOpd({ ...opdData, adviced: transformedAdvice });
    } catch (error) { console.error("Error fetching OPD:", error); }
  };

  const fetchOpinion = async () => {
    const cached = localStorage.getItem("master_opinion");
    if (!cached) setIsAdviceLoading(true);
    try {
      const res = await opinion();
      let data = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setOpinionList(data);
      localStorage.setItem("master_opinion", JSON.stringify(data));
    } catch (error) { console.error("Error fetching opinion:", error); if (!cached) setOpinionList([]); }
    finally { setIsAdviceLoading(false); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, opinion_name: value }); setAdviceHighlightIndex(-1);
    if (value.trim()) {
      const filtered = opinionList.filter(o => o.opinion_name?.toLowerCase().includes(value.toLowerCase()));
      const uniqueResults = [];
      const seenNames = new Set();
      filtered.forEach(o => {
        const name = o.opinion_name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) { seenNames.add(name); uniqueResults.push(o); }
      });
      setSearchResults(uniqueResults); setShowDropdown(true);
    } else { setSearchResults([]); setShowDropdown(false); }
  };

  const selectOpinion = (opinion) => {
    setForm({ ...form, opinion_name: opinion.opinion_name, opinion_id: opinion.id }); setShowDropdown(false); setAdviceHighlightIndex(-1);
  };

  const handleAdviceKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAdviceHighlightIndex(prev => prev < searchResults.length - 1 ? prev + 1 : 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAdviceHighlightIndex(prev => prev > 0 ? prev - 1 : searchResults.length - 1); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (showDropdown && adviceHighlightIndex >= 0 && adviceHighlightIndex < searchResults.length) {
        const sel = searchResults[adviceHighlightIndex];
        setForm({ opinion_name: sel.opinion_name, opinion_id: sel.id }); setShowDropdown(false); setAdviceHighlightIndex(-1); handleAdd(sel.opinion_name);
      } else { handleAdd(); }
    } else if (e.key === "Escape") { e.preventDefault(); setShowDropdown(false); setAdviceHighlightIndex(-1); }
  };

  const findOrCreateOpinion = async (name) => {
    const existing = opinionList.find(o => o.opinion_name?.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id };
    try {
      const newOpinion = await createOpinion({ opinion_name: name });
      const created = newOpinion.data || newOpinion;
      setOpinionList(prev => [...prev, created]);
      return { id: created.id };
    } catch (error) { console.error("Error creating opinion:", error); throw error; }
  };

  const handleAdd = async (selectedName = null) => {
    const opinionName = (selectedName ?? form.opinion_name).trim();
    if (!opinionName) { alert("Please enter advice/opinion"); adviceInputRef.current?.focus(); return; }
    try {
      setLoading({ add: true });
      const result = await findOrCreateOpinion(opinionName);
      const newEntry = { datetime: getCurrentDateTime(), opinion_details_data: result.id };
      const existingEntries = opd.adviced.map(item => ({ datetime: item.datetime || "", opinion_details_data: item.opinion_id }));
      await updateOpd(id, { adviced: [...existingEntries, newEntry] });
      setForm({ opinion_name: "", opinion_id: null }); setSearchResults([]); setShowDropdown(false); setAdviceHighlightIndex(-1);
      await fetchOpd();
      requestAnimationFrame(() => adviceInputRef.current?.focus());
    } catch (error) { console.error("Error adding advice:", error); alert("Failed to add advice"); requestAnimationFrame(() => adviceInputRef.current?.focus()); }
    finally { setLoading({ add: false }); }
  };

  const handleDelete = async (index) => {
    try {
      setLoading({ [index]: true }); await deleteOpdOpinion(id, index); await fetchOpd();
    } catch (error) { console.error("Error deleting advice:", error); alert("Failed to delete advice"); }
    finally { setLoading({ [index]: false }); }
  };

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Advice</h3>
        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <input
              ref={adviceInputRef}
              type="text"
              placeholder="Type advice"
              value={form.opinion_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => form.opinion_name && handleSearchInput(form.opinion_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleAdviceKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {searchResults.map((o, index) => (
                  <div
                    key={o.id}
                    onMouseDown={() => selectOpinion(o)}
                    onMouseEnter={() => setAdviceHighlightIndex(index)}
                    className={`px-2 py-0.5 cursor-pointer ${adviceHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{o.opinion_name}</div>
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
            title="Add Advice"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {opd.adviced.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {opd.adviced.map((item) => (
            <div key={item.index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
              <span className="font-bold text-blue-950 text-[11px]">{item.opinion_name}</span>

              <button
                type="button"
                onClick={() => handleDelete(item.index)}
                disabled={loading[item.index]}
                className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                title="Remove advice"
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