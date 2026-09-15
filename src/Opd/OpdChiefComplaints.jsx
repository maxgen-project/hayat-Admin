import { useEffect, useState, useRef } from "react";
import { complaint, updateOpd, createComplaint } from "../services/opd.services";
import { Plus, Trash2, AlertCircle } from "lucide-react";

export default function OpdComplaintsUpdate({ id, data, onUpdate }) {

  const [complaintList, setComplaintList] = useState(() => {
    const cached = localStorage.getItem("chief_complaints");
    try {
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [isComplaintsLoading, setIsComplaintsLoading] = useState(false);
  const [loading, setLoading] = useState({});

  // ADD FORM
  const [form, setForm] = useState({
    complaints_data_name: "",
    complaints_data_id: null,
  });

  // SEARCH RESULTS
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [complaintHighlightIndex, setComplaintHighlightIndex] = useState(-1);

  // Refs for input fields
  const complaintInputRef = useRef(null);
  const addButtonRef = useRef(null);

  useEffect(() => {
    fetchComplaints();

    // Listen for global save
    const handleGlobalSave = async () => {
      // Data is already in parent state via onUpdate
      // The Footer handleSave will call updateOpd with all gathered data
    };
    window.addEventListener('opd_save_all_requested', handleGlobalSave);
    return () => window.removeEventListener('opd_save_all_requested', handleGlobalSave);
  }, []);

  const fetchComplaints = async () => {
    const cached = localStorage.getItem("chief_complaints");
    if (!cached) {
      setIsComplaintsLoading(true);
    }

    try {
      const res = await complaint();
      let data = Array.isArray(res)
        ? res
        : (res.results || res.data || []);

      setComplaintList(data);
      localStorage.setItem("chief_complaints", JSON.stringify(data));
    } catch (error) {
      console.error("Error fetching complaints:", error);
    } finally {
      setIsComplaintsLoading(false);
    }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, complaints_data_name: value });
    setComplaintHighlightIndex(-1);

    if (value.trim()) {
      const searchTerm = value.toLowerCase();
      const filtered = complaintList
        .filter(c => (c.name || "").toLowerCase().includes(searchTerm))
        .slice(0, 50);

      const uniqueResults = [];
      const seenNames = new Set();
      filtered.forEach(c => {
        const name = c.name?.toLowerCase().trim();
        if (name && !seenNames.has(name)) {
          seenNames.add(name);
          uniqueResults.push(c);
        }
      });

      setSearchResults(uniqueResults);
      setShowDropdown(true);
    } else {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  const selectComplaint = (complaint) => {
    setForm({
      ...form,
      complaints_data_name: complaint.name,
      complaints_data_id: complaint.id,
    });

    setShowDropdown(false);
    setSearchResults([]);
    setComplaintHighlightIndex(-1);
  };
  const addSelectedComplaint = async (complaint) => {
    if (!complaint) return;

    const name = complaint.name;

    try {
      setLoading({ add: true });

      // Selected complaint already exists, so no need to create again
      const newEntry = {
        complaints_data: {
          id: complaint.id,
          name: name,
        },
      };

      const updatedList = [...(data || []), newEntry];

      onUpdate(updatedList);

      // Clear everything
      setForm({
        complaints_data_name: "",
        complaints_data_id: null,
      });

      setSearchResults([]);
      setShowDropdown(false);
      setComplaintHighlightIndex(-1);

    } catch (error) {
      console.error("Error adding complaint:", error);
      alert("Failed to add complaint");

    } finally {
      setLoading({ add: false });

      // Focus input again
      requestAnimationFrame(() => {
        complaintInputRef.current?.focus();
      });
    }
  };
  const findOrCreateComplaint = async (name) => {
    console.log("Adding complaint2:", form.complaints_data_name); // Debugging log

    const existing = complaintList.find(c => (c.name || "").toLowerCase() === name.toLowerCase());
    console.log(data, "existing complaint"); // Debugging log
    if (existing) return { id: existing.id };
    console.log("Adding complaint:", form.complaints_data_name); // Debugging log
    try {
      const res = await createComplaint({ name });
      const created = res.data || res;
      setComplaintList(prev => [...prev, created]);
      return { id: created.id };
    } catch (error) {
      console.error("Error creating complaint:", error);
      throw error;
    }
  };

  const handleComplaintKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();

      if (!showDropdown || searchResults.length === 0) return;

      setComplaintHighlightIndex((prev) => {
        return prev < searchResults.length - 1 ? prev + 1 : 0;
      });

    } else if (e.key === "ArrowUp") {
      e.preventDefault();

      if (!showDropdown || searchResults.length === 0) return;

      setComplaintHighlightIndex((prev) => {
        return prev > 0 ? prev - 1 : searchResults.length - 1;
      });

    } else if (e.key === "Enter") {
      e.preventDefault();

      // Highlighted option hai → DIRECT SUBMIT
      if (
        showDropdown &&
        complaintHighlightIndex >= 0 &&
        complaintHighlightIndex < searchResults.length
      ) {
        const selectedComplaint =
          searchResults[complaintHighlightIndex];

        addSelectedComplaint(selectedComplaint);
        return;
      }

      // No highlighted option → normal Add
      if (!loading.add) {
        handleAdd();
      }
    }
  };

  const handleAdd = async (overrideComplaint = null) => {
    let name = (overrideComplaint?.name || form.complaints_data_name || "").trim();
    let complaintId = overrideComplaint?.id || form.complaints_data_id;

    if (!overrideComplaint && showDropdown && complaintHighlightIndex >= 0 && complaintHighlightIndex < searchResults.length) {
      const sel = searchResults[complaintHighlightIndex];
      name = sel.name;
      complaintId = sel.id;
    }

    if (!name) {
      alert("Please enter complaint name");
      complaintInputRef.current?.focus();
      return;
    }

    try {
      setLoading({ add: true });

      const result = complaintId ? { id: complaintId } : await findOrCreateComplaint(name);

      const newEntry = {
        complaints_data: {
          id: result.id,
          name: name,
        },
      };

      const updatedList = [...(data || []), newEntry];

      onUpdate(updatedList);

      // Clear input
      setForm({
        complaints_data_name: "",
        complaints_data_id: null,
      });

      // Clear dropdown
      setSearchResults([]);
      setShowDropdown(false);
      setComplaintHighlightIndex(-1);

    } catch (error) {
      console.error("Error adding complaint:", error);
      alert("Failed to add complaint");

    } finally {
      setLoading({ add: false });

      // Focus input again
      requestAnimationFrame(() => {
        complaintInputRef.current?.focus();
      });
    }
  };

  const handleDelete = (index) => {
    const updatedList = (data || []).filter((_, i) => i !== index);
    onUpdate(updatedList);
  };

  return (
    <div className="pb-0.5">
      {/* Add Complaint Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Chief Complaints</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Complaint Input */}
          <div className="relative flex-1">
            <input
              ref={complaintInputRef}
              type="text"
              placeholder="Type chief complaint name"
              value={form.complaints_data_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onFocus={() => form.complaints_data_name && handleSearchInput(form.complaints_data_name)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
              onKeyDown={handleComplaintKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />

            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-auto">
                {searchResults.map((c, index) => (
                  <div
                    key={c.id}
                    onMouseDown={() => selectComplaint(c)}
                    onMouseEnter={() => setComplaintHighlightIndex(index)}
                    className={`px-2 py-0.5 cursor-pointer ${complaintHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{c.name}</div>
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
            className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Complaint"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added Complaints List - In one line format */}
      <div className="mt-1 ml-[142px]">
        {(data || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(data || []).map((item, index) => (
              <div
                key={index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px] uppercase">
                  {item.complaints_data?.name}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0"
                  title="Delete complaint"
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