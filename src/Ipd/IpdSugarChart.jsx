import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Pencil, 
  Trash2, 
  Check, 
  X, 
  HeartPulse, 
  Activity 
} from 'lucide-react';
import { 
  updateSugarChart, 
  deleteSugarChart, 
  updateIpd,
  getIpdById
} from '../services/ipd.services';
import IpdPatientInfo from './IpdCommonInfo';

const BPSugarChartTable = ({ embedded = false, showAddForm } = {}) => {
  const { id } = useParams();
  let navigate = useNavigate()
  const isAddFormVisible = showAddForm !== undefined ? showAddForm : true;
  const [records, setRecords] = useState([]);
  const [originalRecords, setOriginalRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [editingIndex, setEditingIndex] = useState(null);
  const [newEntry, setNewEntry] = useState({
    date_time: '',
    BP: '',
    PR: '',
    SPO2: '',
    Sugar: '',
    Other: ''
  });

  useEffect(() => {
    if (id) {
      fetchChartData();
    }
  }, [id]);

  const fetchChartData = async () => {
    setFetchLoading(true);
    try {
      const response = await getIpdById(id);
      if (response.data && response.data.bp_sugar_chart) {
        setRecords(response.data.bp_sugar_chart);
        setOriginalRecords(response.data.bp_sugar_chart);
      } else {
        setRecords([]);
        setOriginalRecords([]);
      }
    } catch (error) {
      console.error('Error fetching BP/Sugar chart data:', error);
      alert('Failed to fetch BP/Sugar chart data');
      setRecords([]);
      setOriginalRecords([]);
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
    setRecords(prev => 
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
      
      const updatedRecords = [...records, formattedEntry];
      const payload = { bp_sugar_chart: updatedRecords };
      
      await updateIpd(id, payload);
      
      // Update both states
      setRecords(updatedRecords);
      setOriginalRecords(updatedRecords);
      
      // Reset form
      setNewEntry({
        date_time: '',
        BP: '',
        PR: '',
        SPO2: '',
        Sugar: '',
        Other: ''
      });
      
      alert('Record added successfully!');
    } catch (error) {
      console.error('Error adding record:', error);
      alert('Failed to add record');
      fetchChartData();
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEntry = async (index) => {
    setLoading(true);
    try {
      const entryToUpdate = records[index];
      const originalDate = originalRecords[index]?.date_time || entryToUpdate.date_time;
      
      // Format date for API
      const formattedEntry = {
        ...entryToUpdate,
        date_time: formatDateTimeForAPI(entryToUpdate.date_time)
      };
      
      // If date_time is empty or invalid, use the original date
      if (!formattedEntry.date_time || formattedEntry.date_time.trim() === '') {
        formattedEntry.date_time = originalDate;
      }
      
      await updateSugarChart(id, index, formattedEntry);
      
      // Update both states with the properly formatted entry
      const updatedRecords = records.map((item, i) => 
        i === index ? formattedEntry : item
      );
      
      setRecords(updatedRecords);
      setOriginalRecords(updatedRecords);
      
      setEditingIndex(null);
      alert('Record updated successfully!');
    } catch (error) {
      console.error('Error updating record:', error);
      alert('Failed to update record');
      fetchChartData();
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEntry = async (index) => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    setLoading(true);
    try {
      await deleteSugarChart(id, index);
      
      const updatedRecords = records.filter((_, i) => i !== index);
      setRecords(updatedRecords);
      setOriginalRecords(updatedRecords);
      
      alert('Record deleted successfully!');
    } catch (error) {
      console.error('Error deleting record:', error);
      alert('Failed to delete record');
      fetchChartData();
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (index) => {
    const currentItem = records[index];
    
    setRecords(prev => 
      prev.map((item, i) => 
        i === index 
          ? {
              ...item,
              date_time: formatDateTimeForInput(item.date_time)
            }
          : item
      )
    );
    setEditingIndex(index);
  };

  const cancelEditing = () => {
    // Revert to original data without refetching
    setRecords([...originalRecords]);
    setEditingIndex(null);
  };

  // Format datetime for display (shows as "DD/MM/YYYY, HH:MM AM/PM")
  const formatDateTimeForDisplay = (dateString) => {
    if (!dateString) return '-';
    
    try {
      // Check if it's already in input format (YYYY-MM-DDTHH:MM)
      if (dateString.includes('T')) {
        const [datePart, timePart] = dateString.split('T');
        const [year, month, day] = datePart.split('-');
        const [hour, minute] = timePart.split(':');
        
        const date = new Date(year, month - 1, day, hour, minute);
        return formatDateToDisplay(date);
      }
      
      // Parse DD/MM/YYYY HH:MM format
      const [datePart, timePart] = dateString.split(' ');
      const [day, month, year] = datePart.split('/');
      const [hourStr, minute] = timePart.split(':');
      const period = timePart.includes('PM') ? 'PM' : 'AM';
      
      let hour = parseInt(hourStr);
      if (period === 'PM' && hour < 12) hour += 12;
      if (period === 'AM' && hour === 12) hour = 0;
      
      const date = new Date(year, month - 1, day, hour, minute);
      return formatDateToDisplay(date);
    } catch (error) {
      console.error('Error formatting date for display:', error);
    }
    
    return dateString;
  };

  // Helper function to format date for display
  const formatDateToDisplay = (date) => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const period = hours >= 12 ? 'PM' : 'AM';
    
    hours = hours % 12 || 12;
    const formattedHours = hours.toString().padStart(2, '0');
    
    return `${day}/${month}/${year}, ${formattedHours}:${minutes} ${period}`;
  };

  // Format datetime for input field (convert to YYYY-MM-DDTHH:MM for datetime-local input)
  const formatDateTimeForInput = (dateString) => {
    if (!dateString) return '';
    
    try {
      // If it's already in input format, return as is
      if (dateString.includes('T')) {
        return dateString;
      }
      
      // Parse DD/MM/YYYY HH:MM AM/PM format
      const [datePart, timePartWithPeriod] = dateString.split(' ');
      const [day, month, year] = datePart.split('/');
      
      // Extract time and period
      const timeMatch = timePartWithPeriod.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (!timeMatch) return '';
      
      let [_, hourStr, minuteStr, period] = timeMatch;
      let hour = parseInt(hourStr);
      const minute = minuteStr;
      
      // Convert 12-hour format to 24-hour format
      if (period && period.toUpperCase() === 'PM' && hour < 12) {
        hour += 12;
      }
      if (period && period.toUpperCase() === 'AM' && hour === 12) {
        hour = 0;
      }
      
      const formattedHour = hour.toString().padStart(2, '0');
      const formattedMinute = minute.padStart(2, '0');
      
      return `${year}-${month}-${day}T${formattedHour}:${formattedMinute}`;
    } catch (error) {
      console.error('Error formatting date for input:', error);
    }
    
    return '';
  };

  // Format datetime for API (convert YYYY-MM-DDTHH:MM to DD/MM/YYYY HH:MM AM/PM)
  const formatDateTimeForAPI = (dateString) => {
    if (!dateString) return '';
    
    try {
      // If it's already in API format (DD/MM/YYYY), return as is
      if (dateString.includes('/')) {
        // But might be missing period, so check and format properly
        const [datePart, timePart] = dateString.split(' ');
        if (datePart && timePart && !timePart.includes('AM') && !timePart.includes('PM')) {
          // Add period if missing
          const [hourStr, minuteStr] = timePart.split(':');
          let hour = parseInt(hourStr);
          const minute = minuteStr;
          const period = hour >= 12 ? 'PM' : 'AM';
          
          hour = hour % 12 || 12;
          const formattedHour = hour.toString().padStart(2, '0');
          
          return `${datePart} ${formattedHour}:${minute} ${period}`;
        }
        return dateString;
      }
      
      // Format from input format (YYYY-MM-DDTHH:MM)
      const [datePart, timePart] = dateString.split('T');
      const [year, month, day] = datePart.split('-');
      
      const [hourStr, minuteStr] = timePart.split(':');
      let hour = parseInt(hourStr);
      const minute = minuteStr;
      
      // Convert to 12-hour format with AM/PM
      const period = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12 || 12;
      const formattedHour = hour.toString().padStart(2, '0');
      
      return `${day}/${month}/${year} ${formattedHour}:${minute} ${period}`;
    } catch (error) {
      console.error('Error formatting date for API:', error);
    }
    
    return dateString;
  };

  if (fetchLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
        <p className="text-lg">Loading BP/Sugar chart data...</p>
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
              <div className="p-2 bg-gradient-to-br from-rose-500 to-indigo-600 text-white rounded-lg shadow-xs">
                <HeartPulse size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-800 leading-tight">Blood Pressure and Sugar Chart</h2>
                <p className="text-[11px] text-gray-500">Record and monitor patient vital signs (BP, Pulse, SPO2, Sugar)</p>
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
              <Plus size={14} className="text-indigo-600" /> Add New Vital Signs Record
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-3">
            <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-1 md:col-span-2">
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
              <label className="text-[11px] font-semibold text-gray-600">Blood Pressure</label>
              <input
                type="text"
                name="BP"
                value={newEntry.BP}
                onChange={handleNewEntryChange}
                placeholder="e.g. 120/80"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">Pulse Rate (BPM)</label>
              <input
                type="text"
                name="PR"
                value={newEntry.PR}
                onChange={handleNewEntryChange}
                placeholder="e.g. 72"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">SPO2 (%)</label>
              <input
                type="text"
                name="SPO2"
                value={newEntry.SPO2}
                onChange={handleNewEntryChange}
                placeholder="e.g. 98"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">Blood Sugar (mg/dL)</label>
              <input
                type="text"
                name="Sugar"
                value={newEntry.Sugar}
                onChange={handleNewEntryChange}
                placeholder="e.g. 120"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
            <div className="flex flex-col gap-0.5 col-span-2 sm:col-span-3 md:col-span-6">
              <label className="text-[11px] font-semibold text-gray-600">Other Notes</label>
              <input
                type="text"
                name="Other"
                value={newEntry.Other}
                onChange={handleNewEntryChange}
                placeholder="Additional observations..."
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
              {loading ? 'Adding...' : 'Add Vital Record'}
            </button>
          </div>
        </div>
        )}

        {/* Records Table */}
        {records.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border-2 border-dashed border-gray-200">
            <div className="text-4xl mb-2 opacity-40">📊</div>
            <h3 className="text-sm font-bold text-gray-700 mb-1">No BP/Sugar Records</h3>
            <p className="text-xs text-gray-500">
              {embedded && !isAddFormVisible
                ? 'Click "+ Add Vital Record" in the header to add a record'
                : 'Add your first vital signs record using the form above'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl overflow-hidden shadow-xs border border-gray-200/80">
            <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={15} className="text-indigo-600" />
                <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">
                  Vital Signs Records
                </h3>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-100 text-indigo-700 rounded-full">
                  {records.length}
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
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[70px]">
                      BP
                    </th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[70px]">
                      PR (BPM)
                    </th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[70px]">
                      SPO2 (%)
                    </th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[80px]">
                      Sugar
                    </th>
                    <th className="px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[140px]">
                      Other Notes
                    </th>
                    <th className="px-3 py-2 text-center font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap min-w-[110px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {records.map((entry, index) => (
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
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="BP"
                            value={entry.BP || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            placeholder="120/80"
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className={`font-semibold ${entry.BP ? 'text-blue-600' : 'text-gray-300'}`}>
                            {entry.BP || '-'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="PR"
                            value={entry.PR || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            placeholder="72"
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className={`font-semibold ${entry.PR ? 'text-emerald-600' : 'text-gray-300'}`}>
                            {entry.PR || '-'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="SPO2"
                            value={entry.SPO2 || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            placeholder="98"
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className={`font-semibold ${entry.SPO2 ? 'text-cyan-600' : 'text-gray-300'}`}>
                            {entry.SPO2 || '-'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="Sugar"
                            value={entry.Sugar || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            placeholder="120"
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className={`font-semibold ${entry.Sugar ? 'text-purple-600' : 'text-gray-300'}`}>
                            {entry.Sugar || '-'}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">
                        {editingIndex === index ? (
                          <input
                            type="text"
                            name="Other"
                            value={entry.Other || ''}
                            onChange={(e) => handleEditChange(e, index)}
                            placeholder="Additional notes"
                            className="w-full px-2 py-0.5 text-xs h-6 border border-indigo-300 rounded outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                          />
                        ) : (
                          <span className="max-w-[220px] truncate inline-block text-gray-700" title={entry.Other || ''}>
                            {entry.Other || <span className="text-gray-300">-</span>}
                          </span>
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
                              title="Edit record"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 rounded transition shadow-2xs"
                            >
                              <Pencil size={11} /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(index)}
                              disabled={loading}
                              title="Delete record"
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
    </div>
  );
};

export default BPSugarChartTable;