import React, { useState, useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';

const AutocompleteInput = ({
  label,
  value,
  onChange,
  suggestions = [],
  onCreateNew,
  onEnter,
  placeholder = "Type to search or add new",
  loading = false,
  onDeleteSuggestion
}) => {
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // Reset active index when suggestions change
  useEffect(() => {
    setActiveSuggestionIndex(-1);
  }, [filteredSuggestions]);

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (showSuggestions && activeSuggestionIndex >= 0 && activeSuggestionIndex < filteredSuggestions.length) {
        handleSelectSuggestion(filteredSuggestions[activeSuggestionIndex]);
        return;
      }
      if (showSuggestions && activeSuggestionIndex === -1 && filteredSuggestions.length > 0) {
        handleSelectSuggestion(filteredSuggestions[0]);
        return;
      }
      if (showSuggestions && shouldShowAddNew()) {
        handleCreateNew();
        return;
      }
      if (onEnter) {
        setShowSuggestions(false);
        onEnter();
        return;
      }
      return;
    }

    if (!showSuggestions) {
      if (e.key === 'ArrowDown' && filteredSuggestions.length > 0) {
        e.preventDefault();
        setShowSuggestions(true);
        setActiveSuggestionIndex(0);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Handle initial value and updates
  useEffect(() => {
    if (value) {
      if (typeof value === 'object' && value !== null) {
        const displayName = value.name || value.medicine_name || value.label || '';
        setInputValue(displayName);
      } else if (typeof value === 'number' || typeof value === 'string') {
        const selectedItem = suggestions.find(item =>
          item.id === value || item.value === value
        );
        setInputValue(selectedItem?.name || selectedItem?.medicine_name || selectedItem?.label || value || '');
      }
    } else {
      setInputValue('');
    }
  }, [value, suggestions]);

  // Filter suggestions based on input
  useEffect(() => {
    if (!suggestions || suggestions.length === 0) {
      setFilteredSuggestions([]);
      return;
    }

    const searchTerm = String(inputValue || '').toLowerCase().trim();

    if (searchTerm) {
      const filtered = suggestions.filter(item => {
        const itemName = String(item.name || item.medicine_name || item.label || '').toLowerCase();
        return itemName.includes(searchTerm);
      });
      setFilteredSuggestions(filtered.slice(0, 50));
    } else {
      setFilteredSuggestions(suggestions.slice(0, 50));
    }
  }, [inputValue, suggestions]);

  // Handle click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setShowSuggestions(true);

    if (onChange) {
      onChange(newValue);
    }
  };

  const handleSelectSuggestion = (item) => {
    const displayName = item.name || item.medicine_name || item.label || '';
    setInputValue(displayName);

    if (onChange) {
      onChange({
        id: item.id,
        name: displayName,
        ...item
      });
    }
    setShowSuggestions(false);
  };

  const handleCreateNew = async () => {
    const trimmedValue = String(inputValue || '').trim();
    if (trimmedValue && onCreateNew) {
      setShowSuggestions(false);
      const res = await onCreateNew(trimmedValue);
      if (res && typeof res === 'object') {
        handleSelectSuggestion(res);
      }
    }
  };

  const handleFocus = () => {
    setShowSuggestions(true);
  };

  // Check if we should show "Add new" option
  const shouldShowAddNew = () => {
    const trimmedValue = String(inputValue || '').trim();
    if (!trimmedValue || !onCreateNew) return false;

    return !filteredSuggestions.some(item => {
      const itemName = String(item.name || item.medicine_name || item.label || item.diagnosis_name || '').toLowerCase();
      return itemName === trimmedValue.toLowerCase();
    });
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label className="block text-xs font-bold text-gray-700 mb-0.5">
          {label}
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors bg-white"
          placeholder={placeholder}
          autoComplete="off"
        />

        {loading && (
          <div className="absolute right-2.5 top-2">
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Dropdown indicator */}
        <div className="absolute right-2 top-1.5 pointer-events-none">
          <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {showSuggestions && (
        <div className="absolute z-50 w-full min-w-[260px] left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {suggestions.length === 0 ? (
            <div className="px-3 py-2 text-center text-xs text-gray-500">
              No items available
            </div>
          ) : filteredSuggestions.length > 0 ? (
            <>
              {filteredSuggestions.map((item, index) => (
                <div
                  key={item.id || index}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectSuggestion(item);
                  }}
                  onMouseEnter={() => setActiveSuggestionIndex(index)}
                  className={`px-2.5 py-1 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors flex items-center justify-between gap-2 group ${
                    index === activeSuggestionIndex ? 'bg-blue-100' : 'hover:bg-blue-50'
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="font-medium text-[11px] text-gray-800 whitespace-normal break-words leading-tight">
                      {item.name || item.medicine_name || item.label || item.diagnosis_name || item.opinion_name}
                    </div>
                    {item.description && (
                      <div className="text-[10px] text-gray-500 whitespace-normal break-words leading-tight mt-0.5">
                        {item.description}
                      </div>
                    )}
                  </div>
                  {onDeleteSuggestion && (
                    <button
                      type="button"
                      title="Delete suggestion"
                      tabIndex={-1}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onDeleteSuggestion(item);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      className="p-1 text-gray-400 hover:text-red-600 rounded hover:bg-red-100/80 transition-colors shrink-0"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}

              {/* Add new option */}
              {shouldShowAddNew() && (
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleCreateNew();
                  }}
                  className="px-2.5 py-1.5 hover:bg-emerald-50 bg-gray-50 cursor-pointer border-t border-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-emerald-600 text-[11px] font-medium">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add "{String(inputValue || '').trim()}"</span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="px-3 py-2 text-center text-xs text-gray-500">
                No matches found
              </div>
              {shouldShowAddNew() && (
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleCreateNew();
                  }}
                  className="px-2.5 py-1.5 hover:bg-emerald-50 bg-gray-50 cursor-pointer border-t border-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-emerald-600 text-[11px] font-medium">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Add "{String(inputValue || '').trim()}"</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;