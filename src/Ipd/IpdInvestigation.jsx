import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Pencil, 
  Trash2, 
  Check, 
  X, 
  FlaskConical, 
  Activity 
} from 'lucide-react';
import { 
  updateInvestigation, 
  deleteInvestigation, 
  updateIpd,
  getIpdById
} from '../services/ipd.services';
import IpdPatientInfo from './IpdCommonInfo';
import AccessRestrictedModal from '../components/AccessRestrictedModal';
import { formatDate } from '../utils/dateUtils';

const InvestigationChartTable = ({ embedded = false, showAddForm } = {}) => {
  const { id } = useParams();
  let navigate = useNavigate()
  const isAddFormVisible = showAddForm !== undefined ? showAddForm : true;
  const [investigations, setInvestigations] = useState([]);
  const [originalInvestigations, setOriginalInvestigations] = useState([]); // Store original data
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [editingIndex, setEditingIndex] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({
    date_time: '',
    WBC: '',
    platlet: '',
    CRP: '',
    ESR: '',
    HB: '',
    SGOT: '',
    SGPT: '',
    urea: '',
    creatinine: '',
    unknown1: '',
    unknown2: '', 
    unknown3: '',
    unknown4: '',
    unknown5: '',
  });

  useEffect(() => {
    if (id) {
      fetchInvestigationData();
    }
  }, [id]);

  const fetchInvestigationData = async () => {
    setFetchLoading(true);
    try {
      const response = await getIpdById(id);
      if (response.data && response.data.investigation_chart) {
        setInvestigations(response.data.investigation_chart);
        setOriginalInvestigations(response.data.investigation_chart); // Store original
      } else {
        setInvestigations([]);
        setOriginalInvestigations([]);
      }
    } catch (error) {
      console.error('Error fetching investigation data:', error);
      alert('Failed to fetch investigation data');
      setInvestigations([]);
      setOriginalInvestigations([]);
    } finally {
      setFetchLoading(false);
    }
  };

  const handleNewEntryChange = (e) => {
    const { name, value } = e.target;
    setNewEntry(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditChange = (e, index) => {
    const { name, value } = e.target;
    setInvestigations(prev => 
      prev.map((item, i) => 
        i === index ? { ...item, [name]: value } : item
      )
    );
  };

  const handleAddEntry = async () => {
    if (!newEntry.date_time) {
      alert('Date and time are required');
      return;
    }

    setLoading(true);
    try {
      const formattedEntry = {
        ...newEntry,
        date_time: formatDateTimeForAPI(newEntry.date_time)
      };
      
      const updatedInvestigations = [formattedEntry];
      const payload = { investigation_chart: updatedInvestigations };
      
      await updateIpd(id, payload);
      
      // Update both states
      setInvestigations(updatedInvestigations);
      setOriginalInvestigations(updatedInvestigations);
      
      setNewEntry({
        date_time: '',
        WBC: '',
        platlet: '',
        CRP: '',
        ESR: '',
        HB: '',
        SGOT: '',
        SGPT: '',
        urea: '',
        creatinine: '',
        unknown1: '',
        unknown2: '',
        unknown3: '',
        unknown4: '',
        unknown5: '',
      });
      
      alert('Investigation added successfully!');
    } catch (error) {
      console.error('Error adding investigation:', error);
      alert('Failed to add investigation');
      fetchInvestigationData();
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEntry = async (index) => {
    setLoading(true);
    try {
      const entryToUpdate = investigations[index];
      const originalDate = originalInvestigations[index]?.date_time || entryToUpdate.date_time;
      
      // Check if date_time is already in API format (DD-MM-YYYY HH:MM)
      const isAlreadyApiFormat = /^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/.test(entryToUpdate.date_time);
      
      const formattedEntry = {
        ...entryToUpdate,
        // Only format if it's not already in API format
        date_time: isAlreadyApiFormat ? entryToUpdate.date_time : formatDateTimeForAPI(entryToUpdate.date_time)
      };
      
      // If date_time is empty, use the original date
      if (!formattedEntry.date_time || formattedEntry.date_time.trim() === '') {
        formattedEntry.date_time = originalDate;
      }
      
      await updateInvestigation(id, index, formattedEntry);
      
      // Update both states with the properly formatted entry
      const updatedInvestigations = investigations.map((item, i) => 
        i === index ? formattedEntry : item
      );
      
      setInvestigations(updatedInvestigations);
      setOriginalInvestigations(updatedInvestigations);
      
      setEditingIndex(null);
      alert('Investigation updated successfully!');
    } catch (error) {
      console.error('Error updating investigation:', error);
      alert('Failed to update investigation');
      fetchInvestigationData();
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEntry = async (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    setLoading(true);
    try {
      await deleteInvestigation(id, index);
      
      const updatedInvestigations = investigations.filter((_, i) => i !== index);
      setInvestigations(updatedInvestigations);
      setOriginalInvestigations(updatedInvestigations);
      
    } catch (error) {
      console.error('Error deleting investigation:', error);
      alert('Failed to delete investigation');
      fetchInvestigationData();
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    const currentItem = investigations[index];
    
    // Check if the date is already in input format (YYYY-MM-DDTHH:MM)
    const isInputFormat = currentItem.date_time && currentItem.date_time.includes('T');
    
    setInvestigations(prev => 
      prev.map((item, i) => 
        i === index 
          ? {
              ...item,
              // Only convert if it's not already in input format
              date_time: isInputFormat ? item.date_time : formatDateTimeForInput(item.date_time)
            }
          : item
      )
    );
    setEditingIndex(index);
  };

  const cancelEditing = () => {
    // Revert to original data without refetching
    setInvestigations([...originalInvestigations]);
    setEditingIndex(null);
  };

  // Format datetime for display (shows as "DD MMM YYYY, HH:MM AM/PM")
  const formatDateTimeForDisplay = (dateString) => {
    if (!dateString) return '-';
    
    try {
      // Check if it's already in input format (YYYY-MM-DDTHH:MM)
      if (dateString.includes('T')) {
        const [datePart, timePart] = dateString.split('T');
        const [year, month, day] = datePart.split('-');
        dateString = `${day}-${month}-${year} ${timePart}`;
      }
      
      const parts = dateString.split(' ');
      const dateParts = parts[0].split('-');
      
      if (dateParts.length === 3) {
        const day = dateParts[0];
        const month = dateParts[1];
        const year = dateParts[2];
        
        const date = new Date(`${year}-${month}-${day}T00:00`);
        
        if (parts.length > 1) {
          const timeParts = parts[1].split(':');
          if (timeParts.length >= 2) {
            date.setHours(parseInt(timeParts[0]), parseInt(timeParts[1]));
          }
        }
        
        const options = { 
          day: '2-digit', 
          month: 'short', 
          year: 'numeric'
        };
        const formattedDate = formatDate(date);
        
        if (parts.length > 1) {
          const timeOptions = { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          };
          const formattedTime = date.toLocaleTimeString('en-US', timeOptions);
          return `${formattedDate}, ${formattedTime}`;
        }
        
        return formattedDate;
      }
    } catch (error) {
      console.error('Error formatting date for display:', error);
    }
    
    return dateString;
  };

  // Format datetime for input field (convert to YYYY-MM-DDTHH:MM for datetime-local input)
  const formatDateTimeForInput = (dateString) => {
    if (!dateString) return '';
    
    try {
      // If it's already in input format, return as is
      if (dateString.includes('T')) {
        return dateString;
      }
      
      const parts = dateString.split(' ');
      const dateParts = parts[0].split('-');
      
      if (dateParts.length === 3) {
        const day = dateParts[0];
        const month = dateParts[1];
        const year = dateParts[2];
        const time = parts.length > 1 ? parts[1] : '00:00';
        
        // Ensure time has seconds part for datetime-local input
        const timeWithSeconds = time.includes(':') && time.split(':').length === 2 
          ? `${time}:00` 
          : time;
        
        return `${year}-${month}-${day}T${timeWithSeconds}`;
      }
    } catch (error) {
      console.error('Error formatting date for input:', error);
    }
    
    return '';
  };

  // Format datetime for API (convert YYYY-MM-DDTHH:MM to DD-MM-YYYY HH:MM)
  const formatDateTimeForAPI = (dateString) => {
    if (!dateString) return '';
    
    try {
      // If it's already in API format, return as is
      if (/^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/.test(dateString)) {
        return dateString;
      }
      
      const dateTimeParts = dateString.split('T');
      const dateParts = dateTimeParts[0].split('-');
      
      if (dateParts.length === 3) {
        const year = dateParts[0];
        const month = dateParts[1];
        const day = dateParts[2];
        const time = dateTimeParts.length > 1 ? dateTimeParts[1] : '00:00';
        
        // Remove seconds if present
        const timeParts = time.split(':');
        const timeWithoutSeconds = `${timeParts[0]}:${timeParts[1]}`;
        
        return `${day}-${month}-${year} ${timeWithoutSeconds}`;
      }
    } catch (error) {
      console.error('Error formatting date for API:', error);
    }
    
    return dateString;
  };

  if (fetchLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
        <p className="text-lg">Loading investigation data...</p>
      </div>
    );
  }

  return (
    <div className={embedded ? "bg-gradient-to-br from-slate-50 via-purple-50/20 to-indigo-50/30 p-3 md:p-4" : "min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/20 to-indigo-50/30 p-3 md:p-5"}>
      <div className="max-w-7xl mx-auto space-y-3">
        {/* Header */}
        {!embedded && (
          <div className="flex justify-between items-center bg-white px-4 py-2.5 rounded-xl border border-gray-200/80 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-lg shadow-xs">
                <FlaskConical size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-800 leading-tight">Investigation Chart</h2>
                <p className="text-[11px] text-gray-500">Record and monitor patient investigation results</p>
              </div>
            </div>
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 hover:text-indigo-600 border border-gray-200 rounded-lg transition shadow-2xs"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={13} /> Back
            </button>
          </div>
        )}
        
        {!embedded && <IpdPatientInfo ipdId={id} />}

        {/* Add New Entry Form */}
        {isAddFormVisible && (
        <div className="bg-white rounded-xl p-3.5 shadow-xs border border-gray-200/80">
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-gray-100">
            <h3 className="text-xs font-bold text-gray-800 flex items-center gap-1.5 uppercase tracking-wide">
              <Plus size={14} className="text-indigo-600" /> Add New Investigation
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-8 gap-2 mb-3">
            <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-1 md:col-span-2 lg:col-span-2">
              <label className="text-[11px] font-semibold text-gray-600">
                Date & Time <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                name="date_time"
                value={newEntry.date_time}
                onChange={handleNewEntryChange}
                required
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">WBC</label>
              <input
                type="text"
                name="WBC"
                value={newEntry.WBC}
                onChange={handleNewEntryChange}
                placeholder="e.g. 7500"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">Platelet</label>
              <input
                type="text"
                name="platlet"
                value={newEntry.platlet}
                onChange={handleNewEntryChange}
                placeholder="e.g. 250000"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">CRP</label>
              <input
                type="text"
                name="CRP"
                value={newEntry.CRP}
                onChange={handleNewEntryChange}
                placeholder="e.g. 5.2"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">ESR</label>
              <input
                type="text"
                name="ESR"
                value={newEntry.ESR}
                onChange={handleNewEntryChange}
                placeholder="e.g. 15"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">HB</label>
              <input
                type="text"
                name="HB"
                value={newEntry.HB}
                onChange={handleNewEntryChange}
                placeholder="e.g. 13.5"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">SGOT</label>
              <input
                type="text"
                name="SGOT"
                value={newEntry.SGOT}
                onChange={handleNewEntryChange}
                placeholder="e.g. 32"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">SGPT</label>
              <input
                type="text"
                name="SGPT"
                value={newEntry.SGPT}
                onChange={handleNewEntryChange}
                placeholder="e.g. 28"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">Urea</label>
              <input
                type="text"
                name="urea"
                value={newEntry.urea}
                onChange={handleNewEntryChange}
                placeholder="Urea"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">Creatinine</label>
              <input
                type="text"
                name="creatinine"
                value={newEntry.creatinine}
                onChange={handleNewEntryChange}
                placeholder="Creatinine"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-500">Other 1</label>
              <input
                type="text"
                name="unknown1"
                value={newEntry.unknown1}
                onChange={handleNewEntryChange}
                placeholder="Other 1"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-500">Other 2</label>
              <input
                type="text"
                name="unknown2"
                value={newEntry.unknown2}
                onChange={handleNewEntryChange}
                placeholder="Other 2"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-500">Other 3</label>
              <input
                type="text"
                name="unknown3"
                value={newEntry.unknown3}
                onChange={handleNewEntryChange}
                placeholder="Other 3"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-500">Other 4</label>
              <input
                type="text"
                name="unknown4"
                value={newEntry.unknown4}
                onChange={handleNewEntryChange}
                placeholder="Other 4"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-500">Other 5</label>
              <input
                type="text"
                name="unknown5"
                value={newEntry.unknown5}
                onChange={handleNewEntryChange}
                placeholder="Other 5"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
          </div>

          <div>
            <button
              onClick={handleAddEntry}
              disabled={loading || !newEntry.date_time}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 inline-flex items-center gap-1.5 ${
                loading || !newEntry.date_time
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white cursor-pointer shadow-sm hover:shadow'
              }`}
            >
              <Plus size={14} />
              {loading ? 'Adding...' : 'Add Investigation'}
            </button>
          </div>
        </div>
        )}

        {/* Investigation Table */}
        {investigations.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border-2 border-dashed border-gray-200">
            <div className="text-4xl mb-2 opacity-40">📋</div>
            <h3 className="text-sm font-bold text-gray-700 mb-1">No Investigation Records</h3>
            <p className="text-xs text-gray-500">
              {embedded && !isAddFormVisible
                ? 'Click "+ Add Investigation" in the header to add a record'
                : 'Add your first investigation entry using the form above'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl overflow-hidden shadow-xs border border-gray-200/80">
            <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-indigo-600" />
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">
                  Investigation Records
                </h3>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-100 text-indigo-700 rounded-full">
                  {investigations.length}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gradient-to-r from-gray-50 to-indigo-50/30 border-b border-gray-200">
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[130px]">
                      Date & Time
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      WBC
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[65px]">
                      Platelet
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[55px]">
                      CRP
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[55px]">
                      ESR
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[55px]">
                      HB
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      SGOT
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      SGPT
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Urea
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[65px]">
                      Creatinine
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Other 1
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Other 2
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Other 3
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Other 4
                    </th>
                    <th className="px-2.5 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[60px]">
                      Other 5
                    </th>
                    <th className="px-3 py-2 text-center font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[120px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {investigations.map((entry, index) => (
                    <tr
                      key={index}
                      className={`transition-colors ${
                        editingIndex === index ? 'bg-indigo-50/50' : 'hover:bg-indigo-50/20'
                      }`}
                    >
                      <td className="px-3 py-1.5 text-gray-800 font-medium whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="datetime-local"
                            name="date_time"
                            value={entry.date_time || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-gray-800">
                            {formatDateTimeForDisplay(entry.date_time)}
                          </span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="WBC"
                            value={entry.WBC || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.WBC || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="platlet"
                            value={entry.platlet || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.platlet || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="CRP"
                            value={entry.CRP || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.CRP || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="ESR"
                            value={entry.ESR || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.ESR || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="HB"
                            value={entry.HB || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.HB || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="SGOT"
                            value={entry.SGOT || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.SGOT || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="SGPT"
                            value={entry.SGPT || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.SGPT || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="urea"
                            value={entry.urea || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.urea || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="creatinine"
                            value={entry.creatinine || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.creatinine || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="unknown1"
                            value={entry.unknown1 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.unknown1 || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="unknown2"
                            value={entry.unknown2 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.unknown2 || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="unknown3"
                            value={entry.unknown3 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.unknown3 || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="unknown4"
                            value={entry.unknown4 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.unknown4 || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-2.5 py-1.5 text-gray-700 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="unknown5"
                            value={entry.unknown5 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            className="w-full px-1.5 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span>{entry.unknown5 || <span className="text-gray-300">-</span>}</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5">
                        {editingIndex === index ? (
                          <div className="flex gap-1.5 justify-center whitespace-nowrap">
                            <button
                              onClick={() => handleUpdateEntry(index)}
                              disabled={loading}
                              title="Save changes"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded shadow-2xs transition disabled:opacity-50"
                            >
                              <Check size={12} /> Save
                            </button>
                            <button
                              onClick={cancelEditing}
                              disabled={loading}
                              title="Cancel editing"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium bg-gray-500 hover:bg-gray-600 text-white rounded shadow-2xs transition disabled:opacity-50"
                            >
                              <X size={12} /> Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-1.5 justify-center whitespace-nowrap">
                            <button
                              onClick={() => startEditing(index)}
                              title="Edit entry"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 rounded transition shadow-2xs"
                            >
                              <Pencil size={11} /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(index)}
                              disabled={loading}
                              title="Delete entry"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/80 rounded transition shadow-2xs disabled:opacity-50"
                            >
                              <Trash2 size={11} /> Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to edit or delete investigation records."
      />
    </div>
  );
};

export default InvestigationChartTable;