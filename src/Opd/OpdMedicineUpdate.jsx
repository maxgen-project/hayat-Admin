import { useEffect, useState, useRef } from "react";
import { Trash2, Plus } from "lucide-react";
import { getOpdById, medicine, updateOpd, createMedicine, deleteOpdMedicine, updateOpdMedicine } from "../services/opd.services";

export default function OpdMedicineUpdate({ id }) {
  const [opd, setOpd] = useState({ given_medicine: [] });
  const [medicineList, setMedicineList] = useState([]);
  const [loading, setLoading] = useState({});

  // ADD FORM
  const [form, setForm] = useState({
    medicine_name: "",
    medicine_id: null,
    quantity: "",
    doses: "",
    intake_type: "",
  });

  const [addResults, setAddResults] = useState([]);
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);

  // Refs for input fields
  const medicineInputRef = useRef(null);
  const quantityInputRef = useRef(null);
  const dosesInputRef = useRef(null);
  const intakeTypeInputRef = useRef(null);
  const addButtonRef = useRef(null);
  const dropdownRef = useRef(null);

  // Auto-scroll the active option into view during keyboard navigation
  useEffect(() => {
    if (showAddDropdown && medicineHighlightIndex >= 0 && dropdownRef.current) {
      const container = dropdownRef.current;
      const activeItem = container.children[medicineHighlightIndex];

      if (activeItem) {
        const itemTop = activeItem.offsetTop;
        const itemBottom = itemTop + activeItem.offsetHeight;
        const containerTop = container.scrollTop;
        const containerBottom = containerTop + container.clientHeight;

        if (itemTop < containerTop) {
          container.scrollTop = itemTop;
        } else if (itemBottom > containerBottom) {
          container.scrollTop = itemBottom - container.clientHeight;
        }
      }
    }
  }, [medicineHighlightIndex, showAddDropdown]);

  useEffect(() => {
    fetchOpd();
    fetchMedicine();
  }, [id]);

  // 🔹 FETCH OPD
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
          index: index,
          medicine_id: extractedId || med?.id,
          medicine_name: extractedName || med?.medicine_name || item.medicine_name || "",
          quantity: item.quantity,
          doses: item.doses,
          intake_type: item.intake_type,
        };
      });

      setOpd({
        ...opdData,
        given_medicine: transformedMedicine,
      });
    } catch (error) {
      console.error("Error fetching OPD:", error);
    }
  };

  // 🔹 FETCH MASTER MEDICINE
  const fetchMedicine = async () => {
    try {
      const res = await medicine("All");
      let data = [];

      if (Array.isArray(res)) {
        data = res;
      } else if (Array.isArray(res.results)) {
        data = res.results;
      } else if (Array.isArray(res.data)) {
        data = res.data;
      }


      setMedicineList(data);

      if (opd.given_medicine && opd.given_medicine.length > 0) {
        fetchOpd();
      }
    } catch (error) {
      console.error("Error fetching medicine:", error);
      setMedicineList([]);
    }
  };

  const handleSearchInput = (value) => {
    setForm({ ...form, medicine_name: value });
    setMedicineHighlightIndex(-1);

    if (value.trim()) {
      const filtered = medicineList.filter(m =>
        m.medicine_name?.toLowerCase().includes(value.toLowerCase())
      );
      setAddResults(filtered);
      setShowAddDropdown(true);
    } else {
      setAddResults([]);
      setShowAddDropdown(false);
    }
  };

  const selectMedicine = (med) => {
    setForm({
      medicine_name: med.medicine_name,
      medicine_id: med.id,
      quantity: med.quantity || "",
      doses: med.dosage || "",
      intake_type: med.meal_time || ""
    });
    setShowAddDropdown(false);

    setTimeout(() => {
      quantityInputRef.current?.focus();
    }, 100);
  };

  const findOrCreateMedicine = async (name, quantity, doses, intake_type) => {
    const existing = medicineList.find(
      m => m.medicine_name?.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
      return { id: existing.id, medicine_name: existing.medicine_name, isNew: false };
    }

    try {
      const newMedicine = await createMedicine({
        medicine_name: name,
        dosage: doses || "1-0-1",
        meal_time: intake_type || "After Meal",
        quantity: quantity || "10"
      });
      const createdMedicine = newMedicine.data || newMedicine;
      setMedicineList(prev => [...prev, createdMedicine]);
      return { id: createdMedicine.id, medicine_name: createdMedicine.medicine_name, isNew: true };
    } catch (error) {
      console.error("Error creating medicine:", error);
      throw error;
    }
  };

  const handleMedicineKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => prev < addResults.length - 1 ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showAddDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < addResults.length) {
        const med = addResults[medicineHighlightIndex];
        const newForm = {
          medicine_name: med.medicine_name,
          medicine_id: med.id,
          quantity: med.quantity || "10",
          doses: med.dosage || "1-0-1",
          intake_type: med.meal_time || "After Meal"
        };
        setForm(newForm);
        setShowAddDropdown(false);
        handleAdd(newForm);
      } else if (form.medicine_name.trim() && form.quantity && form.doses && form.intake_type) {
        handleAdd();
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
      const newEntry = {
        medicine_data: result.id,
        quantity: currentForm.quantity,
        doses: currentForm.doses,
        intake_type: currentForm.intake_type
      };

      await updateOpd(id, {
        given_medicine: [newEntry],
      });

      setForm({ medicine_name: "", medicine_id: null, quantity: "", doses: "", intake_type: "" });
      setAddResults([]);
      setShowAddDropdown(false);
      await fetchOpd();
      window.dispatchEvent(new Event('opd_info_updated'));
      medicineInputRef.current?.focus();
    } catch (error) {
      console.error("Error adding medicine:", error);
      alert("Failed to add medicine");
    } finally {
      setLoading({ add: false });
    }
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
    } finally {
      setLoading({ [index]: false });
    }
  };

  return (
    <div className='px-[24px]'>
      {/* ADD MEDICATION FORM - inline title + fields */}
      <div className="flex items-start gap-4 mb-4">
        <h3 className="text-lg font-bold text-gray-800 whitespace-nowrap pt-2 min-w-[140px]">RX:</h3>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-3">
          {/* Medicine Input */}
          <div className="relative">
            <input
              ref={medicineInputRef}
              placeholder="Type medicine name"
              value={form.medicine_name}
              onChange={(e) => handleSearchInput(e.target.value)}
              onKeyDown={handleMedicineKeyDown}
              onBlur={() => setTimeout(() => setShowAddDropdown(false), 200)}
              className="w-full px-3 py-2.5 border rounded-md text-sm"
            />
            {showAddDropdown && addResults.length > 0 && (
              <div
                ref={dropdownRef}
                className="absolute z-20 w-full md:w-[calc(500%+3rem)] mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto"
              >
                {addResults.map((med, index) => (
                  <div
                    key={med.id}
                    onMouseDown={() => selectMedicine(med)}
                    onMouseEnter={() => setMedicineHighlightIndex(index)}
                    className={`px-3 py-1 cursor-pointer border-b ${medicineHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-sm leading-tight">{med.medicine_name}</div>
                    {(med.dosage || med.meal_time || med.quantity) && (
                      <div className="text-xs text-gray-500 leading-tight">
                        {med.dosage && <span>Dose: {med.dosage}</span>}
                        {med.meal_time && <span> • {med.meal_time}</span>}
                        {med.quantity && <span> • Qty: {med.quantity}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quantity Input */}
          <div>
            <input
              ref={quantityInputRef}
              type="number"
              placeholder="Quantity"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e, 'doses')}
              className="w-full px-3 py-2.5 border rounded-md text-sm"
              min="1"
            />
          </div>

          {/* Doses Select */}
          <div>
            <select
              ref={dosesInputRef}
              value={form.doses}
              onChange={(e) => setForm({ ...form, doses: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e, 'intake_type')}
              className="w-full px-3 py-2.5 border rounded-md text-sm"
            >
              <option value="" disabled>Select dosage</option>
              {["1-1-0", "1-1-1", "1-0-1", "0-1-1", "0-0-1", "0-1-0", "1-0-0", "SOS", "STAT", "PRN", "HS", "AC", "PC", "BID", "TID", "QID", "QD", "BBF", "BD"].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Intake Type Select */}
          <div>
            <select
              ref={intakeTypeInputRef}
              value={form.intake_type}
              onChange={(e) => setForm({ ...form, intake_type: e.target.value })}
              onKeyDown={(e) => handleKeyDown(e, 'add')}
              className="w-full px-3 py-2.5 border rounded-md text-sm"
            >
              <option value="" disabled>Type</option>
              {["Before Meal", "After Meal", "With Meal", "Anytime"].map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* Add Button */}
          <button
            ref={addButtonRef}
            type="button"
            onClick={() => handleAdd()}
            disabled={loading.add}
            className="bg-blue-600 text-white rounded-md px-4 py-2.5 hover:bg-blue-700 text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading.add ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <>
                <Plus size={16} />
                Add Medication
              </>
            )}
          </button>
        </div>
      </div>

      {/* DATA TABLE - only added medicines */}
      <div className="mt-6">
        {opd.given_medicine.length === 0 ? (
          <div className="text-center py-10 bg-gray-50/50 border border-dashed rounded-xl">
            <p className="text-gray-400 italic text-sm">No medicines added yet. Use the form above to prescribe.</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-100 rounded-xl shadow-sm">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-3 py-2 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest w-12 text-center">#</th>
                  <th className="px-3 py-2 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest">Medicine Name</th>
                  <th className="px-3 py-2 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest w-28 text-center">Doses</th>
                  <th className="px-3 py-2 text-left text-[11px] font-black text-gray-400 uppercase tracking-widest w-36">Intake Type</th>
                  <th className="px-3 py-2 text-center text-[11px] font-black text-gray-400 uppercase tracking-widest w-20">Qty</th>
                  <th className="px-3 py-2 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest w-20">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {opd.given_medicine.map((item, index) => (
                  <tr key={item.index || index} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-3 py-1.5 text-xs font-bold text-gray-400 text-center">
                      {index + 1}
                    </td>
                    <td className="px-3 py-1.5">
                      <div className="font-bold text-gray-800 text-sm leading-tight uppercase">{item.medicine_name}</div>
                    </td>
                    <td className="px-3 py-1.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase ${item.doses === 'STAT' || item.doses === 'SOS' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                        {item.doses}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-[12px] font-semibold text-gray-500">
                      {item.intake_type}
                    </td>
                    <td className="px-3 py-1.5 text-sm font-black text-center text-gray-900">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        onClick={() => handleDelete(item.index)}
                        disabled={loading[item.index]}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-all active:scale-90 ml-auto flex items-center justify-center border border-transparent hover:border-red-100 disabled:opacity-50"
                        title="Delete medicine"
                      >
                        {loading[item.index] ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}