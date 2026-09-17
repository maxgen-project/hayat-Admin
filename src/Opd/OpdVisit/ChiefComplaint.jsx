// components/opd/ChiefComplaintsForm.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import { complaint, createComplaint, deleteMasterComplaint } from '../../services/opd.services';

const ChiefComplaintsForm = ({ control, watch, setValue }) => {
  const complaints = watch('chief_complaints') || [];
  const [complaintList, setComplaintList] = useState([]);
  const [loading, setLoading] = useState(true);

  // State for the add form
  const [addForm, setAddForm] = useState({
    complaint_name: '',
    complaint_id: null,
  });

  const [searchResults, setSearchResults] = useState([]);
  const [showComplaintDropdown, setShowComplaintDropdown] = useState(false);
  const [complaintHighlightIndex, setComplaintHighlightIndex] = useState(-1);

  const complaintInputRef = useRef(null);

  useEffect(() => {
    fetchComplaintList();
  }, []);

  const fetchComplaintList = async () => {
    try {
      setLoading(true);
      const response = await complaint();
      let data = [];

      if (Array.isArray(response)) data = response;
      else if (Array.isArray(response?.results)) data = response.results;
      else if (Array.isArray(response?.data)) data = response.data;

      setComplaintList(data);
    } catch (error) {
      console.error('Error fetching complaints:', error);
      setComplaintList([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle complaint search in add form
  const handleComplaintSearch = (value) => {
    setAddForm(prev => ({
      ...prev,
      complaint_name: value,
      complaint_id: null
    }));
    setComplaintHighlightIndex(-1);

    if (value.trim()) {
      const searchTerm = value.toLowerCase();
      const filtered = complaintList
        .filter(c => (c?.name || '').toLowerCase().includes(searchTerm))
        .slice(0, 50); // Limit to 50 for instant performance

      setSearchResults(filtered);
      setShowComplaintDropdown(true);
    } else {
      setSearchResults([]);
      setShowComplaintDropdown(false);
    }
  };

  // Select complaint from dropdown
  const selectComplaint = (complaintItem) => {
    setAddForm(prev => ({
      ...prev,
      complaint_name: complaintItem.name,
      complaint_id: complaintItem.id,
    }));
    setShowComplaintDropdown(false);
  };

  const handleDeleteMasterSuggestion = async (e, complaintItem) => {
    e.stopPropagation();
    e.preventDefault();

    if (!window.confirm(`Are you sure you want to delete "${complaintItem.name}" from suggestions?`)) {
      return;
    }

    try {
      if (complaintItem.id) {
        await deleteMasterComplaint(complaintItem.id);
      }

      setSearchResults(prev => prev.filter(c => c.id !== complaintItem.id && c.name !== complaintItem.name));
      setComplaintList(prev => prev.filter(c => c.id !== complaintItem.id && c.name !== complaintItem.name));
    } catch (error) {
      console.error("Error deleting complaint suggestion:", error);
      alert("Failed to delete complaint suggestion.");
    }
  };

  // Create new complaint if doesn't exist
  const createNewComplaint = async (name) => {
    try {
      const response = await createComplaint({ name });
      const created = response?.data || response;
      setComplaintList(prev => [...prev, created]);
      return created.id;
    } catch (error) {
      console.error('Error creating complaint:', error);
      throw error;
    }
  };

  // Add new complaint to the list
  const addComplaint = async () => {
    if (!addForm.complaint_name.trim()) {
      alert('Please enter complaint name');
      return;
    }

    let complaintId = addForm.complaint_id;

    // If no ID selected, check if it exists or create new
    if (!complaintId) {
      const existing = complaintList.find(
        c => (c?.name || '').toLowerCase() === addForm.complaint_name.toLowerCase()
      );

      if (existing) {
        complaintId = existing.id;
      } else {
        try {
          complaintId = await createNewComplaint(addForm.complaint_name);
        } catch (error) {
          alert('Failed to create new complaint');
          return;
        }
      }
    }

    // Add to form data
    const newComplaint = {
      complaints_data: complaintId,
      complaint_name: addForm.complaint_name,
    };

    setValue('chief_complaints', [...complaints, newComplaint]);

    // Reset add form
    setAddForm({
      complaint_name: '',
      complaint_id: null,
    });
    setShowComplaintDropdown(false);
    setSearchResults([]);
  };

  // Handle Keyboard Navigation for Complaint
  const handleComplaintKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setComplaintHighlightIndex(prev => prev < searchResults.length ? prev + 1 : prev);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setComplaintHighlightIndex(prev => prev > 0 ? prev - 1 : 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showComplaintDropdown && complaintHighlightIndex >= 0 && complaintHighlightIndex < searchResults.length) {
        selectComplaint(searchResults[complaintHighlightIndex]);
      } else if (showComplaintDropdown && complaintHighlightIndex === searchResults.length) {
        setShowComplaintDropdown(false);
      } else {
        addComplaint();
      }
    }
  };

  // Remove complaint from list
  const removeComplaint = (index) => {
    setValue('chief_complaints', complaints.filter((_, i) => i !== index));
  };

  return (
    <div className="pb-0.5">
      {/* Add Complaint Form - Inline title + fields */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Complaints</h3>
        <div className="flex-1 flex gap-2 items-center">
          {/* Complaint Input */}
          <div className="relative flex-1">
            <input
              ref={complaintInputRef}
              type="text"
              placeholder="Type complaint name"
              value={addForm.complaint_name}
              onChange={(e) => handleComplaintSearch(e.target.value)}
              onFocus={() => handleComplaintSearch(addForm.complaint_name || '')}
              onBlur={() => setTimeout(() => setShowComplaintDropdown(false), 200)}
              onKeyDown={handleComplaintKeyDown}
              className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors"
            />

            {showComplaintDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-0.5 bg-white border border-gray-200 rounded shadow-lg max-h-60 overflow-auto">
                {searchResults.map((c, index) => (
                  <div
                    key={c.id || index}
                    onMouseDown={() => selectComplaint(c)}
                    onMouseEnter={() => setComplaintHighlightIndex(index)}
                    className={`px-2 py-1 cursor-pointer flex items-center justify-between group ${complaintHighlightIndex === index ? 'bg-blue-100' : 'hover:bg-blue-50'}`}
                  >
                    <div className="font-medium text-[11px] truncate flex-1">{c.name}</div>
                    <button
                      type="button"
                      title="Delete suggestion"
                      onMouseDown={(e) => handleDeleteMasterSuggestion(e, c)}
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
                <div
                  onMouseDown={() => setShowComplaintDropdown(false)}
                  onMouseEnter={() => setComplaintHighlightIndex(searchResults.length)}
                  className={`px-2 py-0.5 cursor-pointer border-t border-gray-100 ${complaintHighlightIndex === searchResults.length ? 'bg-emerald-100' : 'hover:bg-emerald-50 bg-gray-50'}`}
                >
                  <div className="font-medium text-[11px] text-emerald-600">
                    Or create new: "{addForm.complaint_name}"
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={addComplaint}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Complaint"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {/* Added Complaints List - In one line format */}
      <div className="mt-1 ml-[142px]">
        {complaints.length === 0 ? (
          ""
        ) : (
          <div className="flex flex-wrap gap-2">
            {complaints.map((item, index) => {
              const complaintItem = complaintList.find(
                c => c.id === item.complaints_data
              );

              const complaintName =
                item.complaint_name ||
                complaintItem?.name ||
                'Unknown Complaint';

              return (
                <div
                  key={index}
                  className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
                >
                  {/* Text */}
                  <span className="font-bold text-blue-950 text-[11px] uppercase">
                    {complaintName}
                  </span>

                  {/* Hidden fields (IMPORTANT – DO NOT REMOVE) */}
                  <div className="hidden">
                    <Controller
                      name={`chief_complaints.${index}.complaints_data`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                    <Controller
                      name={`chief_complaints.${index}.complaint_name`}
                      control={control}
                      render={({ field }) => <input type="hidden" {...field} />}
                    />
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => removeComplaint(index)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0"
                    title="Delete complaint"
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

export default ChiefComplaintsForm;