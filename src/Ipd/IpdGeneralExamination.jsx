import { useEffect, useState, useRef } from "react";
import { getIpdById, updateIpd, updateGeneralExamination, deleteGeneralExamination } from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";
import { formatDateTime } from "../utils/dateUtils";

export default function GeneralExaminationUpdate({ id }) {
  const [generalExaminations, setGeneralExaminations] = useState([]);
  const [loading, setLoading] = useState({});
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(null);



  // Refs for keyboard navigation
  const tempRef = useRef(null);
  const pulseRef = useRef(null);
  const rrRef = useRef(null);
  const bpSysRef = useRef(null);
  const bpDiaRef = useRef(null);
  const spo2Ref = useRef(null);
  const sugarRef = useRef(null);
  const dateRef = useRef(null);
  const addButtonRef = useRef(null);

  // ADD FORM
  const [form, setForm] = useState({
    temperature: "",
    pulse: "",
    RR: "",
    bp_systolic: "",
    bp_diastolic: "",
    SPO2: "",
    sugar: "",
    date_time: new Date().toISOString().slice(0, 16)
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    temperature: "",
    pulse: "",
    RR: "",
    bp_systolic: "",
    bp_diastolic: "",
    SPO2: "",
    sugar: "",
    date_time: ""
  });

  useEffect(() => {
    fetchGeneralExaminations();
  }, [id]);

  // 🔹 FETCH GENERAL EXAMINATIONS
  const fetchGeneralExaminations = async () => {
    try {
      const res = await getIpdById(id);

      // Handle potential data structures: { data: { ... } }, { data: [ ... ] }, or { ... }
      let ipdData = res;
      if (res && res.data) {
        ipdData = Array.isArray(res.data) ? res.data[0] : res.data;
      }

      const exams = ipdData?.general_examination || [];

      console.log("Fetched general exams:", exams);

      // Format date_time for display
      const formattedExams = exams.map((exam, index) => ({
        ...exam,
        index: index,
        formatted_date: exam.date_time
          ? formatDateTime(exam.date_time)
          : 'No date'
      }));

      setGeneralExaminations(formattedExams);
    } catch (error) {
      console.error("Error fetching general examinations:", error);
      setGeneralExaminations([]);
    }
  };

  // 🔹 HANDLE INPUT CHANGE FOR ADD FORM
  const handleInputChange = (field, value) => {
    const numericFields = ['temperature', 'pulse', 'RR', 'bp_systolic', 'bp_diastolic', 'SPO2', 'sugar'];

    if (numericFields.includes(field)) {
      // Allow empty string or numbers
      if (value === "" || /^\d*\.?\d*$/.test(value)) {
        setForm(prev => ({ ...prev, [field]: value }));
      }
    } else if (field === 'date_time') {
      setForm(prev => ({ ...prev, [field]: value }));
    }
  };

  // 🔹 HANDLE INPUT CHANGE FOR EDIT FORM
  const handleEditInputChange = (field, value) => {
    const numericFields = ['temperature', 'pulse', 'RR', 'bp_systolic', 'bp_diastolic', 'SPO2', 'sugar']

    if (numericFields.includes(field)) {
      if (value === "" || /^\d*\.?\d*$/.test(value)) {
        setEditForm(prev => ({ ...prev, [field]: value }));
      }
    } else if (field === 'date_time') {
      setEditForm(prev => ({ ...prev, [field]: value }));
    }
  };

  // 🔹 HANDLE KEYBOARD NAVIGATION
  const handleKeyDown = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      nextRef?.current?.focus();
    }
  };

  // 🔹 ADD NEW GENERAL EXAMINATION
  const handleAdd = async () => {
    // Validate required fields (RR is optional)
    const requiredFields = ['temperature', 'pulse', 'bp_systolic', 'bp_diastolic', 'SPO2', 'sugar'];
    const missingFields = requiredFields.filter(field => !form[field]);

    if (missingFields.length > 0) {
      alert(`Please fill all required fields: ${missingFields.join(', ')}`);
      return;
    }

    try {
      setLoading({ add: true });

      // Prepare payload with current date_time if not provided
      const payload = {
        temperature: form.temperature,
        pulse: form.pulse,
        RR: form.RR,
        BP: `${form.bp_systolic}/${form.bp_diastolic}`,
        SPO2: form.SPO2,
        sugar: form.sugar,
        date_time: form.date_time || new Date().toISOString().slice(0, 19).replace('T', ' ')
      };

      // Get current examinations
      const currentExams = [payload];

      // Update via updateIpd endpoint
      await updateIpd(id, {
        general_examination: currentExams
      });

      // Reset form and refresh
      setForm({
        temperature: "",
        pulse: "",
        RR: "",
        bp_systolic: "",
        bp_diastolic: "",
        SPO2: "",
        sugar: "",
        date_time: new Date().toISOString().slice(0, 16)
      });
      await fetchGeneralExaminations();

      setTimeout(() => {
        tempRef.current?.focus();
      }, 100);


    } catch (error) {
      console.error("Error adding general examination:", error);
      alert("Failed to add general examination");
    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE GENERAL EXAMINATION
  const handleDelete = async (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm("Are you sure you want to delete this general examination?")) {
      try {
        setLoading({ [`delete-${index}`]: true });

        // Use specific delete endpoint (assuming it exists)
        await deleteGeneralExamination(id, index);

        // Refresh the list
        await fetchGeneralExaminations();

      } catch (error) {
        console.error("Error deleting general examination:", error);
        alert("Failed to delete general examination");
      } finally {
        setLoading({ [`delete-${index}`]: false });
      }
    }
  };

  // 🔹 START EDIT
  const startEdit = (exam, originalIndex) => {
    console.log("Starting edit for exam:", exam);
    setEditMode(originalIndex);
    setEditForm({
      temperature: exam.temperature ? exam.temperature.toString() : "",
      pulse: exam.pulse ? exam.pulse.toString() : "",
      RR: exam.RR ? exam.RR.toString() : "",
      bp_systolic: exam.BP ? exam.BP.split('/')[0] : "",
      bp_diastolic: exam.BP ? exam.BP.split('/')[1] : "",
      SPO2: exam.SPO2 ? exam.SPO2.toString() : "",
      sugar: exam.sugar ? exam.sugar.toString() : "",
      date_time: exam.date_time
        ? new Date(exam.date_time).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16)
    });
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      temperature: "",
      pulse: "",
      RR: "",
      bp_systolic: "",
      bp_diastolic: "",
      SPO2: "",
      sugar: "",
      date_time: ""
    });
  };

  // 🔹 UPDATE GENERAL EXAMINATION
  const handleUpdate = async (originalIndex) => {
    // Validate required fields (RR is optional)
    const requiredFields = ['temperature', 'pulse', 'bp_systolic', 'bp_diastolic', 'SPO2', 'sugar'];
    const missingFields = requiredFields.filter(field => !editForm[field]);

    if (missingFields.length > 0) {
      alert(`Please fill all required fields: ${missingFields.join(', ')}`);
      return;
    }

    try {
      setLoading({ update: true });

      // Prepare payload
      const payload = {
        temperature: editForm.temperature,
        pulse: editForm.pulse,
        RR: editForm.RR,
        BP: `${editForm.bp_systolic}/${editForm.bp_diastolic}`,
        SPO2: editForm.SPO2,
        sugar: editForm.sugar,
        date_time: editForm.date_time
          ? editForm.date_time.slice(0, 19).replace('T', ' ')
          : new Date().toISOString().slice(0, 19).replace('T', ' ')
      };

      console.log("Update payload:", payload);
      console.log("Updating at index:", originalIndex);

      // Use specific update endpoint
      let res = await updateGeneralExamination(id, originalIndex, payload);
      console.log("Update response:", res);

      // Reset and refresh
      cancelEdit();
      await fetchGeneralExaminations();

    } catch (error) {
      console.error("Error updating general examination:", error);

      // Try fallback method if specific endpoint fails
      if (error.response && error.response.status === 403) {
        try {
          console.log("Trying fallback update via main endpoint...");

          // Update via main updateIpd endpoint
          const updatedExams = [...generalExaminations.map(exam => ({
            temperature: exam.temperature,
            pulse: exam.pulse,
            RR: exam.RR,
            BP: `${exam.bp_systolic}/${exam.bp_diastolic}`,
            SPO2: exam.SPO2,
            sugar: exam.sugar,
            date_time: exam.date_time
          }))];

          // Update at the specific index
          updatedExams[originalIndex] = {
            temperature: editForm.temperature,
            pulse: editForm.pulse,
            RR: editForm.RR,
            BP: `${editForm.bp_systolic}/${editForm.bp_diastolic}`,
            SPO2: editForm.SPO2,
            sugar: editForm.sugar,
            date_time: editForm.date_time
              ? editForm.date_time.slice(0, 19).replace('T', ' ')
              : new Date().toISOString().slice(0, 19).replace('T', ' ')
          };

          await updateIpd(id, {
            general_examination: updatedExams
          });

          console.log("Fallback update successful");
          cancelEdit();
          await fetchGeneralExaminations();
          return;

        } catch (fallbackError) {
          console.error("Fallback update also failed:", fallbackError);
        }
      }

      alert("Failed to update general examination");
    } finally {
      setLoading({ update: false });
    }
  };

  // 🔹 RESET ADD FORM
  const resetAddForm = () => {
    setForm({
      temperature: "",
      pulse: "",
      RR: "",
      bp_diastolic: "",
      bp_systolic: "",
      SPO2: "",
      sugar: "",
      date_time: new Date().toISOString().slice(0, 16)
    });
  };

  return (
    <div className="pb-0.5">
      {/* INLINE HEADER + ADD SECTION */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">General Examination</h3>

        {/* Form fields */}
        <div className="flex-1 flex gap-2 items-end">
          {/* BP Input */}
          <div className="w-24">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              BP (mmHg)
            </label>
            <div className="flex items-center gap-1">
              <input
                ref={bpSysRef}
                type="text"
                placeholder="120"
                value={form.bp_systolic}
                onChange={(e) => handleInputChange('bp_systolic', e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, bpDiaRef)}
                className="w-full px-1.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs text-center transition-colors bg-white"
              />
              <span className="text-gray-400 text-xs">/</span>
              <input
                ref={bpDiaRef}
                type="text"
                placeholder="80"
                value={form.bp_diastolic}
                onChange={(e) => handleInputChange('bp_diastolic', e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, pulseRef)}
                className="w-full px-1.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs text-center transition-colors bg-white"
              />
            </div>
          </div>

          {/* Pulse Input */}
          <div className="w-16">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              Pulse
            </label>
            <input
              ref={pulseRef}
              type="text"
              placeholder="bpm"
              value={form.pulse}
              onChange={(e) => handleInputChange('pulse', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, spo2Ref)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* SPO2 Input */}
          <div className="w-16">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              SPO2 (%)
            </label>
            <input
              ref={spo2Ref}
              type="text"
              placeholder="%"
              value={form.SPO2}
              onChange={(e) => handleInputChange('SPO2', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, sugarRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* Sugar Input */}
          <div className="w-20">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              Sugar
            </label>
            <input
              ref={sugarRef}
              type="text"
              placeholder="mg/dL"
              value={form.sugar}
              onChange={(e) => handleInputChange('sugar', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, rrRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* RR Input */}
          <div className="w-16">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              RR
            </label>
            <input
              ref={rrRef}
              type="text"
              placeholder="RR"
              value={form.RR}
              onChange={(e) => handleInputChange('RR', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, tempRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* Temperature Input */}
          <div className="w-16">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              Temp (°F)
            </label>
            <input
              ref={tempRef}
              type="text"
              placeholder="°F"
              value={form.temperature}
              onChange={(e) => handleInputChange('temperature', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, dateRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* Date Time Input */}
          <div className="flex-1 min-w-[130px]">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              Date &amp; Time
            </label>
            <input
              ref={dateRef}
              type="datetime-local"
              value={form.date_time}
              onChange={(e) => handleInputChange('date_time', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* Action Button */}
          <button
            ref={addButtonRef}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleAdd}
            disabled={loading.add}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors disabled:opacity-50"
            title="Add Examination"
          >
            {loading.add ? <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div> : <Plus size={16} />}
          </button>
        </div>
      </div>

      {/* LIST OF GENERAL EXAMINATIONS */}
      {generalExaminations.length > 0 && (
        <div className="mt-1 ml-[142px] space-y-1">
          {generalExaminations.map((exam) => (
            <div key={exam.index}>
              {editMode === exam.index ? (
                // EDIT MODE
                <div className="bg-gray-50 border border-gray-200 rounded p-2 text-xs space-y-2">
                  <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">BP</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={editForm.bp_systolic}
                          onChange={(e) => handleEditInputChange('bp_systolic', e.target.value)}
                          className="w-full px-1 py-0.5 border border-gray-300 rounded text-xs text-center"
                        />
                        <span className="text-gray-400">/</span>
                        <input
                          type="text"
                          value={editForm.bp_diastolic}
                          onChange={(e) => handleEditInputChange('bp_diastolic', e.target.value)}
                          className="w-full px-1 py-0.5 border border-gray-300 rounded text-xs text-center"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">Pulse</label>
                      <input
                        type="text"
                        value={editForm.pulse}
                        onChange={(e) => handleEditInputChange('pulse', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">SPO2</label>
                      <input
                        type="text"
                        value={editForm.SPO2}
                        onChange={(e) => handleEditInputChange('SPO2', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">Sugar</label>
                      <input
                        type="text"
                        value={editForm.sugar}
                        onChange={(e) => handleEditInputChange('sugar', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">RR</label>
                      <input
                        type="text"
                        value={editForm.RR}
                        onChange={(e) => handleEditInputChange('RR', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">Temp</label>
                      <input
                        type="text"
                        value={editForm.temperature}
                        onChange={(e) => handleEditInputChange('temperature', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">Date &amp; Time</label>
                      <input
                        type="datetime-local"
                        value={editForm.date_time}
                        onChange={(e) => handleEditInputChange('date_time', e.target.value)}
                        className="w-full px-1 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => handleUpdate(exam.index)}
                      disabled={loading.update}
                      className="bg-emerald-600 text-white px-3 py-0.5 rounded text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1"
                    >
                      <Check size={12} /> Save
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="border border-gray-300 px-3 py-0.5 rounded text-xs hover:bg-gray-100 flex items-center gap-1"
                    >
                      <X size={12} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // VIEW MODE - Compact pill badge
                <div className="inline-flex items-center justify-between w-full bg-blue-50/70 border border-blue-200 rounded-md px-2.5 py-1 text-xs">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-blue-950">
                    {exam.BP && <span>BP: <span className="text-blue-700">{exam.BP}</span> mmHg</span>}
                    {exam.pulse && <span>Pulse: <span className="text-blue-700">{exam.pulse}</span> bpm</span>}
                    {exam.SPO2 && <span>SPO2: <span className="text-blue-700">{exam.SPO2}</span>%</span>}
                    {exam.sugar && <span>Sugar: <span className="text-blue-700">{exam.sugar}</span> mg/dL</span>}
                    {exam.RR && <span>RR: <span className="text-blue-700">{exam.RR}</span></span>}
                    {exam.temperature && <span>Temp: <span className="text-blue-700">{exam.temperature}</span>°F</span>}
                    <span className="text-[10px] text-gray-500 font-normal">({exam.formatted_date})</span>
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(exam, exam.index)}
                      disabled={loading[`edit-${exam.index}`]}
                      className="text-blue-600 hover:text-blue-800 p-0.5 hover:bg-blue-100 rounded transition-colors"
                      title="Edit"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exam.index)}
                      disabled={loading[`delete-${exam.index}`]}
                      className="text-red-500 hover:text-red-700 p-0.5 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      {loading[`delete-${exam.index}`] ? (
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500"></div>
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete general examination records."
      />
    </div>
  );
}