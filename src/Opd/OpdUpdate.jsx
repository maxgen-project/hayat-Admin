import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getOpdById } from "../services/opd.services";
import OpdPastHistoryUpdate from "./OpdPastHistoryUpdate";
import OpdComplaintsUpdate from "./OpdChiefComplaints";
import OpdVitalsUpdate from "./OpdVitalsUpdate";
import OpdExaminationUpdate from "./OpdExaminationUpdate";
import OpdDiagnosisUpdate from "./OpdDiagnosisUpdate";
import OpdAdviceUpdate from "./OpdAdviceUpdate";
import OpdNoteUpdate from "./OpdNoteUpdate";
import OpdDietUpdate from "./OpdDietUpdate";
import OpdMedicineUpdate from "./OpdMedicineUpdate";
import OpdNextVisitUpdate from "./OpdNextVisitUpdate";
import OpdInfoUpdate from "./OpdInfo";
import OpdFooterSummary from "./OpdFooterSummary";
import OpdSummarySidebar from "./OpdSummarySidebar";

export default function OpdUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [opd, setOpd] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOpd();
  }, [id]);

  const fetchOpd = async () => {
    try {
      setLoading(true);
      const res = await getOpdById(id);
      const data = Array.isArray(res.data) ? res.data[0] : res.data;
      setOpd(data);
    } catch (error) {
      console.error("Error fetching OPD:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLocalUpdate = (newData) => {
    setOpd((prev) => ({ ...prev, ...newData }));
  };

  if (loading || !opd) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 pb-8">
      {/* Sticky Patient Info Header */}
      <div className="sticky top-0 z-[100] mb-4">
        <OpdInfoUpdate id={id} navigate={navigate} />
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Main Form — Match Add Visit form container structure */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-2.5 space-y-1.5">
            <OpdComplaintsUpdate
              id={id}
              data={opd.chief_complaints}
              onUpdate={(val) => handleLocalUpdate({ chief_complaints: val })}
            />

            <OpdVitalsUpdate
              id={id}
              data={opd.vitals}
              onUpdate={(val) => handleLocalUpdate({ vitals: val })}
            />

            <OpdExaminationUpdate
              id={id}
              data={opd.examination}
              onUpdate={(val) => handleLocalUpdate({ examination: val })}
            />

            <OpdPastHistoryUpdate
              id={id}
              data={opd.past_history}
              onUpdate={(val) => handleLocalUpdate({ past_history: val })}
            />

            <OpdDiagnosisUpdate
              id={id}
              data={opd.diagnosis_detail}
              onUpdate={(val) => handleLocalUpdate({ diagnosis_detail: val })}
            />

            <OpdMedicineUpdate
              id={id}
              data={opd.given_medicine}
              onUpdate={(val) => handleLocalUpdate({ given_medicine: val })}
            />

            <OpdNextVisitUpdate
              id={id}
              data={opd.nextVisit}
              onUpdate={(val) => handleLocalUpdate({ nextVisit: val })}
            />

            <OpdNoteUpdate
              id={id}
              data={opd.Note}
              onUpdate={(val) => handleLocalUpdate({ Note: val })}
            />

            <OpdDietUpdate
              id={id}
              data={opd.suggested_diet}
              onUpdate={(val) => handleLocalUpdate({ suggested_diet: val })}
            />

            <OpdAdviceUpdate
              id={id}
              data={opd.adviced}
              onUpdate={(val) => handleLocalUpdate({ adviced: val })}
            />
          </div>

          {/* Footer Summary */}
          <div className="mt-4">
            <OpdFooterSummary id={id} localOpd={opd} />
          </div>
        </div>

        {/* Side Summary */}
        <div className="w-full lg:w-80 shrink-0">
          <OpdSummarySidebar
            id={id}
            localOpd={opd}
            onUpdate={handleLocalUpdate}
          />
        </div>
      </div>
    </div>
  );
}
