import { useEffect, useState, useRef } from "react";
import { Plus, Trash2, ClipboardList } from "lucide-react";
import { getOpdById, opinion, updateOpd, createOpinion, deleteOpdNote } from "../services/opd.services";

export default function OpdNoteUpdate({ id }) {
  const [opd, setOpd] = useState({ Note: [] });
  const [opinionList, setOpinionList] = useState([]);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({ opinion_name: "", opinion_id: null });
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [noteHighlightIndex, setNoteHighlightIndex] = useState(-1);

  const noteInputRef = useRef(null);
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
      const transformedNote = (opdData?.Note || []).map((item, index) => ({
        index, datetime: item.datetime || "", formatted_datetime: formatDateTimeForDisplay(item.datetime),
        opinion_id: item.opinion_details_data?.id, opinion_name: item.opinion_details_data?.opinion_name
      }));
      setOpd({ ...opdData, Note: transformedNote });
    } catch (error) { console.error("Error fetching OPD:", error); }
  };

  const fetchOpinion = async () => {
    try {
      const res = await opinion();
      let data = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setOpinionList(data);
    } catch (error) { console.error("Error fetching opinion:", error); setOpinionList([]); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, opinion_name: value });
    setNoteHighlightIndex(-1);
    if (value.trim()) {
      const filtered = opinionList.filter(o => o.opinion_name?.toLowerCase().includes(value.toLowerCase()));
      setSearchResults(filtered); setShowDropdown(true);
    } else { setSearchResults([]); setShowDropdown(false); }
  };

  const selectOpinion = (opinion) => {
    setForm({ ...form, opinion_name: opinion.opinion_name, opinion_id: opinion.id });
    setShowDropdown(false); setSearchResults([]); setNoteHighlightIndex(-1);
  };

  const handleNoteKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault(); if (!showDropdown || !searchResults.length) return;
      setNoteHighlightIndex(prev => prev < searchResults.length - 1 ? prev + 1 : 0); return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault(); if (!showDropdown || !searchResults.length) return;
      setNoteHighlightIndex(prev => prev > 0 ? prev - 1 : searchResults.length - 1); return;
    }
    if (e.key === "Enter") {
      e.preventDefault(); if (loading.add) return;
      if (showDropdown && noteHighlightIndex >= 0 && noteHighlightIndex < searchResults.length) {
        const sel = searchResults[noteHighlightIndex];
        handleAdd(sel.opinion_name, sel.id);
        setShowDropdown(false); setSearchResults([]); setNoteHighlightIndex(-1); return;
      }
      if (form.opinion_name.trim()) handleAdd();
    }
    if (e.key === "Escape") { e.preventDefault(); setShowDropdown(false); setSearchResults([]); setNoteHighlightIndex(-1); }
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

  const handleAdd = async (selectedName = null, selectedId = null) => {
    const name = (selectedName || form.opinion_name).trim();
    if (!name) { alert("Please enter note"); noteInputRef.current?.focus(); return; }
    try {
      setLoading({ add: true });
      let result = selectedId ? { id: selectedId } : await findOrCreateOpinion(name);
      const newEntry = { datetime: getCurrentDateTime(), opinion_details_data: result.id };
      const existingEntries = opd.Note.map(item => ({ datetime: item.datetime || "", opinion_details_data: item.opinion_id }));
      await updateOpd(id, { Note: [...existingEntries, newEntry] });
      setForm({ opinion_name: "", opinion_id: null }); setSearchResults([]); setShowDropdown(false); setNoteHighlightIndex(-1);
      await fetchOpd();
      requestAnimationFrame(() => noteInputRef.current?.focus());
    } catch (error) { console.error("Error adding note:", error); alert("Failed to add note"); requestAnimationFrame(() => noteInputRef.current?.focus()); }
    finally { setLoading({ add: false }); }
  };

  const handleDelete = async (index) => {
    try {
      setLoading({ [index]: true }); await deleteOpdNote(id, index); await fetchOpd();
    } catch (error) { console.error("Error deleting note:", error); alert("Failed to delete note"); }
    finally { setLoading({ [index]: false }); }
  };

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Notes</h3>
        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <input
              ref={noteInputRef}
              type="text"
              placeholder="Type note"
              value={form.opinion_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => form.opinion_name && handleSearchInput(form.opinion_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleNoteKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {searchResults.map((o, index) => (
                  <div
                    key={o.id}
                    onMouseDown={(e) => { e.preventDefault(); selectOpinion(o); }}
                    onMouseEnter={() => setNoteHighlightIndex(index)}
                    className={`px-2 py-0.5 cursor-pointer ${noteHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{o.opinion_name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            ref={addButtonRef}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Note"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {opd.Note.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {opd.Note.map((item) => (
            <div key={item.index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
              <span className="font-bold text-blue-950 text-[11px]">{item.opinion_name}</span>
              <button
                type="button"
                onClick={() => handleDelete(item.index)}
                disabled={loading[item.index]}
                className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                title="Remove note"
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