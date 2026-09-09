import { useEffect, useState, useRef } from "react";
import { Trash2, Plus, Pill } from "lucide-react";
import { getOpdById, medicine, updateOpd, createMedicine, deleteOpdMedicine } from "../services/opd.services";

export default function OpdMedicineUpdate({ id }) {
  const [opd, setOpd] = useState({ given_medicine: [] });
  const [medicineList, setMedicineList] = useState([]);
  const [loading, setLoading] = useState({});

  const [form, setForm] = useState({
    medicine_name: "", medicine_id: null, quantity: "", doses: "", intake_type: "",
  });

  const [addResults, setAddResults] = useState([]);
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);

  const medicineInputRef = useRef(null);
  const quantityInputRef = useRef(null);
  const dosesInputRef = useRef(null);
  const intakeTypeInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const dropdownRef = useRef(null);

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

  useEffect(() => { fetchOpd(); fetchMedicine(); }, [id]);

  const fetchOpd = async () => {
    try {
      const res = await getOpdById(id);
      const opdData = Array.isArray(res.data) ? res.data[0] : res.data;
      const transformedMedicine = (opdData?.given_medicine || []).map((item, index) => {
        const rawMedData = item.medicine_data;
        const extractedId = typeof rawMedData === "object" && rawMedData !== null ? rawMedData.id : rawMedData;
        const extractedName = typeof rawMedData === "object" && rawMedData !== null ? rawMedData.medicine_name : null;
        const med = medicineList.find(m => m.id === extractedId || m.id === Number(extractedId));
        return {
          index, medicine_id: extractedId || med?.id,
          medicine_name: extractedName || med?.medicine_name || item.medicine_name || "",
          quantity: item.quantity, doses: item.doses, intake_type: item.intake_type,
        };
      });
      setOpd({ ...opdData, given_medicine: transformedMedicine });
    } catch (error) { console.error("Error fetching OPD:", error); }
  };

  const fetchMedicine = async () => {
    try {
      const res = await medicine("All");
      let data = Array.isArray(res) ? res : (Array.isArray(res.results) ? res.results : res.data || []);
      setMedicineList(data);
      if (opd.given_medicine && opd.given_medicine.length > 0) fetchOpd();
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
    setForm({ medicine_name: med.medicine_name, medicine_id: med.id, quantity: med.quantity || "", doses: med.dosage || "", intake_type: med.meal_time || "" });
    setShowAddDropdown(false);
    setTimeout(() => quantityInputRef.current?.focus(), 100);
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
    if (e.key === 'ArrowDown') { e.preventDefault(); setMedicineHighlightIndex(prev => prev < addResults.length - 1 ? prev + 1 : prev); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setMedicineHighlightIndex(prev => prev > 0 ? prev - 1 : 0); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (showAddDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < addResults.length) {
        const med = addResults[medicineHighlightIndex];
        const newForm = { medicine_name: med.medicine_name, medicine_id: med.id, quantity: med.quantity || "10", doses: med.dosage || "1-0-1", intake_type: med.meal_time || "After Meal" };
        setForm(newForm);
        setShowAddDropdown(false);
        handleAdd(newForm);
      } else if (form.medicine_name.trim() && form.quantity && form.doses && form.intake_type) {
        handleAdd();
      } else { quantityInputRef.current?.focus(); }
    }
  };

  const handleKeyDown = (e, nextField) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      switch (nextField) {
        case 'quantity': quantityInputRef.current?.focus(); break;
        case 'doses': dosesInputRef.current?.focus(); break;
        case 'intake_type': intakeTypeInputRef.current?.focus(); break;
        case 'add': addButtonRef.current?.click(); break;
        default: medicineInputRef.current?.focus();
      }
    }
  };

  const handleAdd = async (overrideForm = null) => {
    const currentForm = (overrideForm && overrideForm.medicine_name) ? overrideForm : form;
    if (!currentForm.medicine_name.trim() || !currentForm.quantity || !currentForm.doses || !currentForm.intake_type) {
      if (!overrideForm) alert("Please fill all fields: Medicine, Quantity, Doses, and Intake Type");
      return;
    }
    try {
      setLoading({ add: true });
      const result = await findOrCreateMedicine(currentForm.medicine_name, currentForm.quantity, currentForm.doses, currentForm.intake_type);
      await updateOpd(id, { given_medicine: [{ medicine_data: result.id, quantity: currentForm.quantity, doses: currentForm.doses, intake_type: currentForm.intake_type }] });
      setForm({ medicine_name: "", medicine_id: null, quantity: "", doses: "", intake_type: "" });
      setAddResults([]);
      setShowAddDropdown(false);
      await fetchOpd();
      window.dispatchEvent(new Event('opd_info_updated'));
      medicineInputRef.current?.focus();
    } catch (error) {
      console.error("Error adding medicine:", error);
      alert("Failed to add medicine");
    } finally { setLoading({ add: false }); }
  };

  const handleDelete = async (index) => {
    try {
      setLoading({ [index]: true });
      await deleteOpdMedicine(id, index);
      await fetchOpd();
      window.dispatchEvent(new Event('opd_info_updated'));
    } catch (error) {
      console.error("Error deleting medicine:", error);
      alert("Failed to delete medicine");
    } finally { setLoading({ [index]: false }); }
  };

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
              <div ref={dropdownRef} className="absolute z-20 w-full md:w-[calc(400%+2.25rem)] mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                {addResults.map((med, index) => (
                  <div
                    key={med.id}
                    onMouseDown={() => selectMedicine(med)}
                    onMouseEnter={() => setMedicineHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer ${medicineHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px]">{med.medicine_name}</div>
                    {(med.dosage || med.meal_time || med.quantity) && (
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        {med.dosage && <span>Dosage: {med.dosage}</span>}
                        {med.meal_time && <span> • {med.meal_time}</span>}
                        {med.quantity && <span> • Qty: {med.quantity}</span>}
                      </div>
                    )}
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
              onKeyDown={(e) => handleKeyDown(e, 'doses')}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              min="1"
            />
          </div>

          <div>
            <select
              ref={dosesInputRef}
              value={form.doses}
              onChange={(e) => setForm({ ...form, doses: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e, 'intake_type')}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
            >
              <option value="" disabled>Select dosage</option>
              {["1-1-0", "1-1-1", "1-0-1", "0-1-1", "0-0-1", "0-1-0", "1-0-0", "SOS", "STAT", "PRN", "HS", "AC", "PC", "BID", "TID", "QID", "QD", "BBF", "BD"].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              ref={intakeTypeInputRef}
              value={form.intake_type}
              onChange={(e) => setForm({ ...form, intake_type: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e, 'add')}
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
      {opd.given_medicine.length > 0 && (
        <div className="mt-1 ml-[142px]">
          <div className="overflow-x-auto border border-gray-200 rounded-md shadow-2xs">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-[11px] bg-gray-50/60">
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-8">#</th>
                  <th className="px-2 py-0.5 text-left font-bold uppercase tracking-tight">Medicine Name</th>
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-24">Doses</th>
                  <th className="px-2 py-0.5 text-left font-bold uppercase tracking-tight w-28">Intake Type</th>
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-16">Qty</th>
                  <th className="px-2 py-0.5 text-right font-bold uppercase tracking-tight w-16">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {opd.given_medicine.map((item, index) => (
                  <tr key={item.index || index} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors">
                    <td className="px-2 py-1 text-center font-medium text-gray-400 text-xs">{index + 1}</td>
                    <td className="px-2 py-1"><div className="font-semibold text-gray-800 text-xs uppercase">{item.medicine_name}</div></td>
                    <td className="px-2 py-1 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${item.doses === 'STAT' || item.doses === 'SOS' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>{item.doses}</span>
                    </td>
                    <td className="px-2 py-1 text-xs text-gray-600">{item.intake_type}</td>
                    <td className="px-2 py-1 text-xs font-bold text-center text-gray-900">{item.quantity}</td>
                    <td className="px-2 py-1 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.index)}
                        disabled={loading[item.index]}
                        className="p-1 text-red-500 hover:bg-red-50 rounded transition-all active:scale-90 ml-auto flex items-center justify-center border border-transparent hover:border-red-100"
                        title="Remove"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}