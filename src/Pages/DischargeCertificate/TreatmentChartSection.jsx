import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { format12Hour } from './DateTime12Picker';
import { medicine, deleteMasterMedicine } from '../../services/ipd.services';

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
  { value: 'STAT', label: 'STAT' },
  { value: 'SOS', label: 'SOS' },
  { value: 'BD', label: 'BD' },
  { value: 'TID', label: 'TID' },
  { value: 'QID', label: 'QID' },
];

const TreatmentChartSection = ({
  treatmentForm,
  handleTreatmentChange,
  medicines = [],
  setMedicines,
  formData,
  handleAddTreatment,
  handleRemoveItem,
  handleCreateNewMedicine,
  handleDeleteMedicineSuggestion
}) => {
  const [internalMedicines, setInternalMedicines] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [showMedicineDropdown, setShowMedicineDropdown] = useState(false);
  const [showDosageDropdown, setShowDosageDropdown] = useState(false);
  const [medicineHighlightIndex, setMedicineHighlightIndex] = useState(-1);
  const [dosageHighlightIndex, setDosageHighlightIndex] = useState(-1);

  const medicineInputRef = useRef(null);
  const dosageInputRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (Array.isArray(medicines) && medicines.length > 0) {
      setInternalMedicines(medicines);
    } else {
      loadMedicines();
    }
  }, [medicines]);

  const loadMedicines = async () => {
    try {
      const res = await medicine("All");
      const list = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : (Array.isArray(res?.results) ? res.results : []));
      if (Array.isArray(list) && list.length > 0) {
        const mapped = list.map(item => ({
          id: item.id,
          name: item.medicine_name || item.name,
          medicine_name: item.medicine_name || item.name,
          label: item.medicine_name || item.name,
          dosage: item.dosage,
          meal_time: item.meal_time,
          quantity: item.quantity
        }));
        setInternalMedicines(mapped);
        if (typeof setMedicines === 'function') {
          setMedicines(mapped);
        }
      }
    } catch (err) {
      console.error("Error loading medicines in TreatmentChartSection:", err);
    }
  };

  const activeMedicines = (medicines && medicines.length > 0) ? medicines : internalMedicines;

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

  const handleMedicineSearch = (value) => {
    handleTreatmentChange('medicine_name', value);
    handleTreatmentChange('medicine_id', '');
    setMedicineHighlightIndex(-1);

    if (value && value.trim()) {
      const searchTerm = value.toLowerCase().trim();
      const filtered = activeMedicines.filter(m =>
        (m?.medicine_name || m?.name || '').toLowerCase().includes(searchTerm)
      );
      setSearchResults(filtered);
      setShowMedicineDropdown(true);
    } else {
      setSearchResults(activeMedicines);
      setShowMedicineDropdown(true);
    }
  };

  const selectMedicine = (medicineItem) => {
    const medName = medicineItem.medicine_name || medicineItem.name || '';
    handleTreatmentChange('medicine_id', medicineItem.id);
    handleTreatmentChange('medicine_name', medName);
    if (medicineItem.dosage) {
      handleTreatmentChange('dosage', medicineItem.dosage);
    }
    if (medicineItem.quantity && !treatmentForm.quantity) {
      handleTreatmentChange('quantity', medicineItem.quantity);
    }
    setShowMedicineDropdown(false);
    setMedicineHighlightIndex(-1);

    setTimeout(() => {
      dosageInputRef.current?.focus();
    }, 50);
  };

  const handleDeleteMasterSuggestion = async (e, med) => {
    e.stopPropagation();
    e.preventDefault();

    const name = med.medicine_name || med.name;
    if (!window.confirm(`Are you sure you want to delete "${name}" from suggestions?`)) {
      return;
    }

    try {
      if (med.id) {
        await deleteMasterMedicine(med.id);
      }
      setSearchResults(prev => prev.filter(m => m.id !== med.id && (m.medicine_name || m.name) !== name));
      setInternalMedicines(prev => prev.filter(m => m.id !== med.id && (m.medicine_name || m.name) !== name));
      if (typeof handleDeleteMedicineSuggestion === 'function') {
        handleDeleteMedicineSuggestion(med);
      }
    } catch (error) {
      console.error("Error deleting medicine suggestion:", error);
      alert("Failed to delete medicine suggestion.");
    }
  };

  const addTreatment = async () => {
    if (!treatmentForm.medicine_name?.trim()) {
      medicineInputRef.current?.focus();
      return;
    }
    if (!treatmentForm.dosage?.trim()) {
      dosageInputRef.current?.focus();
      return;
    }

    await handleAddTreatment();
    setShowMedicineDropdown(false);
    setShowDosageDropdown(false);
    setSearchResults([]);
    setMedicineHighlightIndex(-1);

    setTimeout(() => {
      medicineInputRef.current?.focus();
    }, 50);
  };

  const handleMedicineKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!showMedicineDropdown && searchResults.length > 0) {
        setShowMedicineDropdown(true);
      }
      setMedicineHighlightIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setMedicineHighlightIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Escape') {
      setShowMedicineDropdown(false);
      setMedicineHighlightIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showMedicineDropdown && medicineHighlightIndex >= 0 && medicineHighlightIndex < searchResults.length) {
        selectMedicine(searchResults[medicineHighlightIndex]);
      } else if (showMedicineDropdown && searchResults.length > 0) {
        selectMedicine(searchResults[0]);
      } else if (treatmentForm.medicine_name?.trim()) {
        setShowMedicineDropdown(false);
        setMedicineHighlightIndex(-1);
        setTimeout(() => {
          dosageInputRef.current?.focus();
        }, 50);
      } else {
        dosageInputRef.current?.focus();
      }
    }
  };

  const handleDosageKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDosageHighlightIndex(prev => (prev < dosageOptions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDosageHighlightIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDosageDropdown && dosageHighlightIndex >= 0 && dosageHighlightIndex < dosageOptions.length) {
        handleTreatmentChange('dosage', dosageOptions[dosageHighlightIndex].value);
        setShowDosageDropdown(false);
      } else {
        addTreatment();
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTreatment();
    }
  };

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Treatment Given</h3>
        <div className="flex-1 flex gap-2 items-center">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
            {/* Medicine Input */}
            <div className="relative">
              <input
                ref={medicineInputRef}
                type="text"
                placeholder="Medicine name"
                value={treatmentForm.medicine_name || ''}
                onChange={(e) => handleMedicineSearch(e.target.value)}
                onFocus={() => {
                  const term = (treatmentForm.medicine_name || '').toLowerCase().trim();
                  if (term) {
                    const filtered = activeMedicines.filter(m =>
                      (m?.medicine_name || m?.name || '').toLowerCase().includes(term)
                    );
                    setSearchResults(filtered);
                  } else {
                    setSearchResults(activeMedicines);
                  }
                  setShowMedicineDropdown(true);
                }}
                onBlur={() => setTimeout(() => setShowMedicineDropdown(false), 200)}
                onKeyDown={handleMedicineKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
              />

              {showMedicineDropdown && searchResults.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="absolute z-30 w-full md:w-[calc(300%+1.5rem)] min-w-[320px] left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto"
                >
                  {searchResults.map((m, index) => (
                    <div
                      key={m.id || index}
                      onMouseDown={() => selectMedicine(m)}
                      onMouseEnter={() => setMedicineHighlightIndex(index)}
                      className={`px-2.5 py-1.5 cursor-pointer flex items-center justify-between group transition-colors ${
                        medicineHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'
                      }`}
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="font-medium text-[11px] text-gray-800 truncate">
                          {m.medicine_name || m.name}
                        </div>
                        {m.dosage && (
                          <div className="text-[10px] text-gray-400 truncate">
                            Dose: {m.dosage} {m.meal_time ? `• ${m.meal_time}` : ''}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        tabIndex={-1}
                        title="Delete suggestion"
                        onMouseDown={(e) => handleDeleteMasterSuggestion(e, m)}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                        }}
                        className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-100/80 transition-colors shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {treatmentForm.medicine_name?.trim() &&
                    !searchResults.some(
                      m => (m.medicine_name || m.name || '').toLowerCase() === treatmentForm.medicine_name.trim().toLowerCase()
                    ) && (
                      <div
                        onMouseDown={() => {
                          setShowMedicineDropdown(false);
                          dosageInputRef.current?.focus();
                        }}
                        onMouseEnter={() => setMedicineHighlightIndex(searchResults.length)}
                        className={`px-2.5 py-1.5 cursor-pointer border-t border-gray-100 ${
                          medicineHighlightIndex === searchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'
                        }`}
                      >
                        <div className="font-medium text-[11px] text-emerald-600">
                          Or create new: "{treatmentForm.medicine_name}"
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Dosage Input */}
            <div className="relative">
              <input
                ref={dosageInputRef}
                type="text"
                placeholder="Dosage (e.g. 1-0-1)"
                value={treatmentForm.dosage || ''}
                onChange={(e) => {
                  handleTreatmentChange('dosage', e.target.value);
                  setShowDosageDropdown(true);
                }}
                onFocus={() => {
                  setShowDosageDropdown(true);
                  setDosageHighlightIndex(-1);
                }}
                onBlur={() => setTimeout(() => setShowDosageDropdown(false), 200)}
                onKeyDown={handleDosageKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
              />

              {showDosageDropdown && (
                <div className="absolute z-30 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-56 overflow-auto">
                  {dosageOptions.map((option, index) => (
                    <div
                      key={option.value}
                      onMouseDown={() => {
                        handleTreatmentChange('dosage', option.value);
                        setShowDosageDropdown(false);
                      }}
                      onMouseEnter={() => setDosageHighlightIndex(index)}
                      className={`px-2.5 py-1 cursor-pointer border-b border-gray-100 last:border-b-0 ${dosageHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                    >
                      <div className="font-medium text-[11px] text-gray-800">{option.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Date Input */}
            <div>
              <input
                type="date"
                value={treatmentForm.date_time || ''}
                onChange={(e) => handleTreatmentChange('date_time', e.target.value)}
                onKeyDown={handleKeyPress}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
              />
            </div>

            {/* Status Input */}
            <div>
              <input
                type="text"
                placeholder="Status"
                value={treatmentForm.status || ''}
                onChange={(e) => handleTreatmentChange('status', e.target.value)}
                onKeyDown={handleKeyPress}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
              />
            </div>

            {/* Quantity Input */}
            <div>
              <input
                type="number"
                placeholder="Qty"
                value={treatmentForm.quantity || ''}
                onChange={(e) => handleTreatmentChange('quantity', e.target.value)}
                onKeyDown={handleKeyPress}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
              />
            </div>
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={addTreatment}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Treatment"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added Treatments List */}
      {formData.treatment_chart && formData.treatment_chart.length > 0 && (
        <div className="mt-1 ml-[142px]">
          <div className="overflow-x-auto w-fit max-w-full border border-gray-200 rounded-md shadow-2xs">
            <table className="text-xs border-collapse w-auto">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-[11px] bg-gray-50/60">
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-8">#</th>
                  <th className="pl-3 pr-12 py-0.5 text-left font-bold uppercase tracking-tight min-w-[200px] whitespace-nowrap">Medicine Name</th>
                  <th className="pl-8 pr-3 py-0.5 text-center font-bold uppercase tracking-tight w-24 whitespace-nowrap">Dosage</th>
                  <th className="px-3 py-0.5 text-center font-bold uppercase tracking-tight w-28 whitespace-nowrap">Date</th>
                  <th className="px-3 py-0.5 text-left font-bold uppercase tracking-tight w-24 whitespace-nowrap">Status</th>
                  <th className="px-3 py-0.5 text-center font-bold uppercase tracking-tight w-16 whitespace-nowrap">Qty</th>
                  <th className="px-2 py-0.5 text-center font-bold uppercase tracking-tight w-14 whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {formData.treatment_chart.map((item, index) => {
                  const medId = typeof item.medicine_data === 'object' ? item.medicine_data?.id : item.medicine_data;
                  const med = medicines.find(m => Number(m.id) === Number(medId));
                  const displayName = item.medicine_name || med?.medicine_name || med?.name || (typeof item.medicine_data === 'object' ? item.medicine_data?.medicine_name : null) || `Medicine ID: ${medId}`;

                  return (
                    <tr key={index} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50 transition-colors">
                      <td className="px-2 py-1 text-center font-medium text-gray-400 text-xs">{index + 1}</td>
                      <td className="pl-3 pr-12 py-1 whitespace-nowrap">
                        <div className="font-semibold text-gray-800 text-xs uppercase">{displayName}</div>
                      </td>
                      <td className="pl-8 pr-3 py-1 text-center whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase bg-blue-50 text-blue-600 border-blue-100">
                          {item.dosage}
                        </span>
                      </td>
                      <td className="px-3 py-1 text-xs text-gray-600 text-center whitespace-nowrap">{format12Hour(item.date_time)}</td>
                      <td className="px-3 py-1 text-xs text-gray-600 whitespace-nowrap">{item.status || '-'}</td>
                      <td className="px-3 py-1 text-xs font-bold text-center text-gray-900 whitespace-nowrap">{item.quantity || '-'}</td>
                      <td className="px-2 py-1 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem('treatment_chart', index)}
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

export default TreatmentChartSection;