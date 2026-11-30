// useDischargeForm.jsx
import { useState, useEffect } from 'react';
import { diagnosis, medicine, createDiagnosis, createMedicine, getIpdById, deleteDischargeIpdTreatment, deleteDischargeIpdRx, deleteMasterDiagnosis } from '../../services/ipd.services';
import { opinion, createOpinion } from '../../services/opd.services';
import { parseDate } from '../../utils/dateUtils';
import { toast } from 'react-toastify';

export const useDischargeForm = (ipdId, dischargeId, isEditMode) => {
  const [formData, setFormData] = useState({
    discharge_type: 'discharge',
    datetime_discharge: new Date().toISOString().slice(0, 16),
    discharge_condition: {
      GC: '',
      BP: '',
      PR: '',
      "RSB/L": '',
      CVS: '',
      CNS: '',
      date_time: new Date().toISOString().slice(0, 10)
    },
    diagnosis: [],
    clinical_notes: [],
    adviced: [],
    Note: [],
    treatment_chart: [],
    Rx: [],
    next_visit: [],
    investigations: [],
    investigation: '',
    dd_note: '',
    diet: [],
    staff_data: null,
    bed_data: null,
    doctor_data: null,
    patient_name: '',
    age: '',
    gender: '',
    address: '',
    mobile: '',
    datetime_admission: '',
    sr_no: '',
    date: new Date().toISOString().slice(0, 16)
  });

  const [opinions, setOpinions] = useState([]);
  const [diagnoses, setDiagnoses] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ipdLoading, setIpdLoading] = useState(false);

  const [diagnosisInput, setDiagnosisInput] = useState({ id: '', name: '' });
  const [clinicalNoteInput, setClinicalNoteInput] = useState({ id: '', name: '' });
  const [adviceInput, setAdviceInput] = useState({ id: '', name: '' });
  const [noteInput, setNoteInput] = useState({ id: '', name: '' });
  const [investigationInput, setInvestigationInput] = useState({ id: '', name: '' });
  const [nextVisitInput, setNextVisitInput] = useState('');

  const [treatmentForm, setTreatmentForm] = useState({
    medicine_id: '',
    medicine_name: '',
    dosage: '',
    date_time: new Date().toISOString().slice(0, 10),
    status: '',
    quantity: ''
  });

  const [rxForm, setRxForm] = useState({
    medicine_id: '',
    medicine_name: '',
    doses: '',
    intake_type: '',
    quantity: ''
  });

  const [deletedItems, setDeletedItems] = useState({
    treatment_chart: [],
    diagnosis: [],
    clinical_notes: [],
    adviced: [],
    Note: [],
    Rx: []
  });

  // Fetch IPD data if ipdId is provided and not in edit mode
  useEffect(() => {
    if (ipdId && !isEditMode) {
      fetchIpdData(ipdId);
    }
  }, [ipdId, isEditMode]);


  // Fetch dropdown data on component mount
  useEffect(() => {
    fetchDropdownData();
  }, []);


  const fetchIpdData = async (id) => {
    try {
      setIpdLoading(true);
      const response = await getIpdById(id);
      const ipdData = response?.data?.data || response?.data || response;
      // Format admission date preserving 12-hour time
      const formatAdmissionDate = (dateTime) => {
        if (!dateTime) return "";
        const d = parseDate(dateTime);
        if (!d || isNaN(d.getTime())) return dateTime;
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
      };

      const dischargeDateTime = ipdData.date || ipdData.datetime_discharge || ipdData.discharge_date;
      const formattedDischarge = dischargeDateTime ? formatAdmissionDate(dischargeDateTime) : null;

      setFormData(prev => ({
        ...prev,
        patient_name: ipdData.patient_name || '',
        age: ipdData.age || '',
        gender: ipdData.gender || '',
        address: ipdData.address || '',
        mobile: ipdData.mobile || '',
        bed_data: ipdData.bed_data?.id || null,
        doctor_data: ipdData.doctor_data?.id || null,
        sr_no: ipdData.sr_no || '',
        datetime_admission: formatAdmissionDate(ipdData.datetime_admission),
        date: formattedDischarge || prev.date,
        datetime_discharge: formattedDischarge || prev.datetime_discharge,
        investigations: ipdData.investigation ? ipdData.investigation.split('\n').filter(Boolean).map(i => i.trim()) : [],
        next_visit: ipdData.next_visit ? ipdData.next_visit.split('\n').filter(Boolean).map(i => i.trim()) : []
      }));

      toast.success('IPD patient data loaded successfully');
    } catch (error) {
      console.error('Error fetching IPD data:', error);
      toast.error('Failed to fetch IPD patient data');
    } finally {
      setIpdLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    setLoading(true);
    try {
      const [opinionsData, diagnosesData, medicinesData] = await Promise.all([
        opinion(),
        diagnosis(),
        medicine("All")
      ]);

      // Transform API data to match your structure
      const transformedOpinions = Array.isArray(opinionsData)
        ? opinionsData.map(item => ({
          id: item.id,
          name: item.opinion_name || item.name,
          label: item.opinion_name || item.name
        }))
        : [];

      const transformedDiagnoses = Array.isArray(diagnosesData)
        ? diagnosesData.map(item => ({
          id: item.id,
          name: item.diagnosis_name || item.name,
          label: item.diagnosis_name || item.name,
          dosage: item.dosage,
          meal_time: item.meal_time,
        }))
        : [];

      const rawMedicines = Array.isArray(medicinesData)
        ? medicinesData
        : (Array.isArray(medicinesData?.data) ? medicinesData.data : (Array.isArray(medicinesData?.results) ? medicinesData.results : []));

      const transformedMedicines = rawMedicines.map(item => ({
        id: item.id,
        name: item.medicine_name || item.name,
        medicine_name: item.medicine_name || item.name,
        label: item.medicine_name || item.name,
        dosage: item.dosage,
        meal_time: item.meal_time,
        quantity: item.quantity,
      }));

      setOpinions(transformedOpinions);
      setDiagnoses(transformedDiagnoses);
      setMedicines(transformedMedicines);

      console.log('Dropdown data loaded:', {
        opinions: transformedOpinions.length,
        diagnoses: transformedDiagnoses.length,
        medicines: transformedMedicines.length
      });
    } catch (error) {
      console.error('Error fetching dropdown data:', error);
      toast.error('Failed to load dropdown data');
    } finally {
      setLoading(false);
    }
  };

  // Rest of your existing handlers remain the same...
  const handleCreateNewOpinion = async (name, type) => {
    try {
      const response = await createOpinion({ opinion_name: name });
      const created = response?.data || response;
      const createdId = created?.id || created?.data?.id;
      if (!createdId) {
        throw new Error('Created opinion did not return an id');
      }
      const transformedOpinion = {
        id: createdId,
        name: created?.opinion_name || created?.name || name,
        label: created?.opinion_name || created?.name || name
      };
      toast.success(`New ${type} created successfully!`);
      setOpinions(prev => {
        const exists = prev.some(o => Number(o.id) === Number(createdId));
        return exists ? prev : [...prev, transformedOpinion];
      });
      return createdId;
    } catch (error) {
      console.error('Error creating opinion:', error);
      toast.error(`Failed to create new ${type}`);
      throw error;
    }
  };

  const handleCreateNewMedicine = async (name) => {
    try {
      const medicineData = {
        medicine_name: name,
        medicine_type: 'Tablet',
        unit: 'Tablet',
        rate: 0,
        manufacturer: ''
      };
      const response = await createMedicine(medicineData);
      const created = response?.data || response;
      const createdId = created?.id || created?.data?.id;
      if (!createdId) {
        throw new Error('Created medicine did not return an id');
      }
      const transformedMedicine = {
        id: createdId,
        name: created?.medicine_name || created?.name || name,
        medicine_name: created?.medicine_name || created?.name || name,
        label: created?.medicine_name || created?.name || name
      };
      toast.success('New medicine created successfully!');
      setMedicines(prev => {
        const exists = prev.some(m => Number(m.id) === Number(createdId));
        return exists ? prev : [...prev, transformedMedicine];
      });
      return createdId;
    } catch (error) {
      console.error('Error creating medicine:', error);
      toast.error('Failed to create new medicine');
      throw error;
    }
  };

  const handleDeleteMedicineSuggestion = (med) => {
    const medId = med?.id;
    const medName = (med?.medicine_name || med?.name || '').toLowerCase().trim();
    setMedicines(prev => prev.filter(m => {
      if (medId && Number(m.id) === Number(medId)) return false;
      if (medName && (m.medicine_name || m.name || '').toLowerCase().trim() === medName) return false;
      return true;
    }));
  };

  const handleCreateNewDiagnosis = async (name) => {
    const trimmed = String(name || '').trim();
    if (!trimmed) throw new Error('Diagnosis name is required');
    try {
      const response = await createDiagnosis({ diagnosis_name: trimmed });
      const created = response?.data || response;
      const createdId = created?.id || created?.data?.id || created?.diagnosis_id || response?.id;
      if (!createdId) {
        throw new Error('Created diagnosis did not return an id');
      }
      const transformedDiagnosis = {
        id: createdId,
        name: created?.diagnosis_name || created?.name || trimmed,
        diagnosis_name: created?.diagnosis_name || created?.name || trimmed,
        label: created?.diagnosis_name || created?.name || trimmed
      };
      toast.success('New diagnosis created successfully!');
      setDiagnoses(prev => {
        const exists = prev.some(d => Number(d.id) === Number(createdId));
        return exists ? prev : [...prev, transformedDiagnosis];
      });
      return transformedDiagnosis;
    } catch (error) {
      console.error('Error creating diagnosis:', error);
      toast.error('Failed to create new diagnosis');
      throw error;
    }
  };

  const handleDeleteDiagnosisSuggestion = async (diag) => {
    const diagId = diag?.id;
    const diagName = (diag?.diagnosis_name || diag?.name || diag?.label || '').trim();
    if (!window.confirm(`Are you sure you want to delete "${diagName || 'this diagnosis'}" from suggestions?`)) {
      return;
    }
    try {
      if (diagId) {
        await deleteMasterDiagnosis(diagId);
      }
      setDiagnoses(prev => prev.filter(d => {
        if (diagId && Number(d.id) === Number(diagId)) return false;
        if (diagName && (d.diagnosis_name || d.name || d.label || '').toLowerCase().trim() === diagName.toLowerCase()) return false;
        return true;
      }));
      toast.success('Diagnosis suggestion deleted successfully');
    } catch (error) {
      console.error('Error deleting diagnosis suggestion:', error);
      toast.error('Failed to delete diagnosis suggestion');
    }
  };

  // Diagnosis handlers
  const handleAddDiagnosis = async (customVal = null) => {
    const target = (customVal !== null && customVal !== undefined) ? customVal : diagnosisInput;
    const diagName = (typeof target === 'string' ? target : (target?.name || target?.diagnosis_name || target?.label || '')).trim();
    if (!diagName) {
      toast.warning('Please enter a diagnosis');
      return;
    }

    let diagnosisId = (typeof target === 'object' && target?.id) ? target.id : '';

    if (!diagnosisId) {
      const existingDiagnosis = diagnoses.find(d =>
        (d.name && d.name.toLowerCase().trim() === diagName.toLowerCase()) ||
        (d.diagnosis_name && d.diagnosis_name.toLowerCase().trim() === diagName.toLowerCase()) ||
        (d.label && d.label.toLowerCase().trim() === diagName.toLowerCase())
      );

      if (existingDiagnosis) {
        diagnosisId = existingDiagnosis.id;
      } else {
        try {
          const created = await handleCreateNewDiagnosis(diagName);
          diagnosisId = typeof created === 'object' ? created.id : created;
        } catch (error) {
          return;
        }
      }
    }

    if (!diagnosisId) {
      toast.error('Could not determine diagnosis ID');
      return;
    }

    // Check for duplicates
    const isDuplicate = formData.diagnosis.some(item => {
      const itemDiagId = item.diagnosis_data?.id || item.diagnosis_data;
      if (itemDiagId && Number(itemDiagId) === Number(diagnosisId)) return true;
      if (item.name && item.name.toLowerCase().trim() === diagName.toLowerCase()) return true;
      return false;
    });

    if (isDuplicate) {
      toast.warning('This diagnosis has already been added');
      setDiagnosisInput({ id: '', name: '' });
      return;
    }

    setFormData(prev => ({
      ...prev,
      diagnosis: [
        ...prev.diagnosis,
        {
          diagnosis_data: Number(diagnosisId),
          name: diagName
        }
      ]
    }));
    setDiagnosisInput({ id: '', name: '' });
    toast.success('Diagnosis added successfully');
  };

  // Clinical Notes handlers
  const handleAddClinicalNote = async () => {
    const clinicalNoteName = (typeof clinicalNoteInput === 'string' ? clinicalNoteInput : (clinicalNoteInput?.name || clinicalNoteInput?.opinion_name || '')).trim();
    if (!clinicalNoteName) {
      toast.warning('Please enter a clinical note');
      return;
    }

    let opinionId = '';

    if (typeof clinicalNoteInput === 'object' && clinicalNoteInput?.id) {
      opinionId = clinicalNoteInput.id;
    } else {
      const existingOpinion = opinions.find(o =>
        (o.name && o.name.toLowerCase().trim() === clinicalNoteName.toLowerCase()) ||
        (o.opinion_name && o.opinion_name.toLowerCase().trim() === clinicalNoteName.toLowerCase()) ||
        (o.label && o.label.toLowerCase().trim() === clinicalNoteName.toLowerCase())
      );

      if (existingOpinion) {
        opinionId = existingOpinion.id;
      } else {
        try {
          const newOpinionId = await handleCreateNewOpinion(clinicalNoteName, 'clinical note');
          opinionId = newOpinionId;
        } catch (error) {
          return;
        }
      }
    }

    if (!opinionId) {
      toast.error('Could not determine clinical note ID');
      return;
    }

    // Check for duplicates
    const isDuplicate = formData.clinical_notes.some(item => {
      const itemOpId = item.opinion_data?.id || item.opinion_data;
      if (itemOpId && Number(itemOpId) === Number(opinionId)) return true;
      if (item.name && item.name.toLowerCase().trim() === clinicalNoteName.toLowerCase()) return true;
      return false;
    });

    if (isDuplicate) {
      toast.warning('This clinical note has already been added');
      return;
    }

    setFormData(prev => ({
      ...prev,
      clinical_notes: [
        ...prev.clinical_notes,
        {
          opinion_data: Number(opinionId),
          name: clinicalNoteName
        }
      ]
    }));
    setClinicalNoteInput({ id: '', name: '' });
    toast.success('Clinical note added successfully');
  };

  // Investigation handlers
  const handleAddInvestigation = async () => {
    const value = (typeof investigationInput === 'string' ? investigationInput : (investigationInput?.name || investigationInput?.label || '')).trim();
    if (!value) {
      toast.warning('Please enter an investigation');
      return;
    }

    // Check for duplicates
    if (formData.investigations.includes(value)) {
      toast.warning('This investigation has already been added');
      return;
    }

    setFormData(prev => ({
      ...prev,
      investigations: [...prev.investigations, value]
    }));
    setInvestigationInput({ id: '', name: '' });
    toast.success('Investigation added successfully');
  };

  // Advice handlers
  const handleAddAdvice = async () => {
    const adviceName = (typeof adviceInput === 'string' ? adviceInput : (adviceInput?.name || adviceInput?.opinion_name || adviceInput?.label || '')).trim();
    if (!adviceName) {
      toast.warning('Please enter advice');
      return;
    }

    let opinionId = null;

    if (typeof adviceInput === 'object' && adviceInput?.id) {
      opinionId = adviceInput.id;
      console.log('Using existing advice ID:', opinionId);
    } else {
      const existingOpinion = opinions.find(o =>
        (o.name && o.name.toLowerCase().trim() === adviceName.toLowerCase()) ||
        (o.opinion_name && o.opinion_name.toLowerCase().trim() === adviceName.toLowerCase()) ||
        (o.label && o.label.toLowerCase().trim() === adviceName.toLowerCase())
      );

      if (existingOpinion) {
        opinionId = existingOpinion.id;
      } else {
        try {
          opinionId = await handleCreateNewOpinion(adviceName, 'advice');
        } catch {
          return;
        }
      }
    }

    if (!opinionId) {
      toast.error('Could not determine advice ID');
      return;
    }

    // Duplicate check
    const isDuplicate = formData.adviced.some(item => {
      const itemOpId = item.opinion_details_data?.id || item.opinion_details_data;
      if (itemOpId && Number(itemOpId) === Number(opinionId)) return true;
      if (item.name && item.name.toLowerCase().trim() === adviceName.toLowerCase()) return true;
      return false;
    });

    if (isDuplicate) {
      toast.warning('This advice has already been added');
      return;
    }

    setFormData(prev => ({
      ...prev,
      adviced: [
        ...prev.adviced,
        {
          opinion_details_data: Number(opinionId),
          name: adviceName
        }
      ]
    }));

    setAdviceInput({ id: '', name: '' });
    toast.success('Advice added successfully');
  };

  // Note handlers
  const handleAddNote = async () => {
    const noteName = (typeof noteInput === 'string' ? noteInput : (noteInput?.name || noteInput?.opinion_name || noteInput?.label || '')).trim();
    if (!noteName) {
      toast.warning('Please enter a note');
      return;
    }

    let opinionId = null;

    if (typeof noteInput === 'object' && noteInput?.id) {
      opinionId = noteInput.id;
    } else {
      const existingOpinion = opinions.find(o =>
        (o.name && o.name.toLowerCase().trim() === noteName.toLowerCase()) ||
        (o.opinion_name && o.opinion_name.toLowerCase().trim() === noteName.toLowerCase()) ||
        (o.label && o.label.toLowerCase().trim() === noteName.toLowerCase())
      );

      if (existingOpinion) {
        opinionId = existingOpinion.id;
      } else {
        try {
          const newOpinionId = await handleCreateNewOpinion(noteName, 'note');
          opinionId = newOpinionId;
        } catch (error) {
          return;
        }
      }
    }

    if (!opinionId) {
      toast.error('Could not determine note ID');
      return;
    }

    // Check for duplicates
    const isDuplicate = formData.Note.some(item => {
      const itemOpId = item.opinion_details_data?.id || item.opinion_details_data;
      if (itemOpId && Number(itemOpId) === Number(opinionId)) return true;
      if (item.name && item.name.toLowerCase().trim() === noteName.toLowerCase()) return true;
      return false;
    });

    if (isDuplicate) {
      toast.warning('This note has already been added');
      return;
    }

    setFormData(prev => ({
      ...prev,
      Note: [
        ...prev.Note,
        {
          opinion_details_data: Number(opinionId),
          name: noteName
        }
      ]
    }));
    setNoteInput({ id: '', name: '' });
    toast.success('Note added successfully');
  };

  // Treatment Chart handlers
  const handleTreatmentChange = (field, value) => {
    setTreatmentForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddTreatment = async (customTreatment = null) => {
    const target = customTreatment || treatmentForm;
    const medName = String(target.medicine_name || '').trim();
    if (!medName) {
      toast.warning('Please enter medicine name');
      return;
    }
    if (!String(target.dosage || '').trim()) {
      toast.warning('Please enter dosage');
      return;
    }
    if (!target.date_time) {
      toast.warning('Please select date');
      return;
    }

    let medicineId = target.medicine_id;

    if (!medicineId) {
      const existingMedicine = medicines.find(m =>
        (m.medicine_name || m.name || '').toLowerCase() === medName.toLowerCase()
      );

      if (existingMedicine) {
        medicineId = existingMedicine.id;
      } else {
        try {
          const newMedicineId = await handleCreateNewMedicine(medName);
          medicineId = newMedicineId;
        } catch (error) {
          return;
        }
      }
    }

    // Check for duplicates
    const isDuplicate = formData.treatment_chart.some(item => {
      const itemMedId = typeof item.medicine_data === 'object' ? item.medicine_data?.id : item.medicine_data;
      const itemMedName = String(item.medicine_name || '').toLowerCase().trim();
      const targetMedName = medName.toLowerCase().trim();

      const sameMed = (Number(itemMedId) === Number(medicineId) && Number(medicineId) > 0) ||
        (targetMedName && itemMedName === targetMedName);
      const sameDate = String(item.date_time || '').trim() === String(target.date_time || '').trim();
      const sameDosage = String(item.dosage || '').trim() === String(target.dosage || '').trim();

      return sameMed && sameDate && (sameDosage || !String(target.dosage || '').trim());
    });

    if (isDuplicate) {
      toast.warning('This treatment entry has already been added');
      return;
    }

    const newTreatment = {
      medicine_data: parseInt(medicineId),
      medicine_name: medName,
      dosage: target.dosage,
      date_time: target.date_time,
      status: target.status || "",
      quantity: target.quantity || ""
    };

    setFormData(prev => ({
      ...prev,
      treatment_chart: [...prev.treatment_chart, newTreatment]
    }));

    setTreatmentForm({
      medicine_id: '',
      medicine_name: '',
      dosage: '',
      date_time: new Date().toISOString().slice(0, 10),
      status: '',
      quantity: ''
    });
    toast.success('Treatment added successfully');
  };

  // Rx handlers
  const handleRxChange = (field, value) => {
    setRxForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddRx = async (customItem = null) => {
    const target = customItem || rxForm;
    const medName = String(target.medicine_name || '').trim();
    if (!medName) {
      toast.warning('Please enter medicine name');
      return;
    }
    if (!String(target.doses || '').trim()) {
      toast.warning('Please enter doses');
      return;
    }

    let medicineId = target.medicine_id;

    if (!medicineId) {
      const existingMedicine = medicines.find(m =>
        (m.medicine_name || m.name || '').toLowerCase() === medName.toLowerCase()
      );

      if (existingMedicine) {
        medicineId = existingMedicine.id;
      } else {
        try {
          const newMedicineId = await handleCreateNewMedicine(medName);
          medicineId = newMedicineId;
        } catch (error) {
          return;
        }
      }
    }

    // Check for duplicates
    const isDuplicate = formData.Rx.some(
      item => (Number(item.medicine_data) === Number(medicineId) && Number(medicineId) > 0)
    );

    if (isDuplicate) {
      toast.warning('This medicine has already been added to Rx');
      return;
    }

    const newRx = {
      medicine_data: parseInt(medicineId),
      medicine_name: medName,
      doses: target.doses,
      intake_type: target.intake_type || "After Meal",
      quantity: target.quantity ? String(target.quantity) : "1"
    };

    setFormData(prev => ({
      ...prev,
      Rx: [...prev.Rx, newRx]
    }));

    setRxForm({
      medicine_id: '',
      medicine_name: '',
      doses: '',
      intake_type: 'After Meal',
      quantity: ''
    });
    toast.success('Rx added successfully');
  };

  // Remove handlers
  const handleRemoveItem = async (arrayName, index) => {
    const activeDischargeId = dischargeId || formData?.id;

    if (activeDischargeId) {
      if (arrayName === 'treatment_chart') {
        try {
          await deleteDischargeIpdTreatment(activeDischargeId, index);
        } catch (err) {
          console.warn('Backend delete failed for treatment_chart item:', err);
        }
      } else if (arrayName === 'Rx') {
        try {
          await deleteDischargeIpdRx(activeDischargeId, index);
        } catch (err) {
          console.warn('Backend delete failed for Rx item:', err);
        }
      }
    }

    // Always remove from frontend state
    setFormData(prev => ({
      ...prev,
      [arrayName]: prev[arrayName].filter((_, i) => i !== index)
    }));
    toast.success('Item removed successfully');
  };

  return {
    formData,
    setFormData,
    deletedItems,
    setDeletedItems,
    opinions,
    setOpinions,
    diagnoses,
    setDiagnoses,
    medicines,
    setMedicines,
    loading,
    ipdLoading,
    handlers: {
      diagnosisInput,
      setDiagnosisInput,
      clinicalNoteInput,
      setClinicalNoteInput,
      adviceInput,
      setAdviceInput,
      noteInput,
      setNoteInput,
      investigationInput,
      setInvestigationInput,
      treatmentForm,
      setTreatmentForm,
      rxForm,
      setRxForm,
      handleAddDiagnosis,
      handleAddClinicalNote,
      handleAddInvestigation,
      handleAddAdvice,
      handleAddNote,
      handleTreatmentChange,
      handleAddTreatment,
      handleRxChange,
      handleAddRx,
      handleRemoveItem,
      nextVisitInput,
      setNextVisitInput,
      handleAddNextVisit: (val) => {
        const target = (typeof val === 'string' && val.trim()) ? val.trim() : nextVisitInput.trim();
        if (!target) return;
        setFormData(prev => ({
          ...prev,
          next_visit: [...prev.next_visit, target]
        }));
        setNextVisitInput('');
      },
      handleCreateNewOpinion,
      handleCreateNewMedicine,
      handleDeleteMedicineSuggestion,
      handleCreateNewDiagnosis,
      handleDeleteDiagnosisSuggestion
    }
  };
};