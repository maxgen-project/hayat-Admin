import { useEffect, useState, useRef } from "react";
import { getIpdById, updateIpd, updateSystemeticExamination, deleteSystemeticExamination } from "../services/ipd.services";
import { Trash2, Edit2, X, Check, Plus } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";
import { formatDateTime } from "../utils/dateUtils";

// Default findings pre-filled into the Add form — still fully editable,
// and whatever is in these fields at the time of Add is what gets saved
// (and therefore what any later print/view of this record will show).
const DEFAULT_EXAM_VALUES = {
  RS: "BL Clear",
  CVS: "S1 S2+",
  CNS: "Conscious",
  PA: "Soft non tender",
};

export default function SystemeticExaminationUpdate({ id }) {
  const [systemeticExaminations, setSystemeticExaminations] = useState([]);
  const [loading, setLoading] = useState({});
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(null);



  // Refs for keyboard navigation
  const paRef = useRef(null);
  const rsRef = useRef(null);
  const cnsRef = useRef(null);
  const cvsRef = useRef(null);
  const dateRef = useRef(null);
  const addButtonRef = useRef(null);

  // ADD FORM
  const [form, setForm] = useState({
    ...DEFAULT_EXAM_VALUES,
    date_time: new Date().toISOString().slice(0, 16) // Current datetime for form
  });

  // EDIT FORM STATE
  const [editForm, setEditForm] = useState({
    PA: "",
    RS: "",
    CNS: "",
    CVS: "",
    date_time: ""
  });

  useEffect(() => {
    fetchSystemeticExaminations();
  }, [id]);

  // 🔹 FETCH SYSTEMETIC EXAMINATIONS
  const fetchSystemeticExaminations = async () => {
    try {
      const res = await getIpdById(id);
      
      // Handle potential data structures: { data: { ... } }, { data: [ ... ] }, or { ... }
      let ipdData = res;
      if (res && res.data) {
        ipdData = Array.isArray(res.data) ? res.data[0] : res.data;
      }
      
      const exams = ipdData?.systemetic_examination || [];
      
      // Format date_time for display
      const formattedExams = exams.map((exam, index) => ({
        ...exam,
        index: index,
        formatted_date: exam.date_time 
          ? formatDateTime(exam.date_time)
          : 'No date'
      }));
      
      setSystemeticExaminations(formattedExams);
    } catch (error) {
      console.error("Error fetching systematic examinations:", error);
      setSystemeticExaminations([]);
    }
  };

  // 🔹 HANDLE INPUT CHANGE FOR ADD FORM
  const handleInputChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  // 🔹 HANDLE INPUT CHANGE FOR EDIT FORM
  const handleEditInputChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  // 🔹 HANDLE KEYBOARD NAVIGATION
  const handleKeyDown = (e, nextRef) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      nextRef?.current?.focus();
    }
  };

  // 🔹 ADD NEW SYSTEMETIC EXAMINATION
  const handleAdd = async () => {
    // Validate required fields
    if (!form.PA || !form.RS || !form.CNS || !form.CVS) {
      alert("Please fill all fields (PA, RS, CNS, CVS)");
      return;
    }

    try {
      setLoading({ add: true });

      // Prepare payload with current date_time if not provided
      const payload = {
        ...form,
        date_time: form.date_time || new Date().toISOString().slice(0, 19).replace('T', ' ')
      };

      // Get current examinations
      const currentExams = [payload];

      // Update via updateIpd endpoint
      await updateIpd(id, {
        systemetic_examination: currentExams
      });

      // Reset form back to the default findings (not blank) and refresh
      setForm({
        ...DEFAULT_EXAM_VALUES,
        date_time: new Date().toISOString().slice(0, 16)
      });
      await fetchSystemeticExaminations();
      
      setTimeout(() => {
        paRef.current?.focus();
      }, 100);
      
      
    } catch (error) {
      console.error("Error adding systematic examination:", error);
      alert("Failed to add systematic examination");
    } finally {
      setLoading({ add: false });
    }
  };

  // 🔹 DELETE SYSTEMETIC EXAMINATION
  const handleDelete = async (index) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm("Are you sure you want to delete this systematic examination?")) {
      try {
        setLoading({ [`delete-${index}`]: true });
        
        // Use specific delete endpoint
        await deleteSystemeticExamination(id, index);
        
        // Refresh the list
        await fetchSystemeticExaminations();

      } catch (error) {
        console.error("Error deleting systematic examination:", error);
        alert("Failed to delete systematic examination");
      } finally {
        setLoading({ [`delete-${index}`]: false });
      }
    }
  };

  // 🔹 START EDIT
  const startEdit = (exam, originalIndex) => {
    setEditMode(originalIndex);
    setEditForm({
      PA: exam.PA.toString(),
      RS: exam.RS.toString(),
      CNS: exam.CNS.toString(),
      CVS: exam.CVS.toString(),
      date_time: exam.date_time ? exam.date_time.slice(0, 16) : new Date().toISOString().slice(0, 16)
    });
  };

  // 🔹 CANCEL EDIT
  const cancelEdit = () => {
    setEditMode(null);
    setEditForm({
      PA: "",
      RS: "",
      CNS: "",
      CVS: "",
      date_time: ""
    });
  };

  // 🔹 UPDATE SYSTEMETIC EXAMINATION
  const handleUpdate = async (originalIndex) => {
    // Validate required fields
    if (!editForm.PA || !editForm.RS || !editForm.CNS || !editForm.CVS) {
      alert("Please fill all fields (PA, RS, CNS, CVS)");
      return;
    }

    try {
      setLoading({ update: true });
      
      // Prepare payload with current date_time if not provided
      const payload = {
        PA: editForm.PA,
        RS: editForm.RS,
        CNS: editForm.CNS,
        CVS: editForm.CVS,
        date_time: editForm.date_time 
          ? editForm.date_time.slice(0, 19).replace('T', ' ')
          : new Date().toISOString().slice(0, 19).replace('T', ' ')
      };
    console.log(payload)
    console.log(id, originalIndex)
      // Use specific update endpoint
      let res = await updateSystemeticExamination(id, originalIndex, payload);
      console.log("Update response:", res);
      // Reset and refresh
      cancelEdit();
      await fetchSystemeticExaminations();
      
    } catch (error) {
      console.error("Error updating systematic examination:", error);
      alert("Failed to update systematic examination");
    } finally {
      setLoading({ update: false });
    }
  };

  // 🔹 RESET ADD FORM
  const resetAddForm = () => {
    setForm({
      ...DEFAULT_EXAM_VALUES,
      date_time: new Date().toISOString().slice(0, 16)
    });
  };

  return (
    <div className="pb-0.5">
      {/* INLINE HEADER + ADD SECTION */}
      <div className="flex items-center gap-3 mb-1">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Systemic Examination</h3>

        {/* Form fields */}
        <div className="flex-1 flex gap-2 items-end">
          {/* RS Input */}
          <div className="flex-1 min-w-[110px]">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              RS
            </label>
            <input
              ref={rsRef}
              type="text"
              placeholder="e.g. Clear breath sounds"
              value={form.RS}
              onChange={(e) => handleInputChange('RS', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, cvsRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* CVS Input */}
          <div className="flex-1 min-w-[110px]">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              CVS
            </label>
            <input
              ref={cvsRef}
              type="text"
              placeholder="e.g. S1 S2 normal"
              value={form.CVS}
              onChange={(e) => handleInputChange('CVS', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, cnsRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* CNS Input */}
          <div className="flex-1 min-w-[110px]">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              CNS
            </label>
            <input
              ref={cnsRef}
              type="text"
              placeholder="e.g. Conscious, oriented"
              value={form.CNS}
              onChange={(e) => handleInputChange('CNS', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, paRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* PA Input */}
          <div className="flex-1 min-w-[110px]">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-tight mb-0.5 block">
              PA
            </label>
            <input
              ref={paRef}
              type="text"
              placeholder="e.g. Soft, non-tender"
              value={form.PA}
              onChange={(e) => handleInputChange('PA', e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, dateRef)}
              className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs transition-colors bg-white"
            />
          </div>

          {/* Date Time Input */}
          <div className="w-36">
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

      {/* LIST OF SYSTEMIC EXAMINATIONS */}
      {systemeticExaminations.length > 0 && (
        <div className="mt-1 ml-[142px] space-y-1">
          {systemeticExaminations.map((exam) => (
            <div key={exam.index}>
              {editMode === exam.index ? (
                // EDIT MODE
                <div className="bg-gray-50 border border-gray-200 rounded p-2 text-xs space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">RS</label>
                      <input
                        type="text"
                        value={editForm.RS}
                        onChange={(e) => handleEditInputChange('RS', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">CVS</label>
                      <input
                        type="text"
                        value={editForm.CVS}
                        onChange={(e) => handleEditInputChange('CVS', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">CNS</label>
                      <input
                        type="text"
                        value={editForm.CNS}
                        onChange={(e) => handleEditInputChange('CNS', e.target.value)}
                        className="w-full px-1.5 py-0.5 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">PA</label>
                      <input
                        type="text"
                        value={editForm.PA}
                        onChange={(e) => handleEditInputChange('PA', e.target.value)}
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
                    {exam.RS && <span>RS: <span className="text-blue-700">{exam.RS}</span></span>}
                    {exam.CVS && <span>CVS: <span className="text-blue-700">{exam.CVS}</span></span>}
                    {exam.CNS && <span>CNS: <span className="text-blue-700">{exam.CNS}</span></span>}
                    {exam.PA && <span>PA: <span className="text-blue-700">{exam.PA}</span></span>}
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
        message="Accountant and Lab roles do not have permission to delete systemic examination records."
      />
    </div>
  );
}