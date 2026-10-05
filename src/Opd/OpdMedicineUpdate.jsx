import { useEffect, useState, useRef } from "react";
import { Trash2, Plus, Pill } from "lucide-react";
import { getOpdById, medicine, updateOpd, createMedicine, deleteOpdMedicine, deleteMasterMedicine } from "../services/opd.services";

export default function OpdMedicineUpdate({ id, data = [], onUpdate }) {
  const [medicineList, setMedicineList] = useState([]);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({
    medicine_name: "", medicine_id: null, quantity: "", doses: "", intake_type: "After Meal",
  });

  const [addResults, setAddResults] = useState([]);
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);

  const [showDosesDropdown, setShowDosesDropdown] = useState(false);
  const [dosesHighlightIndex, setDosesHighlightIndex] = useState(-1);

  const medicineInputRef = useRef(null);
  const quantityInputRef = useRef(null);
  const dosesInputRef = useRef(null);
  const intakeTypeInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const dropdownRef = useRef(null);
  const dosesDropdownRef = useRef(null);

  const dosesList = [
    "1-0-0", "0-1-0", "0-0-1", "1-0-1", "1-1-1",
    "1/2-0-0", "0-1/2-0", "0-0-1/2", "1/2-0-1/2",
    "0-1-1", "1-1-0", "1/2", "1/2-1/2-1/2",
    "AC", "BBF", "BD", "BID", "Custom", "HS", "PC", "PRN", "QD", "QID", "SOS", "STAT", "TID"
  ];

  const filteredDosesOptions = form.doses
    ? dosesList.filter(d => d.toLowerCase().includes(form.doses.toLowerCase()))
    : dosesList;

  const selectDose = (doseValue) => {
    setForm(prev => ({ ...prev, doses: doseValue }));
    setShowDosesDropdown(false);
    setDosesHighlightIndex(-1);
    setTimeout(() => intakeTypeInputRef.current?.focus(), 100);
  };

  const handleDosesKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDosesHighlightIndex(prev => prev < filteredDosesOptions.length - 1 ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDosesHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDosesDropdown && dosesHighlightIndex >= 0 && dosesHighlightIndex < filteredDosesOptions.length) {
        selectDose(filteredDosesOptions[dosesHighlightIndex]);
      } else {
        setShowDosesDropdown(false);
        intakeTypeInputRef.current?.focus();
      }
    }
  };

  useEffect(() => {
    if (showAddDropdown && medicineHighlightIndex >= 0 && dropdownRef.current) {
      const container = dropdownRef.current;
      const activeItem = container.children[medicineHighlightIndex];
      if (activeItem) {
        const itemTop = activeItem.offsetTop;
        const itemBottom = itemTop + activeItem.offsetHeight;
        const containerTop = container.scrollTop;
        const containerBottom = containerTop + container.clientHeight;
        if (itemTop < containerTop) container.scrollTop = itemTop;
        else if (itemBottom > containerBottom) container.scrollTop = itemBottom - container.clientHeight;
      }
    }
  }, [medicineHighlightIndex, showAddDropdown]);

  useEffect(() => { fetchMedicine(); }, []);

  const fetchMedicine = async () => {
    try {
      const res = await medicine("All");
      let list = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setMedicineList(list);
    } catch (error) { console.error("Error fetching medicine:", error); setMedicineList([]); }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, medicine_name: value });
    setMedicineHighlightIndex(-1);
    if (value.trim()) {
      const filtered = medicineList.filter(m => m.medicine_name?.toLowerCase().includes(value.toLowerCase()));
      setAddResults(filtered);
      setShowAddDropdown(true);
    } else { setAddResults([]); setShowAddDropdown(false); }
  };

  const selectMedicine = (med) => {
    setForm({
      medicine_name: med.medicine_name,
      medicine_id: med.id,
      quantity: med.quantity || "10",
      doses: med.dosage || "1-0-1",
      intake_type: med.meal_time || "After Meal"
    });
    setShowAddDropdown(false);
    setMedicineHighlightIndex(-1);
    setTimeout(() => {
      if (quantityInputRef.current) {
        quantityInputRef.current.focus();
        quantityInputRef.current.select?.();
      }
    }, 50);
  };

  const handleDeleteMasterSuggestion = async (e, med) => {
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm(`Are you sure you want to delete "${med.medicine_name}" from suggestions?`)) {
      return;
    }

    try {
      if (med.id) {
        await deleteMasterMedicine(med.id);
      }

      setAddResults(prev => prev.filter(m => m.id !== med.id && m.medicine_name !== med.medicine_name));
      setMedicineList(prev => prev.filter(m => m.id !== med.id && m.medicine_name !== med.medicine_name));
    } catch (error) {
      console.error("Error deleting medicine suggestion:", error);
      alert("Failed to delete medicine suggestion.");
    }
  };

  const findOrCreateMedicine = async (name, quantity, doses, intake_type) => {
    const existing = medicineList.find(m => m.medicine_name?.toLowerCase() === name.toLowerCase());
    if (existing) return { id: existing.id, medicine_name: existing.medicine_name, isNew: false };
    try {
      const newMedicine = await createMedicine({ medicine_name: name, dosage: doses || "1-0-1", meal_time: intake_type || "After Meal", quantity: quantity || "10" });
      const created = newMedicine.data || newMedicine;
      setMedicineList(prev => [...prev, created]);
      return { id: created.id, medicine_name: created.medicine_name, isNew: true };
    } catch (error) { console.error("Error creating medicine:", error); throw error; }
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
      } else if (form.medicine_name.trim()) {
        setShowAddDropdown(false);
        setMedicineHighlightIndex(-1);
        setForm(prev => ({
          ...prev,
          quantity: prev.quantity || "10",
          doses: prev.doses || "1-0-1",
          intake_type: prev.intake_type || "After Meal"
        }));
        setTimeout(() => {
          if (quantityInputRef.current) {
            quantityInputRef.current.focus();
            quantityInputRef.current.select?.();
          }
        }, 50);
      } else {
        quantityInputRef.current?.focus();
      }
    }
  };

  const handleKeyDown = (e, nextField) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      switch (nextField) {
        case 'quantity': quantityInputRef.current?.focus(); break;
        case 'doses': dosesInputRef.current?.focus(); break;
        case 'intake_type': intakeTypeInputRef.current?.focus(); break;
        case 'add': handleAdd(); break;
        default: medicineInputRef.current?.focus();
      }
    }
  };

  const handleAdd = async (overrideForm = null) => {
    let currentForm = (overrideForm && overrideForm.medicine_name) ? overrideForm : form;

    if (!overrideForm && showAddDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < addResults.length) {
      const med = addResults[medicineHighlightIndex];
      currentForm = {
        medicine_name: med.medicine_name,
        medicine_id: med.id,
        quantity: form.quantity || med.quantity || "10",
        doses: form.doses || med.dosage || "1-0-1",
        intake_type: form.intake_type || med.meal_time || "After Meal"
      };
    }

    const name = (currentForm.medicine_name || "").trim();
    if (!name) {
      alert("Please enter medicine name");
      medicineInputRef.current?.focus();
      return;
    }

    const qty = currentForm.quantity || "10";
    const dosage = currentForm.doses || "1-0-1";
    const intake = currentForm.intake_type || "After Meal";

    // 🔹 DUPLICATE VALIDATION
    const currentList = Array.isArray(data) ? data : [];
    const isDuplicate = currentList.some(item => {
      const existingName = (item.medicine_name || item.medicine_data?.medicine_name || item.name || "").trim().toLowerCase();
      const existingId = item.medicine_id || (typeof item.medicine_data === "object" && item.medicine_data !== null ? item.medicine_data.id : item.medicine_data);
      return existingName === name.toLowerCase() || (currentForm.medicine_id && String(existingId) === String(currentForm.medicine_id));
    });

    if (isDuplicate) {
      alert(`Medicine "${name}" is already added in the prescription list.`);
      if (medicineInputRef.current) {
        medicineInputRef.current.focus();
      }
      return;
    }

    try {
      setLoading({ add: true });
      const result = await findOrCreateMedicine(name, qty, dosage, intake);
      
      const newEntry = {
        medicine_id: result.id,
        medicine_data: { id: result.id, medicine_name: result.medicine_name || name },
        medicine_name: result.medicine_name || name,
        quantity: qty,
        doses: dosage,
        intake_type: intake,
      };

      if (onUpdate) {
        onUpdate([...currentList, newEntry]);
      }

      setForm({ medicine_name: "", medicine_id: null, quantity: "", doses: "", intake_type: "After Meal" });
      setAddResults([]);
      setShowAddDropdown(false);
      setMedicineHighlightIndex(-1);
      if (medicineInputRef.current) {
        medicineInputRef.current.value = "";
        medicineInputRef.current.focus();
      }
      setTimeout(() => {
        if (medicineInputRef.current) {
          medicineInputRef.current.focus();
        }
      }, 50);
    } catch (error) {
      console.error("Error adding medicine:", error);
      alert("Failed to add medicine");
    } finally { setLoading({ add: false }); }
  };

  const handleDelete = async (indexToDelete) => {
    if (loading[`delete-${indexToDelete}`]) return;

    const currentList = Array.isArray(data) ? data : [];
    const updatedList = currentList.filter((_, idx) => idx !== indexToDelete);

    if (onUpdate) {
      onUpdate(updatedList);
    }

    if (!id) return;

    try {
      setLoading(prev => ({ ...prev, [`delete-${indexToDelete}`]: true }));
      await deleteOpdMedicine(id, indexToDelete);
      window.dispatchEvent(new Event('opd_info_updated'));
    } catch (error) {
      console.error("Error deleting OPD medicine:", error);
      alert("Failed to delete prescription");
      if (onUpdate) {
        onUpdate(currentList);
      }
    } finally {
      setLoading(prev => ({ ...prev, [`delete-${indexToDelete}`]: false }));
    }
  };

  const currentPrescriptions = Array.isArray(data) ? data : [];

  return (
    <div className="pb-0.5">
      {/* Add Medicine Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Prescriptions</h3>
        <div className="flex-1 flex gap-2 items-center">
          <div className="relative flex-1">
            <input
              ref={medicineInputRef}
              placeholder="Medicine name..."
              value={form.medicine_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleMedicineKeyDown}
              onBlur={() => setTimeout(() => setShowAddDropdown(false), 200)}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />
            {showAddDropdown && addResults.length > 0 && (
              <div ref={dropdownRef} className="absolute z-20 w-full md:w-[calc(400%+2.25rem)] min-w-[320px] left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {addResults.map((med, index) => (
                  <div
                    key={med.id || index}
                    onMouseDown={() => selectMedicine(med)}
                    onMouseEnter={() => setMedicineHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group ${medicineHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{med.medicine_name}</div>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="Delete suggestion"
                      onMouseDown={(e) => handleDeleteMasterSuggestion(e, med)}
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

          <div>
            <input
              ref={quantityInputRef}
              type="number"
              placeholder="Quantity"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              min="1"
            />
          </div>

          <div className="relative">
            <input
              ref={dosesInputRef}
              type="text"
              placeholder="Doses (e.g. 1-0-1, 1/2)"
              value={form.doses}
              onChange={(e) => {
                setForm({ ...form, doses: e.target.value });
                setShowDosesDropdown(true);
                setDosesHighlightIndex(-1);
              }}
              onFocus={() => setShowDosesDropdown(true)}
              onBlur={() => setTimeout(() => setShowDosesDropdown(false), 200)}
              onKeyDown={handleDosesKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            />
            {showDosesDropdown && filteredDosesOptions.length > 0 && (
              <div ref={dosesDropdownRef} className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-auto">
                {filteredDosesOptions.map((d, index) => (
                  <div
                    key={d}
                    onMouseDown={() => selectDose(d)}
                    onMouseEnter={() => setDosesHighlightIndex(index)}
                    className={`px-2.5 py-1 cursor-pointer text-xs font-medium text-gray-700 ${dosesHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    {d}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <select
              ref={intakeTypeInputRef}
              value={form.intake_type}
              onChange={(e) => setForm({ ...form, intake_type: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            >
              <option value="After Meal">After Meal</option>
              <option value="Before Meal">Before Meal</option>
              <option value="With Meal">With Meal</option>
              <option value="Anytime">Anytime</option>
            </select>
          </div>

          <button
            ref={addButtonRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleAdd()}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Medication"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added Medications Table List */}
      {currentPrescriptions.length > 0 && (
        <div className="mt-1 ml-[142px]">
          <div className="overflow-x-auto w-fit max-w-full border border-gray-200 rounded-md shadow-2xs">
            <table className="text-xs border-collapse w-auto">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-[11px] bg-gray-50/60">
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-8">#</th>
                  <th className="pl-3 pr-12 py-0.5 text-left font-bold uppercase tracking-tight min-w-[200px] whitespace-nowrap">Medicine Name</th>
                  <th className="pl-8 pr-3 py-0.5 text-center font-bold uppercase tracking-tight w-24 whitespace-nowrap">Doses</th>
                  <th className="px-3 py-0.5 text-left font-bold uppercase tracking-tight w-28 whitespace-nowrap">Intake Type</th>
                  <th className="px-3 py-0.5 text-center font-bold uppercase tracking-tight w-16 whitespace-nowrap">Qty</th>
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-14 whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {currentPrescriptions.map((item, index) => {
                  const medName = item.medicine_name || item.medicine_data?.medicine_name || item.name || "--";
                  return (
                    <tr key={index} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="px-2 py-1 text-center font-medium text-gray-400 text-xs">{index + 1}</td>
                      <td className="pl-3 pr-12 py-1 whitespace-nowrap">
                        <div className="font-semibold text-gray-800 text-xs uppercase">{medName}</div>
                      </td>
                      <td className="pl-8 pr-3 py-1 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${item.doses === 'STAT' || item.doses === 'SOS' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>{item.doses}</span>
                      </td>
                      <td className="px-3 py-1 text-xs text-gray-600 whitespace-nowrap">{item.intake_type}</td>
                      <td className="px-3 py-1 text-xs font-bold text-center text-gray-900 whitespace-nowrap">{item.quantity}</td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <button
                          type="button"
                          disabled={loading[`delete-${index}`]}
                          onClick={() => handleDelete(index)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-all active:scale-90 mx-auto flex items-center justify-center border border-transparent hover:border-red-100 disabled:opacity-50"
                          title="Remove"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}