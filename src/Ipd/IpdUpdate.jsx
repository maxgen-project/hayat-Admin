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

export default function IpdUpdate({ embedded = false } = {}) {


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
    <div className={embedded ? "bg-gray-50/50 py-2 px-2 sm:px-3" : "min-h-screen bg-gray-50/50 pb-16 pt-1 px-2 sm:px-3"}>
      {/* Patient Information Sticky / Header */}
      <div className="max-w-5xl mx-auto mb-2">
        <IpdInfoUpdate id={id} navigate={navigate} embedded={embedded} />
      </div>

      {/* Main Examination & History Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 max-w-5xl mx-auto p-2.5 sm:p-3 space-y-2 mb-4">
        {/* Chief Complaints */}
        <div className="border-b border-gray-100 pb-1.5">
          <IpdChiefComplaintUpdate id={id} />
        </div>

        {/* Past History */}
        <div className="border-b border-gray-100 pb-1.5">
          <IpdPastHistoryUpdate id={id} />
        </div>

        {/* Personal History */}
        <div className="border-b border-gray-100 pb-1.5">
          <IpdPersonalHoUpdate id={id} />
        </div>

        {/* General Examination */}
        <div className="border-b border-gray-100 pb-1.5">
          <GeneralExaminationUpdate id={id} />
        </div>

        {/* Systemic Examination */}
        <div className="border-b border-gray-100 pb-1.5">
          <SystemeticExaminationUpdate id={id} />
        </div>

        {/* Provisional Diagnosis */}
        <div className="border-b border-gray-100 pb-1.5">
          <IpdProvisionalDiagnosisUpdate id={id} />
        </div>

        {/* Treatment / Rx */}
        <div>
          <IpdTreatmentUpdate id={id} />
        </div>
      </div>

      {/* Footer Summary (Beds, Doctor, Services, Admission) */}
      <div className="max-w-5xl mx-auto mb-4">
        <IpdFooterSummary id={id} />
      </div>

      {/* ── ACTION BAR (inline when embedded, fixed bottom bar when standalone) ── */}
      <div className={embedded ? "max-w-5xl mx-auto py-2 px-2 bg-white border border-gray-200 rounded-lg shadow-xs flex justify-end gap-2" : "fixed bottom-0 left-0 right-0 z-[9999] py-1.5 px-4 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-md md:ml-40"}>
        <div className={embedded ? "flex justify-end gap-2 w-full" : "max-w-5xl mx-auto flex justify-end gap-2 px-2"}>
          {/* Print Prescription — save first, then print */}
          <button
            onClick={handleSaveAndPrint}
            data-print-btn="true"
            className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
          >
            <Printer size={14} /> Save &amp; Print
          </button>

          {/* Cancel */}
          {!embedded && (
            <button
              onClick={() => navigate("/ipd")}
              className="px-4 py-1.5 rounded-md border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs transition-all flex items-center gap-1.5"
            >
              <X size={14} /> Cancel
            </button>
          )}

          {/* Save Changes */}
          <button
            onClick={handleSave}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="px-5 py-1.5 rounded-md text-white font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm hover:opacity-90 active:scale-95"
          >
            <Check size={14} /> Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}