import { useEffect, useState, useRef } from "react";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";
import { getIpdById, medicine, updateIpd, createMedicine, deleteIpddMedicine, updateIpdMedicine } from "../services/ipd.services";
import { formatDate } from "../utils/dateUtils";

export default function IpdTreatmentUpdate({ id }) {
  const [flattenedTreatments, setFlattenedTreatments] = useState([]);
  const [medicineList, setMedicineList] = useState([]);
  const [loading, setLoading] = useState({});
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [editMode, setEditMode] = useState({ dateIndex: null, treatmentIndex: null });

  // ADD FORM
  const [form, setForm] = useState({
    medicine_name: "",
    medicine_id: null,
    dosage: "",
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    medicine_name: "",
    medicine_id: null,
    dosage: "",
  });

  const [addResults, setAddResults] = useState([]);
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);
  const [editResults, setEditResults] = useState([]);
  const [showEditDropdown, setShowEditDropdown] = useState(false);

  // Refs for input fields
  const medicineInputRef = useRef(null);
  const dosageSelectRef = useRef(null);
  const addButtonRef = useRef(null);

  // Dosage options
  const dosageOptions = [
    "1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1",
    "1/2-0-0", "0-1/2-0", "0-0-1/2", "1/2-0-1/2",
    "0-1-1", "1-1-0", "1/2", "1/2-1/2-1/2",
    "AC", "BBF", "BD", "BID", "Custom", "HS", "PC", "PRN", "QD", "QID", "SOS", "STAT", "TID"
  ];

  const medicineListRef = useRef(medicineList);
  useEffect(() => {
    medicineListRef.current = medicineList;
  }, [medicineList]);

  const getCachedMedicines = () => {
    try {
      const raw = localStorage.getItem("ipd_medicine_cache") || localStorage.getItem("medicines");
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
      const cached = getCachedMedicines();
      if (cached.length > 0) {
        setMedicineList(cached);
        medicineListRef.current = cached;
      }

      // 2. Fetch master medicines & IPD in parallel
      const [masterList] = await Promise.all([
        fetchMedicine(),
        fetchTreatments(cached)
      ]);

      // 3. Re-resolve treatments once master list is available
      if (isMounted && Array.isArray(masterList) && masterList.length > 0) {
        setMedicineList(masterList);
        medicineListRef.current = masterList;

        setFlattenedTreatments((prev) => {
          if (!prev?.length) return prev;
          let changed = false;
          const updated = prev.map((item) => {
            if (!item.medicine_name || item.medicine_name === "-") {
              const found = masterList.find((m) => String(m.id) === String(item.medicine_id));
              if (found) {
                changed = true;
                return { ...item, medicine_name: found.medicine_name };
              }
            }
            return item;
          });
          return changed ? updated : prev;
        });
      }
    };

    loadAll();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const resolveMedicineName = (id, currentList = medicineList) => {
    if (!id) return "-";
    const list = Array.isArray(currentList) ? currentList : [];
    const found = list.find(m => String(m.id) === String(id));
    return found ? (found.medicine_name || found.name) : "-";
  };

  const fetchTreatments = async (currentMasterList) => {
    try {
      const res = await getIpdById(id);
      let ipdData = res;
      if (res && res.data) {
        ipdData = Array.isArray(res.data) ? res.data[0] : res.data;
      }
      const treatments = ipdData?.daily_given_treatment || [];
      const flatList = [];

      const activeMasterList = (Array.isArray(currentMasterList) && currentMasterList.length > 0)
        ? currentMasterList
        : (medicineListRef.current?.length > 0
            ? medicineListRef.current
            : getCachedMedicines());

      treatments.forEach((dateEntry, dateIndex) => {
        (dateEntry.given_treatment || []).forEach((treatment, treatmentIndex) => {
          const mId = treatment.medicine_data?.id ?? treatment.medicine_data ?? treatment.id;
          const mName = treatment.medicine_data?.medicine_name || resolveMedicineName(mId, activeMasterList);
          const dateObj = new Date(dateEntry.datetime);

          flatList.push({
            dateIndex,
            treatmentIndex,
            medicine_id: mId,
            medicine_name: mName,
            dosage: treatment.dosage,
            datetime: dateEntry.datetime,
            formatted_date: formatDate(dateObj),
            formatted_time: dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
            intake_type: treatment.intake_type || ""
          });
        });
      });

      // Sort by datetime descending
      flatList.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
      setFlattenedTreatments(flatList);
      return flatList;
    } catch (error) {
      console.error("Error fetching treatments:", error);
      setFlattenedTreatments([]);
    }
  };

  const fetchMedicine = async () => {
    try {
      const res = await medicine();
      let data = [];
      if (Array.isArray(res)) data = res;
      else if (Array.isArray(res.results)) data = res.results;
      else if (Array.isArray(res.data)) data = res.data;
      setMedicineList(data);
      medicineListRef.current = data;
      try {
        localStorage.setItem("ipd_medicine_cache", JSON.stringify(data));
        localStorage.setItem("medicines", JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (error) {
      console.error("Error fetching medicine:", error);
      return medicineListRef.current || [];
    }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, medicine_name: value });
    setMedicineHighlightIndex(-1);
    if (value.trim()) {
      const filtered = medicineList.filter(m => m.medicine_name?.toLowerCase().includes(value.toLowerCase()));
      setAddResults(filtered);
      setShowAddDropdown(true);
    } else {
      setAddResults([]);
      setShowAddDropdown(false);
    }
  };

  const selectMedicine = (med) => {
    setForm({
      ...form,
      medicine_name: med.medicine_name,
      medicine_id: med.id,
      dosage: med.dosage || "1-0-1",
    });
    setShowAddDropdown(false);
    setTimeout(() => { dosageSelectRef.current?.focus(); }, 100);
  };

  const findOrCreateMedicine = async (name, dosage) => {
    const existing = medicineList.find(m => m.medicine_name?.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id, isNew: false };
    try {
      const newMedicine = await createMedicine({ medicine_name: name, dosage: dosage || "1-0-1" });
      const createdMedicine = newMedicine.data || newMedicine;
      setMedicineList(prev => [...prev, createdMedicine]);
      return { id: createdMedicine.id, isNew: true };
    } catch (error) {
      console.error("Error creating medicine:", error);
      throw error;
    }
  };

  const handleMedicineKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!showAddDropdown && addResults.length > 0) {
        setShowAddDropdown(true);
      }
      setMedicineHighlightIndex(prev => (prev < addResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Escape') {
      setShowAddDropdown(false);
      setMedicineHighlightIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showAddDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < addResults.length) {
        selectMedicine(addResults[medicineHighlightIndex]);
      } else if (showAddDropdown && addResults.length > 0) {
        selectMedicine(addResults[0]);
      } else if (form.medicine_name.trim() && form.dosage) {
        handleAdd();
      } else {
        dosageSelectRef.current?.focus();
      }
    }
  };

  const handleAdd = async () => {
    if (!form.medicine_name.trim() || !form.dosage) {
      alert("Please fill all required fields");
      return;
    }

    try {
      setLoading({ add: true });
      const result = await findOrCreateMedicine(form.medicine_name, form.dosage);
      const newTreatment = { dosage: form.dosage, medicine_data: result.id };
      const currentDateTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const payload = { datetime: currentDateTime, given_treatment: [newTreatment] };

      await updateIpd(id, { daily_given_treatment: [payload] });
      setForm({ medicine_name: "", medicine_id: null, dosage: "" });
      setShowAddDropdown(false);
      setMedicineHighlightIndex(-1);
      await fetchTreatments();
      setTimeout(() => { medicineInputRef.current?.focus(); }, 50);
    } catch (error) {
      console.error("Error adding treatment:", error);
      alert("Failed to add treatment");
    } finally {
      setLoading({ add: false });
    }
  };

  const handleDelete = async (dateIndex, treatmentIndex, label) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (!window.confirm(`Delete this treatment row: ${label}?`)) return;
    try {
      setLoading({ [`delete-${dateIndex}-${treatmentIndex}`]: true });
      await deleteIpddMedicine(id, dateIndex);
      await fetchTreatments();
    } catch (error) {
      console.error("Error deleting treatment:", error);
      alert("Failed to delete treatment");
    } finally {
      setLoading({ [`delete-${dateIndex}-${treatmentIndex}`]: false });
    }
  };

  const startEdit = (treatment) => {
    setEditMode({ dateIndex: treatment.dateIndex, treatmentIndex: treatment.treatmentIndex });
    setEditForm({
      medicine_name: treatment.medicine_name || "",
      medicine_id: treatment.medicine_id,
      dosage: treatment.dosage || "",
    });
  };

  const cancelEdit = () => {
    setEditMode({ dateIndex: null, treatmentIndex: null });
    setEditForm({ medicine_name: "", medicine_id: null, dosage: "" });
    setShowEditDropdown(false);
  };

  const handleEditSearchInput = (value) => {
    setEditForm({ ...editForm, medicine_name: value });
    if (value.trim()) {
      const filtered = medicineList.filter(m => m.medicine_name?.toLowerCase().includes(value.toLowerCase()));
      setEditResults(filtered);
      setShowEditDropdown(true);
    } else {
      setEditResults([]);
      setShowEditDropdown(false);
    }
  };

  const selectMedicineForEdit = (med) => {
    setEditForm({ ...editForm, medicine_name: med.medicine_name, medicine_id: med.id, dosage: med.dosage || "1-0-1" });
    setShowEditDropdown(false);
  };

  const handleUpdate = async (originalDateIndex, originalTreatmentIndex) => {
    if (!editForm.medicine_name.trim() || !editForm.dosage) {
      alert("Please fill all required fields");
      return;
    }
    try {
      setLoading({ update: true });
      const result = await findOrCreateMedicine(editForm.medicine_name, editForm.dosage);
      const payload = { dosage: editForm.dosage, medicine_data: result.id };
      await updateIpdMedicine(id, originalDateIndex, payload);
      cancelEdit();
      await fetchTreatments();
    } catch (error) {
      console.error("Error updating treatment:", error);
      alert("Failed to update treatment");
    } finally {
      setLoading({ update: false });
    }
  };

  return (
    <div className="w-full pb-0.5">
      <div className="flex items-center gap-3 mb-1.5">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Rx (IPD Treatment)</h3>
      </div>

      <div className="bg-white rounded-md border border-gray-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-xs">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-200 text-gray-500 text-[11px]">
                <th className="px-2 py-1 text-center font-bold uppercase tracking-tight w-10">#</th>
                <th className="px-2.5 py-1 text-left font-bold uppercase tracking-tight w-36">Date / Time</th>
                <th className="px-2.5 py-1 text-left font-bold uppercase tracking-tight">Medicine Name</th>
                <th className="px-2.5 py-1 text-left font-bold uppercase tracking-tight w-32">Dosage</th>
                <th className="px-2 py-1 text-center font-bold uppercase tracking-tight w-16">Action</th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-100">
              {/* NEW / ADD ROW */}
              <tr className="bg-blue-50/20 border-b border-blue-100">
                <td className="px-2 py-1 text-center font-bold text-blue-600 text-[10px]">NEW</td>
                <td className="px-2.5 py-1 text-[11px] text-gray-500 font-semibold whitespace-nowrap">
                  {formatDate(new Date())} • Now
                </td>
                <td className="px-2.5 py-1 relative">
                  <input
                    ref={medicineInputRef}
                    placeholder="Search or enter medicine..."
                    value={form.medicine_name}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    onKeyDown={handleMedicineKeyDown}
                    onFocus={() => {
                      if (form.medicine_name.trim()) {
                        handleSearchInput(form.medicine_name);
                      }
                    }}
                    onBlur={() => setTimeout(() => setShowAddDropdown(false), 200)}
                    className="w-full bg-white border border-gray-300 rounded px-2.5 py-1 text-xs focus:border-gray-400 focus:outline-none transition-colors"
                  />
                  {showAddDropdown && addResults.length > 0 && (
                    <div className="absolute z-50 w-full min-w-[280px] md:min-w-[400px] left-0 mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-56 overflow-y-auto">
                      {addResults.map((med, index) => (
                        <div
                          key={med.id || index}
                          onMouseDown={() => selectMedicine(med)}
                          onMouseEnter={() => setMedicineHighlightIndex(index)}
                          className={`px-2.5 py-1 cursor-pointer flex items-center justify-between text-xs transition-colors ${
                            medicineHighlightIndex === index ? 'bg-blue-100 text-blue-900 font-semibold' : 'hover:bg-blue-50 text-gray-800'
                          }`}
                        >
                          <div className="truncate flex-1">{med.medicine_name}</div>
                          {med.dosage && (
                            <span className="text-[10px] text-gray-400 uppercase ml-2 shrink-0">{med.dosage}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-2.5 py-1">
                  <select
                    ref={dosageSelectRef}
                    value={form.dosage}
                    onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAdd();
                      }
                    }}
                    className="w-full bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:border-gray-400 focus:outline-none transition-colors"
                  >
                    <option value="" disabled>Dosage</option>
                    {dosageOptions.map((dosage, idx) => (
                      <option key={idx} value={dosage}>{dosage}</option>
                    ))}
                  </select>
                </td>
                <td className="px-2 py-1 text-center">
                  <button
                    ref={addButtonRef}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleAdd}
                    disabled={loading.add}
                    style={{ backgroundColor: "rgb(1, 65, 162)" }}
                    className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center mx-auto transition-colors disabled:opacity-50"
                    title="Add Treatment"
                  >
                    {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
                  </button>
                </td>
              </tr>

              {flattenedTreatments.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-3 py-4 text-center text-gray-400 text-xs italic bg-gray-50/20">
                    No treatments recorded yet. Use the "NEW" row above to add medicines.
                  </td>
                </tr>
              ) : (
                flattenedTreatments.map((item, idx) => (
                  <tr key={`${item.dateIndex}-${item.treatmentIndex}`} className="hover:bg-blue-50/40 transition-colors">
                    <td className="px-2 py-1 text-center text-[11px] text-gray-400 font-medium">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-1 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-[11px] font-bold text-gray-700">{item.formatted_date}</span>
                        <span className="text-[10px] text-gray-400">{item.formatted_time}</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1">
                      {editMode.dateIndex === item.dateIndex && editMode.treatmentIndex === item.treatmentIndex ? (
                        <div className="relative">
                          <input
                            value={editForm.medicine_name}
                            onChange={(e) => handleEditSearchInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleUpdate(item.dateIndex, item.treatmentIndex);
                              } else if (e.key === 'Escape') {
                                cancelEdit();
                              }
                            }}
                            className="w-full bg-white border border-gray-300 rounded px-2 py-0.5 text-xs focus:border-gray-400 focus:outline-none"
                            autoFocus
                          />
                          {showEditDropdown && editResults.length > 0 && (
                            <div className="absolute z-50 w-full min-w-[280px] md:min-w-[400px] left-0 mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-40 overflow-y-auto">
                              {editResults.map((med) => (
                                <div
                                  key={med.id}
                                  onMouseDown={() => selectMedicineForEdit(med)}
                                  className="px-2.5 py-1 hover:bg-blue-50 cursor-pointer text-xs transition-colors font-medium text-gray-800"
                                >
                                  {med.medicine_name}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-xs font-bold text-gray-800">{item.medicine_name}</div>
                      )}
                    </td>
                    <td className="px-2.5 py-1">
                      {editMode.dateIndex === item.dateIndex && editMode.treatmentIndex === item.treatmentIndex ? (
                        <select
                          value={editForm.dosage}
                          onChange={(e) => setEditForm({ ...editForm, dosage: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleUpdate(item.dateIndex, item.treatmentIndex);
                            } else if (e.key === 'Escape') {
                              cancelEdit();
                            }
                          }}
                          className="w-full bg-white border border-gray-300 rounded px-2 py-0.5 text-xs focus:border-gray-400 focus:outline-none"
                        >
                          {dosageOptions.map((d, i) => <option key={i} value={d}>{d}</option>)}
                        </select>
                      ) : (
                        <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded text-[11px] font-bold border border-indigo-100 uppercase">
                          {item.dosage}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1 text-center">
                      {editMode.dateIndex === item.dateIndex && editMode.treatmentIndex === item.treatmentIndex ? (
                        <div className="flex gap-1 justify-center">
                          <button
                            type="button"
                            onClick={() => handleUpdate(item.dateIndex, item.treatmentIndex)}
                            disabled={loading.update}
                            className="p-1 bg-emerald-500 text-white rounded hover:bg-emerald-600 transition-colors shadow-2xs"
                            title="Save"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="p-1 bg-gray-100 text-gray-500 rounded hover:bg-gray-200 transition-colors"
                            title="Cancel"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-1 justify-center">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.dateIndex, item.treatmentIndex, item.medicine_name)}
                            className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                            title="Delete"
                            disabled={loading[`delete-${item.dateIndex}-${item.treatmentIndex}`]}
                          >
                            {loading[`delete-${item.dateIndex}-${item.treatmentIndex}`] ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Access Restricted Modal */}
        <AccessRestrictedModal
          isOpen={isAccessModalOpen}
          onClose={() => setIsAccessModalOpen(false)}
          title="Access Restricted"
          message="Accountant and Lab roles do not have permission to delete treatment records."
        />
      </div>
    </div>
  );
}