// components/opd/HistoryForm.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { pastHistory, createPastHistory } from '../../services/opd.services';

const HistoryForm = ({ control, watch, setValue }) => {
  const histories = watch('past_history') || [];
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for the add form
  const [addForm, setAddForm] = useState({
    history_name: '',
    history_id: null,
  });

  const [searchResults, setSearchResults] = useState([]);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState(false);
  const [historyHighlightIndex, setHistoryHighlightIndex] = useState(-1);

  const historyInputRef = useRef(null);

  useEffect(() => {
    fetchHistoryList();
  }, []);

  const fetchHistoryList = async () => {
    try {
      setLoading(true);
      const data = await pastHistory();

      // Ensure data is an array, handle different response structures
      if (Array.isArray(data)) {
        setHistoryList(data);
      } else if (Array.isArray(data?.data)) {
        setHistoryList(data.data);
      } else if (Array.isArray(data?.results)) {
        setHistoryList(data.results);
      } else {
        console.warn('Unexpected history data format:', data);
        setHistoryList([]);
      }
    } catch (error) {
      console.error('Error fetching past history:', error);
      setHistoryList([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle history search in add form
  const handleHistorySearch = (value) => {
    setAddForm(prev => ({
      ...prev,
      history_name: value,
      history_id: null
    }));
    setHistoryHighlightIndex(-1);

    if (value.trim()) {
      // Ensure historyList is an array before filtering
      if (Array.isArray(historyList)) {
        const filtered = historyList.filter(h => {
          const historyName = h?.name || h?.history_name || '';
          return historyName.toLowerCase().includes(value.toLowerCase());
        });
        setSearchResults(filtered);
      } else {
        setSearchResults([]);
      }
      setShowHistoryDropdown(true);
    } else {
      setSearchResults([]);
      setShowHistoryDropdown(false);
    }
  };

  // Select history from dropdown
  const selectHistory = (historyItem) => {
    const historyName = historyItem?.name || historyItem?.history_name || '';

    if (historyItem && historyItem.id && historyName) {
      setAddForm(prev => ({
        ...prev,
        history_name: historyName,
        history_id: historyItem.id,
      }));
      setShowHistoryDropdown(false);
    }
  };

  // Create new history if doesn't exist
  const createNewHistory = async (name) => {
    try {
      const response = await createPastHistory({ name });

      // Handle different response structures
      const created = response?.data || response;

      if (created && created.id) {
        setHistoryList(prev => Array.isArray(prev) ? [...prev, created] : [created]);
        return created.id;
      } else {
        throw new Error('Invalid response from create past history');
      }
    } catch (error) {
      console.error('Error creating past history:', error);
      throw error;
    }
  };

  // Add new history to the list
  const addHistory = async () => {
    if (!addForm.history_name.trim()) {
      alert('Please enter medical history condition');
      return;
    }

    let historyId = addForm.history_id;

    // If no ID selected, check if it exists or create new
    if (!historyId) {
      const existing = Array.isArray(historyList) ? historyList.find(
        h => {
          const historyName = h?.name || h?.history_name || '';
          return historyName.toLowerCase() === addForm.history_name.toLowerCase();
        }
      ) : null;

      if (existing) {
        historyId = existing.id;
      } else {
        try {
          historyId = await createNewHistory(addForm.history_name);
        } catch (error) {
          alert('Failed to create new medical history');
          return;
        }
      }
    }

    // Add to form data
    const newHistory = {
      past_history_data: historyId,
    };

    setValue('past_history', [...histories, newHistory]);

    // Reset add form
    setAddForm({
      history_name: '',
      history_id: null,
    });
    setShowHistoryDropdown(false);
    setSearchResults([]);
  };

  // Handle Keyboard Navigation for History
  const handleHistoryKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHistoryHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHistoryHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showHistoryDropdown && historyHighlightIndex >= 0 && historyHighlightIndex < searchResults.length) {
        selectHistory(searchResults[historyHighlightIndex]);
      } else if (showHistoryDropdown && historyHighlightIndex === searchResults.length) {
        setShowHistoryDropdown(false);
      } else {
        addHistory();
      }
    }
  };

  // Remove history from list
  const removeHistory = (index) => {
    setValue('past_history', histories.filter((_, i) => i !== index));
  };

  return (
    <div className="pb-0.5">
      {/* Add History Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Past History</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* History Input */}
          <div className="relative flex-1">
            <input
              ref={historyInputRef}
              type="text"
              placeholder="Type medical history"
              value={addForm.history_name}
              onChange={(e) => handleHistorySearch(e.target.value)}
              onFocus={() => addForm.history_name && handleHistorySearch(addForm.history_name)}
              onBlur={() => setTimeout(() => setShowHistoryDropdown(false), 200)}
              onKeyDown={handleHistoryKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />

            {showHistoryDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-auto">
                {searchResults.map((h, index) => {
                  const historyName = h?.name || h?.history_name || 'Unknown';
                  return (
                    <div
                      key={h.id}
                      onMouseDown={() => selectHistory(h)}
                      onMouseEnter={() => setHistoryHighlightIndex(index)}
                      className={`px-2 py-0.5 cursor-pointer ${historyHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                    >
                      <div className="font-medium text-[11px]">{historyName}</div>
                    </div>
                  );
                })}
                <div
                  onMouseDown={() => setShowHistoryDropdown(false)}
                  onMouseEnter={() => setHistoryHighlightIndex(searchResults.length)}
                  className={`px-2 py-0.5 cursor-pointer border-t border-gray-100 ${historyHighlightIndex === searchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                >
                  <div className="font-medium text-[11px] text-emerald-600">
                    Or create new: "{addForm.history_name}"
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={addHistory}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add History"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added History List - One line format */}
      <div className="mt-1 ml-[142px]">
        {histories.length === 0 ? (
          ""
        ) : (
          <div className="flex flex-wrap gap-2">
            {histories.map((item, index) => {
              const historyItem = historyList.find(
                h => h.id === item.past_history_data
              );

              const historyId = item.past_history_data || historyItem?.id || null;

              const historyName =
                item.name || historyItem?.name || historyItem?.history_name || "Unknown History";

              return (
                <div
                  key={index}
                  className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
                >
                  {/* History Text */}
                  <span className="font-bold text-blue-950 text-[11px] ">
                    {historyName}
                  </span>

                  {/* Hidden form fields for react-hook-form */}
                  <div className="hidden">
                    <Controller
                      name={`past_history.${index}.past_history_data`}
                      control={control}
                      defaultValue={historyId}
                      render={({ field }) => (
                        <input type="hidden" {...field} value={historyId ?? ""} />
                      )}
                    />
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeHistory(index)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0"
                    title="Delete history"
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
};

export default HistoryForm;