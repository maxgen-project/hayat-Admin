// DischargeForm.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Printer, ArrowLeft, User } from 'lucide-react';

import DischargeConditionSection from './DischargeConditionSection';
import DiagnosisSection from './DiagnosisSection';
import ClinicalNotesSection from './ClinicalNotesSection';
import TreatmentChartSection from './TreatmentChartSection';
import RxSection from './RxSection';
import AdviceSection from './AdviceSection';
import NotesSection from './NoteSection';
import AdditionalFieldsSection from './AdditionalFieldsSection';
import InvestigationSection from './InvestigationSection';

import { useDischargeForm } from './useDischargeForm';
import { createDischargeIpd, getDischargeByIpdId, getDischargeByIpdRecordId, updateDischargeIpd } from '../../services/ipd.services';
import { getBeds } from '../../services/bed.services';
import { getDoctors } from '../../services/doctor.services';
import { handleDischargePrint } from '../../utils/dischargePrint';
import DateTime12Picker, { format12Hour } from './DateTime12Picker';
import { parseDate } from '../../utils/dateUtils';

const DischargeForm = ({ ipdId: propIpdId, dischargeId: propDischargeId, embedded = false, onSaved } = {}) => {
  const params = useParams();
  const ipdId = propIpdId ?? params.ipdId;
  const dischargeId = propDischargeId ?? params.dischargeId;
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [beds, setBeds] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [isEditMode, setIsEditMode] = useState(Boolean(dischargeId));
  const [isIpdMode, setIsIpdMode] = useState(Boolean(ipdId && !dischargeId));

  useEffect(() => {
    const path = location.pathname;
    if (dischargeId || path.includes('/edit/')) {
      setIsEditMode(true);
      setIsIpdMode(false);
    } else if (ipdId || path.includes('/ipd/')) {
      setIsIpdMode(true);
      setIsEditMode(false);
    } else {
      setIsIpdMode(false);
      setIsEditMode(false);
    }
  }, [location, dischargeId, ipdId]);

  const {
    formData,
    setFormData,
    opinions,
    setOpinions,
    diagnoses,
    medicines,
    setMedicines,
    ipdLoading,
    handlers
  } = useDischargeForm(ipdId, dischargeId, !!dischargeId);

  useEffect(() => {
    fetchBeds();
    fetchDoctors();
    checkEditMode();
  }, [dischargeId]);

  const checkEditMode = () => {
    if (dischargeId) {
      setIsEditMode(true);
      fetchDischargeData(dischargeId);
    }
  };

  const deduplicateTreatments = (items) => {
    if (!Array.isArray(items)) return [];
    const seen = new Set();
    return items.filter((item) => {
      if (!item) return false;
      const medId = typeof item.medicine_data === 'object' ? (item.medicine_data?.id || item.medicine_data) : item.medicine_data;
      const medName = String(item.medicine_name || (typeof item.medicine_data === 'object' ? item.medicine_data?.medicine_name : '') || '').toLowerCase().trim();
      const dateTime = String(item.date_time || '').trim();
      const dosage = String(item.dosage || '').trim();
      const status = String(item.status || '').toLowerCase().trim();

      const key = `${medId || medName}_${dateTime}_${dosage}_${status}`;

      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  };

  const fetchDischargeData = async (id) => {
    try {
      setFetchLoading(true);
      let response;
      try {
        response = await getDischargeByIpdId(id);
        if (response && (response.status === "invalid data" || response === "Invalid" || response.status === "error" || response.detail === "Not found.")) {
          response = null;
        }
      } catch {
        response = null;
      }

      if (!response) {
        const matched = await getDischargeByIpdRecordId(id);
        if (matched && matched.id) {
          try {
            response = await getDischargeByIpdId(matched.id);
          } catch {
            response = matched;
          }
        }
      }

      const data = response?.data?.data || response?.data || response;
      const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        const d = parseDate(dateString);
        if (!d || isNaN(d.getTime())) return '';
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
      };
      const pickDischargeDate = (...candidates) => {
        const list = candidates.filter(Boolean);
        const withTime = list.find(c => {
          const s = String(c).trim();
          return s.includes(':') || /am|pm/i.test(s);
        });
        return withTime || list[0] || null;
      };
      const initialDischarge = formatDateForInput(pickDischargeDate(data.date, data.datetime_discharge, data.discharge_date)) || getCurrentDateTimeLocal();

      setFormData(prev => {
        const clearedState = {
          ...prev,
          treatment_chart: [],
          Rx: [],
          diagnosis: [],
          clinical_notes: [],
          adviced: [],
          Note: [],
          investigations: [],
          next_visit: [],
          diet: []
        };
        return {
          ...clearedState,
          ...data,
          datetime_admission: formatDateForInput(data.datetime_admission) || getCurrentDateTimeLocal(),
          date: initialDischarge,
          datetime_discharge: initialDischarge,
          sr_no: data.sr_no || '',
          bed_data: data.bed_data?.id || null,
          doctor_data: data.doctor_data?.id || null,
          staff_data: data.staff_data?.id || null,
          patient_name: data.patient_name || '',
          age: data.age || '',
          gender: data.gender || '',
          address: data.address || '',
          mobile: data.mobile || '',
          diagnosis: data.diagnosis?.map(d => {
            const diagId = d.diagnosis_data?.id || (typeof d.diagnosis_data === 'number' ? d.diagnosis_data : d.id);
            const name = d.diagnosis_data?.diagnosis_name || d.diagnosis_data?.name || d.diagnosis_name || d.name || '';
            return {
              id: d.id,
              diagnosis_data: diagId,
              name: name
            };
          }) || [],
          clinical_notes: data.clinical_notes?.map(c => {
            const opId = c.opinion_data?.id || (typeof c.opinion_data === 'number' ? c.opinion_data : c.id);
            const name = c.opinion_data?.opinion_name || c.opinion_data?.name || c.opinion_name || c.name || '';
            return {
              id: c.id,
              opinion_data: opId,
              name: name
            };
          }) || [],
          adviced: data.adviced?.map(a => {
            const opId = a.opinion_details_data?.id || (typeof a.opinion_details_data === 'number' ? a.opinion_details_data : (a.opinion_data || a.id));
            const name = a.opinion_details_data?.opinion_name || a.opinion_details_data?.name || a.opinion_name || a.name || '';
            return {
              id: a.id,
              opinion_details_data: opId,
              name: name
            };
          }) || [],
          Note: data.Note?.map(n => {
            const opId = n.opinion_details_data?.id || (typeof n.opinion_details_data === 'number' ? n.opinion_details_data : (n.opinion_data || n.id));
            const name = n.opinion_details_data?.opinion_name || n.opinion_details_data?.name || n.opinion_name || n.name || '';
            return {
              id: n.id,
              opinion_details_data: opId,
              name: name
            };
          }) || [],
          treatment_chart: deduplicateTreatments(data.treatment_chart?.map(t => ({
            id: t.id,
            medicine_data: t.medicine_data?.id || t.medicine_data,
            medicine_name: t.medicine_data?.medicine_name || t.medicine_name || '',
            dosage: t.dosage,
            date_time: t.date_time,
            status: t.status,
            quantity: t.quantity
          })) || []),
          Rx: data.Rx?.map(r => ({
            id: r.id,
            medicine_data: r.medicine_data?.id || r.medicine_data,
            medicine_name: r.medicine_data?.medicine_name || r.medicine_data?.name || r.medicine_name || r.name || '',
            doses: r.doses || r.dosage || '',
            intake_type: r.intake_type || r.meal_time || 'After Meal',
            quantity: r.quantity || 1
          })) || [],
          investigations: data.investigation ? data.investigation.split('\n').filter(Boolean).map(i => i.trim()) : [],
          next_visit: data.next_visit ? data.next_visit.split('\n').filter(Boolean).map(i => i.trim()) : [],
          diet: data.diet
            ? (Array.isArray(data.diet) ? data.diet.map(d => d.name || d.diet_name || d).filter(Boolean) : String(data.diet).split(/[\n,]+/).map(s => s.trim()).filter(Boolean))
            : (data.dd_note ? String(data.dd_note).split(/[\n,]+/).map(s => s.trim()).filter(Boolean) : []),
          dd_note: data.dd_note || (Array.isArray(data.diet) ? data.diet.map(d => d.name || d.diet_name || d).join(', ') : '') || ''
        };
      });

      // Synchronize opinions
      if (typeof setOpinions === 'function') {
        const extraOpinions = [];
        const seenIds = new Set();
        [...(data.adviced || []), ...(data.Note || []), ...(data.clinical_notes || [])].forEach(item => {
          const op = (item.opinion_details_data && typeof item.opinion_details_data === 'object')
            ? item.opinion_details_data
            : ((item.opinion_data && typeof item.opinion_data === 'object') ? item.opinion_data : null);
          const opId = op?.id || (typeof item.opinion_details_data === 'number' ? item.opinion_details_data : (typeof item.opinion_data === 'number' ? item.opinion_data : null));
          const opName = op?.opinion_name || op?.name || item.opinion_name || item.name;
          if (opId && opName && !seenIds.has(Number(opId))) {
            seenIds.add(Number(opId));
            extraOpinions.push({
              id: Number(opId),
              name: opName,
              label: opName
            });
          }
        });
        if (extraOpinions.length > 0) {
          setOpinions(prev => {
            const existingIds = new Set(prev.map(p => Number(p.id)));
            const toAdd = extraOpinions.filter(eo => !existingIds.has(Number(eo.id)));
            return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
          });
        }
      }

      // Synchronize medicines
      if (typeof setMedicines === 'function') {
        const extraMedicines = [];
        const seenMedIds = new Set();
        [...(data.treatment_chart || []), ...(data.Rx || [])].forEach(item => {
          const medObj = (item.medicine_data && typeof item.medicine_data === 'object') ? item.medicine_data : null;
          const medId = medObj?.id || (typeof item.medicine_data === 'number' ? item.medicine_data : null);
          const medName = medObj?.medicine_name || medObj?.name || item.medicine_name || item.name;
          if (medId && medName && !seenMedIds.has(Number(medId))) {
            seenMedIds.add(Number(medId));
            extraMedicines.push({
              id: Number(medId),
              name: medName,
              medicine_name: medName,
              label: medName,
              dosage: item.dosage || item.doses,
              quantity: item.quantity
            });
          }
        });
        if (extraMedicines.length > 0) {
          setMedicines(prev => {
            const existingIds = new Set(prev.map(p => Number(p.id)));
            const toAdd = extraMedicines.filter(em => !existingIds.has(Number(em.id)));
            return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
          });
        }
      }
    } catch (error) {
      console.error('Error fetching discharge data:', error);
      toast.error('Failed to fetch discharge data');
    } finally {
      setFetchLoading(false);
    }
  };

  const fetchBeds = async () => {
    try {
      const response = await getBeds();
      const bedsData = response.data || response;
      setBeds(Array.isArray(bedsData) ? bedsData : []);
    } catch (error) {
      console.error('Error fetching beds:', error);
    }
  };

  const fetchDoctors = async () => {
    try {
      const response = await getDoctors();
      const doctorsData = response.data || response;
      setDoctors(Array.isArray(doctorsData) ? doctorsData : []);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const getCurrentDateTimeLocal = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const formatDateForAPI = (datetimeLocal, includeSeconds = false) => {
    if (!datetimeLocal) return null;
    const d = parseDate(datetimeLocal);
    if (!d || isNaN(d.getTime())) {
      if (typeof datetimeLocal === 'string' && datetimeLocal.includes('T')) {
        const [date, time] = datetimeLocal.split('T');
        return includeSeconds ? `${date} ${time}:00` : `${date} ${time}`;
      }
      return datetimeLocal;
    }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds() || 0).padStart(2, '0');
    return includeSeconds ? `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}` : `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let nextValue = value;
    if (name === "mobile") {
      nextValue = String(value ?? "").replace(/\D/g, "").slice(0, 10);
    }
    if (name === "date" || name === "datetime_discharge") {
      setFormData(prev => ({
        ...prev,
        date: nextValue,
        datetime_discharge: nextValue
      }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: nextValue }));
  };

  const handleBedChange = (e) => {
    const bedId = parseInt(e.target.value);
    const selectedBed = beds.find(bed => bed.id === bedId);
    setFormData(prev => ({ ...prev, bed_data: selectedBed?.id || null }));
  };

  const handleDoctorChange = (e) => {
    const doctorId = parseInt(e.target.value);
    const selectedDoctor = doctors.find(doc => doc.id === doctorId);
    setFormData(prev => ({ ...prev, doctor_data: selectedDoctor?.id || null }));
  };

  // Prevent Enter key in inputs/selects from submitting the form / printing
  const handleFormKeyDown = (e) => {
    if (e.key === 'Enter') {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'select') {
        e.preventDefault();
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const mobileDigits = String(formData.mobile || "").replace(/\D/g, "");
      if (!mobileDigits || mobileDigits.length !== 10) {
        toast.error('Mobile number must be exactly 10 digits');
        setLoading(false);
        return;
      }
      if (!formData.patient_name || !formData.age || !formData.gender || !formData.mobile || !formData.address || !formData.bed_data || !formData.doctor_data) {
        toast.error('Please fill all required fields');
        setLoading(false);
        return;
      }

      const formattedDischarge = formatDateForAPI(formData.date || formData.datetime_discharge, true);

      const payload = {
        ...formData,
        ipd_data: ipdId ? parseInt(ipdId) : null,
        datetime_admission: formatDateForAPI(formData.datetime_admission, false),
        date: formattedDischarge,
        datetime_discharge: formattedDischarge,
        discharge_date: formattedDischarge,
        sr_no: formData.sr_no || '',
        investigation: formData.investigations.join('\n') || null,
        next_visit: formData.next_visit.join('\n') || null,
        dd_note: (formData.diet && formData.diet.length > 0) ? formData.diet.join(', ') : (formData.dd_note || null),
        age: parseInt(formData.age),
        diagnosis: formData.diagnosis.map(d => ({
          diagnosis_data: typeof d.diagnosis_data === 'object' ? (d.diagnosis_data?.id || d.diagnosis_data) : Number(d.diagnosis_data)
        })).filter(d => !isNaN(d.diagnosis_data) && d.diagnosis_data > 0),
        clinical_notes: formData.clinical_notes.map(c => ({
          opinion_data: typeof c.opinion_data === 'object' ? (c.opinion_data?.id || c.opinion_data) : Number(c.opinion_data)
        })).filter(c => !isNaN(c.opinion_data) && c.opinion_data > 0),
        adviced: formData.adviced.map(a => ({
          opinion_details_data: typeof a.opinion_details_data === 'object' ? (a.opinion_details_data?.id || a.opinion_details_data) : Number(a.opinion_details_data)
        })).filter(a => !isNaN(a.opinion_details_data) && a.opinion_details_data > 0),
        Note: formData.Note.map(n => ({
          opinion_details_data: typeof n.opinion_details_data === 'object' ? (n.opinion_details_data?.id || n.opinion_details_data) : Number(n.opinion_details_data)
        })).filter(n => !isNaN(n.opinion_details_data) && n.opinion_details_data > 0),
        Rx: formData.Rx.map(r => ({
          medicine_data: typeof r.medicine_data === 'object' ? (r.medicine_data?.id || r.medicine_data) : Number(r.medicine_data),
          doses: r.doses,
          intake_type: r.intake_type || "After Meal",
          quantity: r.quantity ? String(r.quantity) : "1"
        }))
      };

      if (isEditMode) {
        const newTreatments = formData.treatment_chart.filter(t => !t.id);
        if (newTreatments.length > 0) {
          payload.treatment_chart = newTreatments.map(t => ({
            medicine_data: typeof t.medicine_data === 'object' ? (t.medicine_data?.id || t.medicine_data) : t.medicine_data,
            dosage: t.dosage,
            date_time: t.date_time,
            status: t.status || "",
            quantity: t.quantity || ""
          }));
        }
      } else {
        payload.treatment_chart = deduplicateTreatments(formData.treatment_chart).map(t => ({
          medicine_data: typeof t.medicine_data === 'object' ? (t.medicine_data?.id || t.medicine_data) : t.medicine_data,
          dosage: t.dosage,
          date_time: t.date_time,
          status: t.status || "",
          quantity: t.quantity || ""
        }));
      }

      Object.keys(payload).forEach(key => {
        if (payload[key] === undefined || payload[key] === null) delete payload[key];
      });

      let res;
      if (isEditMode) {
        res = await updateDischargeIpd(dischargeId, payload);
        toast.success('Discharge certificate updated successfully!');
      } else {
        res = await createDischargeIpd(payload);
        toast.success('Patient discharged successfully!');
      }

      try {
        const savedId = isEditMode ? dischargeId : (res.data?.id || res.id);
        if (savedId) {
          const fullData = await getDischargeByIpdId(savedId);
          const printData = fullData.data || fullData;
          if (printData && Array.isArray(printData.treatment_chart)) {
            printData.treatment_chart = deduplicateTreatments(printData.treatment_chart);
          }
          if (formattedDischarge) {
            printData.date = formattedDischarge;
            printData.datetime_discharge = formattedDischarge;
            printData.discharge_date = formattedDischarge;
          }
          handleDischargePrint(printData);
        }
      } catch (printError) {
        console.error('Error triggering print:', printError);
        toast.error('Saved successfully, but failed to trigger print dialog');
      }

      if (embedded) {
        if (onSaved) onSaved(res.data?.id || res.id || dischargeId);
      } else {
        setTimeout(() => navigate('/discharge-ipd'), 1500);
      }
    } catch (error) {
      console.error('Error saving discharge:', error);
      toast.error(error.response?.data?.message || 'Failed to save discharge');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => navigate(-1);

  if (fetchLoading || ipdLoading) {
    return (
      <div className={embedded ? "bg-gray-50 flex items-center justify-center py-12" : "min-h-screen bg-gray-50 flex items-center justify-center"}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-3 text-xs text-gray-600">
            {ipdLoading ? 'Loading IPD patient data...' : 'Loading discharge data...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "bg-gray-50/50 py-2 px-2 sm:px-3" : "min-h-screen bg-gray-50/50 py-3 px-2 sm:px-4"}>
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 max-w-5xl mx-auto p-2.5 sm:p-3.5">
        {/* Header */}
        <div className="flex justify-between items-center mb-3 pb-2 border-b border-gray-200">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-gray-800">
              {isEditMode ? 'Edit Discharge Certificate' : ipdId ? 'Discharge IPD Patient' : 'New Discharge Certificate'}
            </h2>
            {ipdId && !isEditMode && (
              <p className="text-xs text-green-600 mt-0.5">✨ Patient data auto-filled from IPD record</p>
            )}
          </div>
          {!embedded && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-2.5 py-1 text-xs text-gray-600 hover:text-gray-900 border border-gray-300 rounded-md bg-white hover:bg-gray-50 flex items-center gap-1 transition-all"
            >
              <ArrowLeft size={14} />
              Back
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="space-y-1.5">
          {/* Patient & Admission Details - Compact Card */}
          <div className="bg-gray-50/70 p-2.5 rounded-md border border-gray-200 mb-2">
            <h3 className="text-xs font-bold text-gray-700 mb-2 flex items-center">
              <User size={14} className="mr-1.5 text-blue-600" />
              Patient & Admission Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Patient Name *</label>
                <input
                  type="text"
                  name="patient_name"
                  value={formData.patient_name || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                  placeholder="Patient name"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Age *</label>
                <input
                  type="number"
                  name="age"
                  value={formData.age || ''}
                  onChange={handleInputChange}
                  required
                  min="0"
                  max="150"
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                  placeholder="Age"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Gender *</label>
                <select
                  name="gender"
                  value={formData.gender || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Mobile *</label>
                <input
                  type="tel"
                  name="mobile"
                  maxLength="10"
                  value={formData.mobile || ''}
                  onChange={handleInputChange}
                  required
                  pattern="[0-9]{10}"
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                  placeholder="10 digit mobile"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Address *</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address || ''}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                  placeholder="Enter address"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Bed *</label>
                <select
                  value={formData.bed_data || ''}
                  onChange={handleBedChange}
                  required
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                >
                  <option value="">Select Bed</option>
                  {beds
                    .filter(b => String(b.status || "").toLowerCase().trim() !== "occupied" || b.id === Number(formData.bed_data))
                    .map(bed => (
                      <option key={bed.id} value={bed.id}>{bed.name} - {bed.bed_number} ({bed.status})</option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Doctor *</label>
                <select
                  value={formData.doctor_data || ''}
                  onChange={handleDoctorChange}
                  required
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                >
                  <option value="">Select Doctor</option>
                  {doctors.map(doctor => (
                    <option key={doctor.id} value={doctor.id}>{doctor.doctor_name} {doctor.specialization_id ? `- ${doctor.specialization_id.specialization_name}` : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Admission Date *</label>
                <DateTime12Picker
                  name="datetime_admission"
                  value={formData.datetime_admission || ""}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Discharge Date *</label>
                <DateTime12Picker
                  name="date"
                  value={formData.date || getCurrentDateTimeLocal()}
                  onChange={handleInputChange}
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">SR No.</label>
                <input
                  type="text"
                  name="sr_no"
                  value={formData.sr_no || ''}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                  placeholder="SR number"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">Type Of Discharge</label>
                <select
                  name="type_of_discharge"
                  value={formData.type_of_discharge || ""}
                  onChange={handleInputChange}
                  className="w-full rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
                >
                  <option value="" disabled>Select discharge type</option>
                  <option value="Discharge">Discharge</option>
                  <option value="Discharge on Request">Discharge on Request</option>
                  <option value="LAMA">LAMA(left again medical advice)</option>
                  <option value="Refer">Refer</option>
                </select>
              </div>
            </div>
          </div>

          {/* Form Sections */}
          <div className="space-y-1.5">
            <DischargeConditionSection formData={formData} setFormData={setFormData} />
            <DiagnosisSection
              diagnosisInput={handlers.diagnosisInput}
              setDiagnosisInput={handlers.setDiagnosisInput}
              diagnoses={diagnoses}
              formData={formData}
              handleAddDiagnosis={handlers.handleAddDiagnosis}
              handleRemoveItem={handlers.handleRemoveItem}
              handleCreateNewDiagnosis={handlers.handleCreateNewDiagnosis}
              handleDeleteDiagnosisSuggestion={handlers.handleDeleteDiagnosisSuggestion}
            />
            <ClinicalNotesSection clinicalNoteInput={handlers.clinicalNoteInput} setClinicalNoteInput={handlers.setClinicalNoteInput} opinions={opinions} formData={formData} handleAddClinicalNote={handlers.handleAddClinicalNote} handleRemoveItem={handlers.handleRemoveItem} />
            <InvestigationSection investigationInput={handlers.investigationInput} setInvestigationInput={handlers.setInvestigationInput} opinions={opinions} formData={formData} handleAddInvestigation={handlers.handleAddInvestigation} handleRemoveItem={handlers.handleRemoveItem} />
            <TreatmentChartSection
              treatmentForm={handlers.treatmentForm}
              handleTreatmentChange={handlers.handleTreatmentChange}
              medicines={medicines}
              setMedicines={setMedicines}
              formData={formData}
              handleAddTreatment={handlers.handleAddTreatment}
              handleRemoveItem={handlers.handleRemoveItem}
              handleCreateNewMedicine={handlers.handleCreateNewMedicine}
              handleDeleteMedicineSuggestion={handlers.handleDeleteMedicineSuggestion}
            />
            <RxSection
              rxForm={handlers.rxForm}
              handleRxChange={handlers.handleRxChange}
              medicines={medicines}
              setMedicines={setMedicines}
              formData={formData}
              handleAddRx={handlers.handleAddRx}
              handleRemoveItem={handlers.handleRemoveItem}
              handleCreateNewMedicine={handlers.handleCreateNewMedicine}
              handleDeleteMedicineSuggestion={handlers.handleDeleteMedicineSuggestion}
            />
            <AdviceSection adviceInput={handlers.adviceInput} setAdviceInput={handlers.setAdviceInput} opinions={opinions} formData={formData} handleAddAdvice={handlers.handleAddAdvice} handleRemoveItem={handlers.handleRemoveItem} />
            {/* <NotesSection noteInput={handlers.noteInput} setNoteInput={handlers.setNoteInput} opinions={opinions} formData={formData} handleAddNote={handlers.handleAddNote} handleRemoveItem={handlers.handleRemoveItem} /> */}
            <AdditionalFieldsSection formData={formData} setFormData={setFormData} nextVisitInput={handlers.nextVisitInput} setNextVisitInput={handlers.setNextVisitInput} handleAddNextVisit={handlers.handleAddNextVisit} handleRemoveItem={handlers.handleRemoveItem} />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-3 mt-3 border-t border-gray-200">
            {!embedded && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-xs font-medium transition-colors"
                disabled={loading}
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              data-print-btn="true"
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="px-4 py-2 text-white rounded-md flex items-center shadow-md hover:opacity-90 transition-all active:scale-95 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  {isEditMode ? 'Update & Print Discharge' : 'Discharge & Print Patient'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DischargeForm;
