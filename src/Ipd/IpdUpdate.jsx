import { useParams, useNavigate } from "react-router-dom";
import { Printer, X, Check } from "lucide-react";
import {useEffect} from "react";
import IpdInfoUpdate from "./IpdInfo";
import IpdPastHistoryUpdate from "./IpdPastHsitoryUpdate";
import SystemeticExaminationUpdate from "./IpdSystemeticExamination";
import GeneralExaminationUpdate from "./IpdGeneralExamination";
import IpdPersonalHoUpdate from "./IpdPersonalHo";
import IpdChiefComplaintUpdate from "./IpdChiefComplaint";
import IpdProvisionalDiagnosisUpdate from "./IpdProvisionalDiagnosis";
import IpdTreatmentUpdate from "./IpdTreatment";
import IpdFooterSummary from "./IpdFooterSummary";

export default function IpdUpdate() {


  useEffect(()=>{
console.log("IpdUpdate mounted");
  },[])
  const { id } = useParams();
  const navigate = useNavigate();

  const handleSave = () => {
    window.dispatchEvent(new CustomEvent('ipd_save_requested', { detail: { print: false } }));
  };

  const handleSaveAndPrint = () => {
    window.dispatchEvent(new CustomEvent('ipd_save_requested', { detail: { print: true } }));
  };

  return (
    <div className="pb-20">
      {/* Patient Information */}
      <IpdInfoUpdate id={id} navigate={navigate} />

      {/* Main Examination & History Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6 space-y-6">
        {/* Chief Complaints */}
        <div>
          <IpdChiefComplaintUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* Past History */}
        <div>
          <IpdPastHistoryUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* Personal History */}
        <div>
          <IpdPersonalHoUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* General Examination */}
        <div>
          <GeneralExaminationUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* Systemic Examination */}
        <div>
          <SystemeticExaminationUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* Provisional Diagnosis */}
        <div>
          <IpdProvisionalDiagnosisUpdate id={id} />
        </div>
        <hr className="border-gray-100" />

        {/* Treatment */}
        <div>
          <IpdTreatmentUpdate id={id} />
        </div>
      </div>

      {/* Footer Summary (Beds, Doctor, Services, Admission) */}
      <IpdFooterSummary id={id} />

      {/* ── STICKY BOTTOM ACTION BAR (always visible, matches OPD) ── */}
      <div className="fixed bottom-0 left-0 right-0 z-[9999] py-2 px-4 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] md:ml-[200px]">
        <div className="max-w-7xl mx-auto flex justify-end gap-3 px-4">
          {/* Print Prescription — save first, then print */}
          <button
            onClick={handleSaveAndPrint}
            data-print-btn="true"
            className="px-5 py-2 rounded-xl bg-indigo-400 hover:bg-indigo-500 text-white font-bold text-[13px] transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 active:scale-[0.98]"
          >
            <Printer size={16} /> Save &amp; Print
          </button>

          {/* Cancel */}
          <button
            onClick={() => navigate("/ipd")}
            className="px-6 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 font-bold text-[13px] transition-all flex items-center gap-2"
          >
            <X size={16} /> Cancel
          </button>

          {/* Save Changes */}
          <button
            onClick={handleSave}
            className="px-8 py-2 rounded-xl bg-blue-400 hover:bg-blue-500 text-white font-bold text-[13px] transition-all flex items-center gap-2 shadow-lg shadow-blue-100 active:scale-[0.98]"
          >
            <Check size={16} /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}