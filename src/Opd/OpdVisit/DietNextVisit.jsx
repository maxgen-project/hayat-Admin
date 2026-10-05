// components/opd/DietNextVisitForm.jsx
import React, { useState, useEffect, useRef, useImperativeHandle } from 'react';
import { Controller } from 'react-hook-form';
import { Check, Plus, Trash2 } from 'lucide-react';
import { diet, createDiet, opinion, createOpinion } from '../../services/opd.services';

const DietNextVisitForm = React.forwardRef(({ control, watch, setValue }, ref) => {
  const selectedDiets = watch('suggested_diet') || [];
  const advices = watch('adviced') || [];
  const [dietList, setDietList] = useState([]);
  const [loadingDiet, setLoadingDiet] = useState(true);
  const [opinionList, setOpinionList] = useState([]);
  const [loadingOpinion, setLoadingOpinion] = useState(true);

  // ---- Diet state ----
  const [newDietName, setNewDietName] = useState('');
  const [dietSearchResults, setDietSearchResults] = useState([]);
  const [showDietDropdown, setShowDietDropdown] = useState(false);
  const [dietHighlightIndex, setDietHighlightIndex] = useState(-1);
  const dietInputRef = useRef(null);

  // ---- Advice state ----
  const [adviceForm, setAdviceForm] = useState({
    opinion_name: '',
    opinion_id: null
  });
  const [adviceSearchResults, setAdviceSearchResults] = useState([]);
  const [showAdviceDropdown, setShowAdviceDropdown] = useState(false);
  const [adviceHighlightIndex, setAdviceHighlightIndex] = useState(-1);
  const adviceInputRef = useRef(null);

  useEffect(() => {
    fetchDietList();
    fetchOpinionList();
  }, []);

  const fetchDietList = async () => {
    try {
      setLoadingDiet(true);
      const data = await diet();

      if (Array.isArray(data)) {
        setDietList(data);
      } else if (Array.isArray(data?.data)) {
        setDietList(data.data);
      } else if (Array.isArray(data?.results)) {
        setDietList(data.results);
      } else {
        setDietList([]);
      }
    } catch (error) {
      console.error('Error fetching diets:', error);
      setDietList([]);
    } finally {
      setLoadingDiet(false);
    }
  };

  const fetchOpinionList = async () => {
    try {
      setLoadingOpinion(true);
      const data = await opinion();

      if (Array.isArray(data)) {
        setOpinionList(data);
      } else if (Array.isArray(data?.data)) {
        setOpinionList(data.data);
      } else if (Array.isArray(data?.results)) {
        setOpinionList(data.results);
      } else {
        setOpinionList([]);
      }
    } catch (error) {
      console.error('Error fetching opinions:', error);
      setOpinionList([]);
    } finally {
      setLoadingOpinion(false);
    }
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = now.getHours() >= 12 ? 'PM' : 'AM';

    return `${month}/${day}/${year} ${hours}:${minutes} ${ampm}`;
  };

  // ---- Diet logic ----
  const handleDietSearch = (value) => {
    setNewDietName(value);
    setDietHighlightIndex(-1);

    if (value.trim()) {
      if (Array.isArray(dietList)) {
        const filtered = dietList.filter(d => {
          const dietName = d?.name || d?.diet_name || '';
          return dietName.toLowerCase().includes(value.toLowerCase());
        });
        setDietSearchResults(filtered);
      }
      setShowDietDropdown(true);
    } else {
      setDietSearchResults([]);
      setShowDietDropdown(false);
    }
  };

  const selectDiet = (dietItem) => {
    const dietName = dietItem?.name || dietItem?.diet_name || '';

    if (dietItem && dietItem.id && dietName) {
      toggleDiet(dietItem.id);
      setNewDietName('');
      setShowDietDropdown(false);
    }
  };

  const createNewDiet = async (name) => {
    try {
      const response = await createDiet({ name });
      const created = response?.data || response;

      if (created && created.id) {
        setDietList(prev => Array.isArray(prev) ? [...prev, created] : [created]);
        return created.id;
      }
      throw new Error('Invalid response');
    } catch (error) {
      console.error('Error creating diet:', error);
      throw error;
    }
  };

  const addNewDiet = async () => {
    if (!newDietName.trim()) {
      return;
    }

    let dietId = null;

    const existing = Array.isArray(dietList) ? dietList.find(
      d => {
        const dietName = d?.name || d?.diet_name || '';
        return dietName.toLowerCase() === newDietName.toLowerCase();
      }
    ) : null;

    if (existing) {
      dietId = existing.id;
      toggleDiet(dietId);
    } else {
      try {
        dietId = await createNewDiet(newDietName);
        toggleDiet(dietId);
      } catch (error) {
        alert('Failed to create new diet');
        return;
      }
    }

    setNewDietName('');
    setShowDietDropdown(false);
    setDietSearchResults([]);
  };

  const toggleDiet = (dietId) => {
    if (selectedDiets.includes(dietId)) {
      setValue('suggested_diet', selectedDiets.filter(id => id !== dietId), { shouldDirty: true });
    } else {
      setValue('suggested_diet', [...selectedDiets, dietId], { shouldDirty: true });
    }
  };

  const handleDietKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDietHighlightIndex(prev => prev < dietSearchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDietHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showDietDropdown && dietHighlightIndex >= 0 && dietHighlightIndex < dietSearchResults.length) {
        selectDiet(dietSearchResults[dietHighlightIndex]);
      } else if (showDietDropdown && dietHighlightIndex === dietSearchResults.length) {
        setShowDietDropdown(false);
      } else {
        addNewDiet();
      }
    }
  };

  // ---- Advice logic ----
  const handleAdviceSearch = (value) => {
    setAdviceForm(prev => ({
      ...prev,
      opinion_name: value,
      opinion_id: null
    }));
    setAdviceHighlightIndex(-1);

    if (value.trim()) {
      if (Array.isArray(opinionList)) {
        const filtered = opinionList.filter(o => {
          const opinionName = o?.opinion_name || o?.name || '';
          return opinionName.toLowerCase().includes(value.toLowerCase());
        });
        setAdviceSearchResults(filtered);
      }
      setShowAdviceDropdown(true);
    } else {
      setAdviceSearchResults([]);
      setShowAdviceDropdown(false);
    }
  };

  const selectAdvice = (opinionItem) => {
    const opinionName = opinionItem?.opinion_name || opinionItem?.name || '';
    if (!opinionName) return;
    addAdvice(opinionName, opinionItem.id);
  };

  const createNewOpinion = async (name) => {
    try {
      const response = await createOpinion({ opinion_name: name });
      const created = response?.data || response;

      if (created && created.id) {
        setOpinionList(prev => Array.isArray(prev) ? [...prev, created] : [created]);
        return created.id;
      }
      throw new Error('Invalid response');
    } catch (error) {
      console.error('Error creating opinion:', error);
      throw error;
    }
  };

  const addAdvice = async (customName = null, customId = null) => {
    const nameToAdd = (customName !== null ? customName : adviceForm.opinion_name || '').trim();
    if (!nameToAdd) {
      if (customName === null) {
        alert('Please enter advice');
      }
      return;
    }

    let opinionId = customId || adviceForm.opinion_id;

    if (!opinionId) {
      const existing = Array.isArray(opinionList) ? opinionList.find(
        o => {
          const opinionName = o?.opinion_name || o?.name || '';
          return opinionName.toLowerCase() === nameToAdd.toLowerCase();
        }
      ) : null;

      if (existing) {
        opinionId = existing.id;
      } else {
        try {
          opinionId = await createNewOpinion(nameToAdd);
        } catch (error) {
          alert('Failed to create new advice');
          return;
        }
      }
    }

    const currentAdvices = watch('adviced') || [];
    const isDuplicate = currentAdvices.some(item => {
      const existingId = typeof item.opinion_details_data === 'object' ? item.opinion_details_data?.id : item.opinion_details_data;
      const existingName = item.opinion_name || item.name || '';
      return (opinionId && existingId === opinionId) || (existingName.toLowerCase() === nameToAdd.toLowerCase());
    });

    if (!isDuplicate) {
      const newAdvice = {
        datetime: getCurrentDateTime(),
        opinion_details_data: opinionId,
        opinion_name: nameToAdd
      };
      setValue('adviced', [...currentAdvices, newAdvice], { shouldDirty: true });
    }

    setAdviceForm({
      opinion_name: '',
      opinion_id: null
    });
    setShowAdviceDropdown(false);
    setAdviceSearchResults([]);
    setAdviceHighlightIndex(-1);
  };

  const handleAdviceKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAdviceHighlightIndex(prev => prev < adviceSearchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAdviceHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showAdviceDropdown && adviceHighlightIndex >= 0 && adviceHighlightIndex < adviceSearchResults.length) {
        selectAdvice(adviceSearchResults[adviceHighlightIndex]);
      } else if (showAdviceDropdown && adviceHighlightIndex === adviceSearchResults.length) {
        addAdvice();
      } else {
        addAdvice();
      }
    }
  };

  const removeAdvice = (index) => {
    setValue('adviced', advices.filter((_, i) => i !== index), { shouldDirty: true });
  };

  // Expose flushPending for form submission
  useImperativeHandle(ref, () => ({
    flushPending: async () => {
      if (adviceForm.opinion_name && adviceForm.opinion_name.trim()) {
        await addAdvice(adviceForm.opinion_name.trim(), adviceForm.opinion_id);
      }
      if (newDietName && newDietName.trim()) {
        await addNewDiet();
      }
    }
  }));

  return (
    <div className="space-y-1.5">
      {/* Diet Section */}
      <div className="pb-0.5">
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Add Diet</h4>
          <div className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <input
                ref={dietInputRef}
                type="text"
                placeholder="Type diet name"
                value={newDietName}
                onChange={(e) => handleDietSearch(e.target.value)}
                onFocus={() => newDietName && handleDietSearch(newDietName)}
                onBlur={() => setTimeout(() => setShowDietDropdown(false), 200)}
                onKeyDown={handleDietKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showDietDropdown && dietSearchResults.length > 0 && (
                <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {dietSearchResults.map((d, index) => {
                    const dietName = d?.name || d?.diet_name || 'Unknown';
                    return (
                      <div
                        key={d.id}
                        onMouseDown={() => selectDiet(d)}
                        onMouseEnter={() => setDietHighlightIndex(index)}
                        className={`px-2 py-0.5 cursor-pointer ${dietHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                      >
                        <div className="font-medium text-[11px]">{dietName}</div>
                      </div>
                    );
                  })}
                  <div
                    onMouseDown={() => setShowDietDropdown(false)}
                    onMouseEnter={() => setDietHighlightIndex(dietSearchResults.length)}
                    className={`px-2 py-0.5 cursor-pointer border-t border-gray-100 ${dietHighlightIndex === dietSearchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                  >
                    <div className="font-medium text-[11px] text-emerald-600">
                      Or create new: "{newDietName}"
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={addNewDiet}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Diet"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* Selected Diets List */}
        {selectedDiets.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {selectedDiets.map((dietId, index) => {
              const dietItem = Array.isArray(dietList) ? dietList.find(d => d.id === dietId) : null;
              const dietName = dietItem?.name || dietId.name || 'Unknown Diet';

              return (
                <div key={index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
                  <Check className="w-3.5 h-3.5 text-blue-800 flex-shrink-0" />
                  <span className="font-bold text-blue-950 text-[11px]">{dietName}</span>

                  <button
                    type="button"
                    onClick={() => toggleDiet(dietId)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                    title="Remove diet"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Advice Section */}
      <div className="pb-0.5">
        <div className="flex items-center gap-3">
          <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Advice</h4>
          <div className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <input
                ref={adviceInputRef}
                type="text"
                placeholder="Type advice"
                value={adviceForm.opinion_name}
                onChange={(e) => handleAdviceSearch(e.target.value)}
                onFocus={() => adviceForm.opinion_name && handleAdviceSearch(adviceForm.opinion_name)}
                onBlur={() => setTimeout(() => setShowAdviceDropdown(false), 200)}
                onKeyDown={handleAdviceKeyDown}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {showAdviceDropdown && adviceSearchResults.length > 0 && (
                <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
                  {adviceSearchResults.map((o, index) => {
                    const opinionName = o?.opinion_name || o?.name || 'Unknown';
                    return (
                      <div
                        key={o.id}
                        onMouseDown={() => selectAdvice(o)}
                        onMouseEnter={() => setAdviceHighlightIndex(index)}
                        className={`px-2 py-0.5 cursor-pointer ${adviceHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                      >
                        <div className="font-medium text-[11px]">{opinionName}</div>
                      </div>
                    );
                  })}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addAdvice();
                    }}
                    onMouseEnter={() => setAdviceHighlightIndex(adviceSearchResults.length)}
                    className={`px-2 py-0.5 cursor-pointer border-t border-gray-100 ${adviceHighlightIndex === adviceSearchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                  >
                    <div className="font-medium text-[11px] text-emerald-600">
                      Or create new: "{adviceForm.opinion_name}"
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => addAdvice()}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Advice"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* Advice List */}
        {advices.length > 0 && (
          <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
            {advices.map((item, index) => {
              const opinionItem = Array.isArray(opinionList) ? opinionList.find(o => o.id === item.opinion_details_data) : null;
              const opinionName = 
                item.opinion_name || 
                item.name || 
                opinionItem?.opinion_name || 
                opinionItem?.name || 
                (typeof item.opinion_details_data === 'object' ? item.opinion_details_data?.opinion_name : '') || 
                'Unknown Advice';

              return (
                <div key={index} className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs">
                  <span className="font-bold text-blue-950 text-[11px]">{opinionName}</span>
                  {item.datetime && (
                    <span className="text-blue-800 text-[10px] font-bold">({item.datetime})</span>
                  )}

                  <div className="hidden">
                    <Controller
                      name={`adviced.${index}.datetime`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`adviced.${index}.opinion_details_data`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`adviced.${index}.opinion_name`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeAdvice(index)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-1"
                    title="Remove advice"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});

export default DietNextVisitForm;