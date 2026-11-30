// components/opd/MedicationsForm.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { medicine, createMedicine } from '../../services/opd.services';

const MedicationsForm = ({ control, watch, setValue }) => {
  const medications = watch('given_medicine') || [];
  const [medicineList, setMedicineList] = useState([]);
  const [loading, setLoading] = useState(true);

  const dosageOptions = [
    { value: '1-0-0', label: '1-0-0' },
    { value: '0-1-0', label: '0-1-0' },
    { value: '0-0-1', label: '0-0-1' },
    { value: '1-0-1', label: '1-0-1' },
    { value: '1-1-1', label: '1-1-1' },
    { value: '1/2-0-0', label: '1/2-0-0' },
    { value: '0-1/2-0', label: '0-1/2-0' },
    { value: '0-0-1/2', label: '0-0-1/2' },
    { value: '1/2-0-1/2', label: '1/2-0-1/2' },
    { value: '0-1-1', label: '0-1-1' },
    { value: '1-1-0', label: '1-1-0' },
    { value: '1/2', label: '1/2' },
    { value: '1/2-1/2-1/2', label: '1/2-1/2-1/2' },
    { value: 'AC', label: 'AC' },
    { value: 'BBF', label: 'BBF' },
    { value: 'BD', label: 'BD' },
    { value: 'BID', label: 'BID' },
    { value: 'Custom', label: 'Custom' },
    { value: 'HS', label: 'HS' },
    { value: 'PC', label: 'PC' },
    { value: 'PRN', label: 'PRN' },
    { value: 'QD', label: 'QD' },
    { value: 'QID', label: 'QID' },
    { value: 'SOS', label: 'SOS' },
    { value: 'STAT', label: 'STAT' },
    { value: 'TID', label: 'TID' },
  ];

  // State for the add form
  const [addForm, setAddForm] = useState({
    medicine_name: '',
    medicine_id: null,
    quantity: '',
    doses: '',
    intake_type: 'After Meal'
  });

  const [searchResults, setSearchResults] = useState([]);
  const [showMedicineDropdown, setShowMedicineDropdown] = useState(false);
  const [showDosageDropdown, setShowDosageDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);
  const [dosageHighlightIndex, setDosageHighlightIndex] = useState(-1);

  const medicineInputRef = useRef(null);
  const quantityInputRef = useRef(null);
  const dosageInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const isAddingRef = useRef(false);

  // Auto-scroll the active option into view during keyboard navigation
  useEffect(() => {
    if (showMedicineDropdown && medicineHighlightIndex >= 0 && dropdownRef.current) {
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
  }, [medicineHighlightIndex, showMedicineDropdown]);

  useEffect(() => {
    fetchMedicineList();
  }, []);

  const fetchMedicineList = async () => {
    try {
      setLoading(true);
      const res = await medicine("All");
      let data = [];
      if (Array.isArray(res)) data = res;
      else if (Array.isArray(res?.data)) data = res.data;
      else if (Array.isArray(res?.results)) data = res.results;

      setMedicineList(data);
    } catch (error) {
      console.error('Error fetching medicines:', error);
      setMedicineList([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle medicine search in add form
  const handleMedicineSearch = (value) => {
    setAddForm(prev => ({
      ...prev,
      medicine_name: value,
      medicine_id: null
    }));
    setMedicineHighlightIndex(-1);

    if (value.trim()) {
      const searchTerm = value.toLowerCase();
      const filtered = medicineList
        .filter(m => (m?.medicine_name || '').toLowerCase().includes(searchTerm))
        .slice(0, 50);
      setSearchResults(filtered);
      setShowMedicineDropdown(true);
    } else {
      setSearchResults([]);
      setShowMedicineDropdown(false);
    }
  };

  // Select medicine from dropdown
  const selectMedicine = (medicineItem) => {
    setAddForm(prev => ({
      ...prev,
      medicine_name: medicineItem.medicine_name,
      medicine_id: medicineItem.id,
      doses: medicineItem.dosage || '', // Auto-fill dosage from medicine data
      quantity: medicineItem.quantity || '' // Auto-fill quantity from medicine data
    }));
    setShowMedicineDropdown(false);

    // Auto shift focus to quantity field and select its value
    setTimeout(() => {
      if (quantityInputRef.current) {
        quantityInputRef.current.focus();
        quantityInputRef.current.select?.();
      }
    }, 50);
  };

  // Create new medicine if doesn't exist
  const createNewMedicine = async (name) => {
    try {
      const payload = {
        medicine_name: name,
        dosage: addForm.doses || '', // Include dosage if available
        quantity: addForm.quantity || '' // Include quantity if available
      };
      const response = await createMedicine(payload);
      const created = response?.data || response;
      setMedicineList(prev => [...prev, created]);
      return created.id;
    } catch (error) {
      console.error('Error creating medicine:', error);
      throw error;
    }
  };

  // Add new medicine to the list
  const addMedication = async () => {
    if (!addForm.medicine_name.trim()) {
      alert('Please enter medicine name');
      medicineInputRef.current?.focus();
      return;
    }

    if (!addForm.quantity.toString().trim()) {
      alert('Please enter quantity');
      quantityInputRef.current?.focus();
      return;
    }

    if (!addForm.doses.trim()) {
      alert('Please select dosage');
      dosageInputRef.current?.focus();
      return;
    }

    let medicineId = addForm.medicine_id;

    // If no ID selected, check if it exists or create new
    if (!medicineId) {
      const existing = medicineList.find(
        m => (m?.medicine_name || '').toLowerCase() === addForm.medicine_name.toLowerCase()
      );

      if (existing) {
        medicineId = existing.id;
      } else {
        try {
          medicineId = await createNewMedicine(addForm.medicine_name);
        } catch (error) {
          alert('Failed to create new medicine');
          return;
        }
      }
    }

    // Add to form data
    const newMedication = {
      medicine_data: medicineId,
      name: addForm.medicine_name,
      quantity: parseInt(addForm.quantity) || 0,
      doses: addForm.doses,
      intake_type: addForm.intake_type
    };

    isAddingRef.current = true;
    setValue('given_medicine', [...medications, newMedication]);

    // Reset add form
    setAddForm({
      medicine_name: '',
      medicine_id: null,
      quantity: '',
      doses: '',
      intake_type: 'After Meal'
    });
    setShowMedicineDropdown(false);
    setShowDosageDropdown(false);
    setSearchResults([]);
    setMedicineHighlightIndex(-1);
    setDosageHighlightIndex(-1);

    if (medicineInputRef.current) {
      medicineInputRef.current.value = '';
    }
    if (quantityInputRef.current) {
      quantityInputRef.current.value = '';
    }
    if (dosageInputRef.current) {
      dosageInputRef.current.value = '';
    }

    // Refocus back to medicine name input after state flush
    setTimeout(() => {
      isAddingRef.current = false;
      if (medicineInputRef.current) {
        medicineInputRef.current.value = '';
        medicineInputRef.current.focus();
      }
    }, 50);
  };

  // Handle Keyboard Navigation for Medicine
  const handleMedicineKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showMedicineDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < searchResults.length) {
        selectMedicine(searchResults[medicineHighlightIndex]);
      } else if (showMedicineDropdown && medicineHighlightIndex === -1 && searchResults.length > 0) {
        selectMedicine(searchResults[0]);
      } else if (showMedicineDropdown && medicineHighlightIndex === searchResults.length) {
        setShowMedicineDropdown(false);
      } else {
        addMedication();
      }
    }
  };

  // Handle Keyboard Navigation for Dosage
  const handleDosageKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDosageHighlightIndex(prev => prev < dosageOptions.length - 1 ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDosageHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDosageDropdown && dosageHighlightIndex >= 0 && dosageHighlightIndex < dosageOptions.length) {
        setAddForm(prev => ({ ...prev, doses: dosageOptions[dosageHighlightIndex].value }));
        setShowDosageDropdown(false);
      } else {
        addMedication();
      }
    }
  };

  // Handle Enter key press in other inputs
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addMedication();
    }
  };

  // Remove medication from list
  const removeMedication = (index) => {
    setValue('given_medicine', medications.filter((_, i) => i !== index));
  };

  // Format medicine display name
  const formatMedicineName = (medicineItem) => {
    if (!medicineItem) return '';

    let displayName = medicineItem.medicine_name || '';

    // Add brand name if available
    if (medicineItem.brand_name) {
      displayName += ` (${medicineItem.brand_name})`;
    }

    // Add composition if available
    if (medicineItem.composition) {
      displayName += ` - ${medicineItem.composition}`;
    }

    return displayName;
  };

  return (
    <div className="pb-0.5">
      {/* Add Medication Form - Inline title + fields */}
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">RX:</h3>
        <div className="flex-1 flex gap-2 items-center">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-2">
            {/* Medicine Input */}
            <div className="relative">
              <input
                ref={medicineInputRef}
                type="text"
                placeholder="Type medicine name"
                value={addForm.medicine_name}
                onChange={(e) => handleMedicineSearch(e.target.value)}
                onFocus={() => {
                  if (isAddingRef.current) return;
                  if (addForm.medicine_name && addForm.medicine_name.trim()) {
                    const searchTerm = addForm.medicine_name.toLowerCase();
                    const filtered = medicineList
                      .filter(m => (m?.medicine_name || '').toLowerCase().includes(searchTerm))
                      .slice(0, 50);
                    setSearchResults(filtered);
                    setShowMedicineDropdown(true);
                  }
                }}
                onBlur={() => setTimeout(() => setShowMedicineDropdown(false), 200)}
                onKeyDown={handleMedicineKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showMedicineDropdown && searchResults.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-20 w-full md:w-[calc(400%+2.25rem)] min-w-[320px] left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto"
                >
                  {searchResults.map((m, index) => (
                    <div
                      key={m.id}
                      onMouseDown={() => selectMedicine(m)}
                      onMouseEnter={() => setMedicineHighlightIndex(index)}
                      className={`px-2 py-1 cursor-pointer ${medicineHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                    >
                      <div className="font-medium text-[11px]">{m.medicine_name}</div>
                    </div>
                  ))}
                  <div
                    onMouseDown={() => setShowMedicineDropdown(false)}
                    onMouseEnter={() => setMedicineHighlightIndex(searchResults.length)}
                    className={`px-2 py-1 cursor-pointer border-t border-gray-100 ${medicineHighlightIndex === searchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                  >
                    <div className="font-medium text-[11px] text-emerald-600">
                      Or create new: "{addForm.medicine_name}"
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Input */}
            <div>
              <input
                ref={quantityInputRef}
                type="number"
                placeholder="Quantity"
                value={addForm.quantity}
                onChange={(e) => setAddForm(prev => ({
                  ...prev,
                  quantity: e.target.value
                }))}
                onFocus={(e) => e.target.select?.()}
                onKeyDown={handleKeyPress}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />
            </div>

            {/* Dosage Input with Dropdown */}
            <div className="relative">
              <input
                ref={dosageInputRef}
                type="text"
                placeholder="Select dosage"
                value={addForm.doses}
                onChange={(e) => {
                  setAddForm(prev => ({ ...prev, doses: e.target.value }));
                  setShowDosageDropdown(true);
                }}
                onFocus={() => {
                  setShowDosageDropdown(true);
                  setDosageHighlightIndex(-1);
                }}
                onBlur={() => setTimeout(() => setShowDosageDropdown(false), 200)}
                onKeyDown={handleDosageKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showDosageDropdown && (
                <div className="absolute z-20 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                  {dosageOptions.map((option, index) => (
                    <div
                      key={option.value}
                      onMouseDown={() => {
                        setAddForm(prev => ({ ...prev, doses: option.value }));
                        setShowDosageDropdown(false);
                      }}
                      onMouseEnter={() => setDosageHighlightIndex(index)}
                      className={`px-3 py-1.5 cursor-pointer border-b border-gray-100 ${dosageHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                    >
                      <div className="font-medium text-xs">{option.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Intake Type Dropdown */}
            <div>
              <select
                value={addForm.intake_type}
                onChange={(e) => setAddForm(prev => ({
                  ...prev,
                  intake_type: e.target.value
                }))}
                onKeyDown={handleKeyPress}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              >
                <option value="After Meal">After Meal</option>
                <option value="Before Meal">Before Meal</option>
                <option value="With Meal">With Meal</option>
              </select>
            </div>
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={addMedication}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Medication"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added Medications List - Table Format */}
      {medications.length > 0 && (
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
                {medications.map((item, index) => {
                  const medicineItem = medicineList.find(m => m.id === item.medicine_data);
                  const medicineName = item.name || formatMedicineName(medicineItem) || 'Unknown';

                  return (
                    <tr key={index} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="px-2 py-1 text-center font-medium text-gray-400 text-xs">
                        {index + 1}
                      </td>
                      <td className="pl-3 pr-12 py-1 whitespace-nowrap">
                        <div className="font-semibold text-gray-800 text-xs uppercase">{medicineName}</div>
                      </td>
                      <td className="pl-8 pr-3 py-1 text-center whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${item.doses === 'STAT' || item.doses === 'SOS' ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                          {item.doses}
                        </span>
                      </td>
                      <td className="px-3 py-1 text-xs text-gray-600 whitespace-nowrap">
                        {item.intake_type}
                      </td>
                      <td className="px-3 py-1 text-xs font-bold text-center text-gray-900 whitespace-nowrap">
                        {item.quantity}
                      </td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        {/* Hidden fields – REQUIRED for form submit */}
                        <div className="hidden">
                          <Controller
                            name={`given_medicine.${index}.medicine_data`}
                            control={control}
                            render={({ field }) => <input type="hidden" {...field} />}
                          />
                          <Controller
                            name={`given_medicine.${index}.name`}
                            control={control}
                            render={({ field }) => <input type="hidden" {...field} />}
                          />
                          <Controller
                            name={`given_medicine.${index}.quantity`}
                            control={control}
                            render={({ field }) => <input type="hidden" {...field} />}
                          />
                          <Controller
                            name={`given_medicine.${index}.doses`}
                            control={control}
                            render={({ field }) => <input type="hidden" {...field} />}
                          />
                          <Controller
                            name={`given_medicine.${index}.intake_type`}
                            control={control}
                            render={({ field }) => <input type="hidden" {...field} />}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeMedication(index)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-all active:scale-90 ml-auto flex items-center justify-center border border-transparent hover:border-red-100"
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
};

export default MedicationsForm;