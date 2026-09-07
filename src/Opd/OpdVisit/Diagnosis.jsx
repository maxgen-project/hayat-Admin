// components/opd/DiagnosisForm.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { diagnosis, createDiagnosis } from '../../services/opd.services';

const DiagnosisForm = ({ control, watch, setValue }) => {
  const diagnoses = watch('diagnosis_detail') || [];
  const [diagnosisList, setDiagnosisList] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for the add form
  const [addForm, setAddForm] = useState({
    diagnosis_name: '',
    diagnosis_id: null,
  });

  const [searchResults, setSearchResults] = useState([]);
  const [showDiagnosisDropdown, setShowDiagnosisDropdown] = useState(false);
  const [diagnosisHighlightIndex, setDiagnosisHighlightIndex] = useState(-1);

  const diagnosisInputRef = useRef(null);

  useEffect(() => {
    fetchDiagnosisList();
  }, []);

  const fetchDiagnosisList = async () => {
    try {
      setLoading(true);
      const data = await diagnosis();

      // Ensure data is an array, handle different response structures
      if (Array.isArray(data)) {
        setDiagnosisList(data);
      } else if (Array.isArray(data?.data)) {
        setDiagnosisList(data.data);
      } else if (Array.isArray(data?.results)) {
        setDiagnosisList(data.results);
      } else {
        console.warn('Unexpected diagnosis data format:', data);
        setDiagnosisList([]);
      }
    } catch (error) {
      console.error('Error fetching diagnoses:', error);
      setDiagnosisList([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle diagnosis search in add form
  const handleDiagnosisSearch = (value) => {
    setAddForm(prev => ({
      ...prev,
      diagnosis_name: value,
      diagnosis_id: null
    }));
    setDiagnosisHighlightIndex(-1);

    if (value.trim()) {
      const searchTerm = value.toLowerCase();
      const filtered = diagnosisList
        .filter(d => {
          const diagnosisName = d?.diagnosis_name || d?.name || '';
          return diagnosisName.toLowerCase().includes(searchTerm);
        })
        .slice(0, 50); // Limit to 50 for speed

      setSearchResults(filtered);
      setShowDiagnosisDropdown(true);
    } else {
      setSearchResults([]);
      setShowDiagnosisDropdown(false);
    }
  };

  // Select diagnosis from dropdown
  const selectDiagnosis = (diagnosisItem) => {
    const diagnosisName = diagnosisItem?.diagnosis_name || diagnosisItem?.name || '';

    if (diagnosisItem && diagnosisItem.id && diagnosisName) {
      setAddForm(prev => ({
        ...prev,
        diagnosis_name: diagnosisName,
        diagnosis_id: diagnosisItem.id,
      }));
      setShowDiagnosisDropdown(false);
    }
  };

  // Create new diagnosis if doesn't exist
  const createNewDiagnosis = async (name) => {
    try {
      const response = await createDiagnosis({ diagnosis_name: name });

      // Handle different response structures
      const created = response?.data || response;

      if (created && created.id) {
        setDiagnosisList(prev => Array.isArray(prev) ? [...prev, created] : [created]);
        return created.id;
      } else {
        throw new Error('Invalid response from create diagnosis');
      }
    } catch (error) {
      console.error('Error creating diagnosis:', error);
      throw error;
    }
  };

  // Add new diagnosis to the list
  const addDiagnosis = async () => {
    if (!addForm.diagnosis_name.trim()) {
      alert('Please enter diagnosis name');
      return;
    }

    let diagnosisId = addForm.diagnosis_id;

    // If no ID selected, check if it exists or create new
    if (!diagnosisId) {
      const existing = diagnosisList.find(
        d => (d?.diagnosis_name || '').toLowerCase() === addForm.diagnosis_name.toLowerCase()
      );

      if (existing) {
        diagnosisId = existing.id;
      } else {
        try {
          diagnosisId = await createNewDiagnosis(addForm.diagnosis_name);
        } catch (error) {
          alert('Failed to create new diagnosis');
          return;
        }
      }
    }

    // Add to form data
    const newDiagnosis = {
      diagnosis_data: diagnosisId,
      name: addForm.diagnosis_name,
    };

    setValue('diagnosis_detail', [...diagnoses, newDiagnosis]);

    // Reset add form
    setAddForm({
      diagnosis_name: '',
      diagnosis_id: null,
    });
    setShowDiagnosisDropdown(false);
    setSearchResults([]);
  };

  // Handle Keyboard Navigation for Diagnosis
  const handleDiagnosisKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDiagnosisHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDiagnosisHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDiagnosisDropdown && diagnosisHighlightIndex >= 0 && diagnosisHighlightIndex < searchResults.length) {
        selectDiagnosis(searchResults[diagnosisHighlightIndex]);
      } else if (showDiagnosisDropdown && diagnosisHighlightIndex === searchResults.length) {
        setShowDiagnosisDropdown(false);
      } else {
        addDiagnosis();
      }
    }
  };

  // Remove diagnosis from list
  const removeDiagnosis = (index) => {
    setValue('diagnosis_detail', diagnoses.filter((_, i) => i !== index));
  };

  return (
    <div>
      {/* Add Diagnosis Form - Inline title + fields */}
      <div className="flex items-start gap-4 mb-4">
        <h3 className="text-sm font-semibold text-gray-700 whitespace-nowrap pt-2 min-w-[140px]">Diagnosis</h3>
        <div className="flex-1 flex gap-3 items-center">
          {/* Diagnosis Input */}
          <div className="relative flex-1">
          <input
            ref={diagnosisInputRef}
            type="text"
            placeholder="Type diagnosis name"
            value={addForm.diagnosis_name}
            onChange={(e) => handleDiagnosisSearch(e.target.value)}
            onFocus={() => addForm.diagnosis_name && handleDiagnosisSearch(addForm.diagnosis_name)}
            onBlur={() => setTimeout(() => setShowDiagnosisDropdown(false), 200)}
            onKeyDown={handleDiagnosisKeyDown}
            className="w-full px-3 py-2.5 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-sm transition-colors"
          />

          {showDiagnosisDropdown && searchResults.length > 0 && (
            <div className="absolute z-20 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
              {searchResults.map((d, index) => {
                const diagnosisName = d?.diagnosis_name || d?.name || 'Unknown';
                return (
                  <div
                    key={d.id}
                    onMouseDown={() => selectDiagnosis(d)}
                    onMouseEnter={() => setDiagnosisHighlightIndex(index)}
                    className={`px-4 py-2 cursor-pointer border-b ${diagnosisHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-sm">{diagnosisName}</div>
                  </div>
                );
              })}
              <div
                onMouseDown={() => setShowDiagnosisDropdown(false)}
                onMouseEnter={() => setDiagnosisHighlightIndex(searchResults.length)}
                className={`px-4 py-2 cursor-pointer border-t ${diagnosisHighlightIndex === searchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
              >
                <div className="font-medium text-sm text-emerald-600">
                  Or create new: "{addForm.diagnosis_name}"
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Add Button */}
        <button
          type="button"
          onClick={addDiagnosis}
          className="bg-blue-600 text-white rounded-md w-10 h-10 hover:bg-blue-700 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
          title="Add Diagnosis"
        >
          <Plus size={18} />
        </button>
        </div>
      </div>

      {/* Added Diagnosis List - One line format */}
      <div className="mt-2">
        {diagnoses.length === 0 ? (
          <p className="text-gray-500 text-center py-2">
            No diagnosis added yet. Add your first entry above.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {diagnoses.map((item, index) => {
              const diagnosisItem = diagnosisList.find(
                d => d.id === item.diagnosis_data
              );

              const diagnosisId =
                item.diagnosis_data || diagnosisItem?.id || null;

              const diagnosisName =
                item.name || diagnosisItem?.diagnosis_name || "Unknown Diagnosis";

              return (
                <div
                  key={index}
                  className="inline-flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-full px-4 py-2"
                >
                  {/* Diagnosis Text */}
                  <span className="font-medium text-purple-800 text-sm">
                    {diagnosisName}
                  </span>

                  {/* Hidden form fields for react-hook-form */}
                  <div className="hidden">
                    <Controller
                      name={`diagnosis_detail.${index}.diagnosis_data`}
                      control={control}
                      defaultValue={diagnosisId}
                      render={({ field }) => (
                        <input type="hidden" {...field} value={diagnosisId ?? ""} />
                      )}
                    />
                    <Controller
                      name={`diagnosis_detail.${index}.name`}
                      control={control}
                      defaultValue={diagnosisName}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeDiagnosis(index)}
                    className="text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full p-1 transition-colors"
                    title="Delete diagnosis"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DiagnosisForm;