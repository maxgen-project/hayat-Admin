import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import {
  opdVisitById,
  opdVisitByVisitId,
  deleteOpdVisit,
} from "../../services/opd.services";
import AccessRestrictedModal from "../../components/AccessRestrictedModal";
import {
  CalendarDays,
  Trash2,
  Edit,
  Clock,
  Activity,
  FileText,
  Pill,
  Stethoscope,
  AlertCircle,
  ClipboardList,
  History,
  Printer,
  Circle,
} from "lucide-react";

const VisitPad = ({ opdId }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Access Restricted Modal state
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: allVisits,
    isLoading,
    error,
    refetch: refetchVisits,
  } = useQuery({
    queryKey: ["opdVisitsList", opdId],
    queryFn: async () => {
      const response = await opdVisitById(opdId);
      if (
        response.status === "success" &&
        response.data &&
        response.data.length > 0
      ) {
        return response.data.sort(
          (a, b) =>
            new Date(b.datetime || b.created_at) -
            new Date(a.datetime || a.created_at),
        );
      }
      return [];
    },
  });

  const selectedVisitId = allVisits?.[selectedIndex]?.id;

  const { data: selectedVisit, isFetching: isVisitFetching } = useQuery({
    queryKey: ["opdVisit", selectedVisitId],
    queryFn: async ({ signal }) => {
      const res = await opdVisitByVisitId(selectedVisitId, { signal });
      return res.data || res;
    },
    enabled: !!selectedVisitId,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });

  const handleSelectVisit = (index) => {
    setSelectedIndex(index);
    if (allVisits) {
      if (index > 0) {
        const prevId = allVisits[index - 1].id;
        queryClient.prefetchQuery({
          queryKey: ["opdVisit", prevId],
          queryFn: async ({ signal }) => {
            const res = await opdVisitByVisitId(prevId, { signal });
            return res.data || res;
          },
        });
      }
      if (index < allVisits.length - 1) {
        const nextId = allVisits[index + 1].id;
        queryClient.prefetchQuery({
          queryKey: ["opdVisit", nextId],
          queryFn: async ({ signal }) => {
            const res = await opdVisitByVisitId(nextId, { signal });
            return res.data || res;
          },
        });
      }
    }
  };

  const formatTime = (dateTime) => {
    if (!dateTime) return "";
    return new Date(dateTime).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDateShort = (dateTime) => {
    if (!dateTime) return "";
    return new Date(dateTime).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTimeCompact = (dateTime) => {
    if (!dateTime) return "N/A";
    return new Date(dateTime).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDeleteVisit = async (visitId) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (!window.confirm("Are you sure you want to delete this visit?")) return;
    try {
      await deleteOpdVisit(visitId);
      refetchVisits();
      setSelectedIndex(0);
    } catch (err) {
      alert("Failed to delete visit");
      console.error(err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 rounded p-3">
        <div className="flex items-center text-sm">
          <AlertCircle className="w-4 h-4 mr-2" />
          Failed to load visit data
        </div>
        <button
          onClick={() => refetchVisits()}
          className="mt-2 text-xs bg-red-100 hover:bg-red-200 text-red-700 px-2 py-1 rounded"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!allVisits || allVisits.length === 0) {
    return (
      <div className="text-center text-gray-500 text-sm py-6">
        No visit data available
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-3">
      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete OPD visits."
      />
      <div className="flex flex-col lg:flex-row gap-4">
        {/* ---------- Vertical Visit Timeline (sidebar) ---------- */}
        <div className="lg:w-48 flex-shrink-0">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm lg:sticky lg:top-3">
            <div className="flex items-center gap-1.5 px-3 py-2.5 border-b border-gray-100">
              <CalendarDays className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-800">
                Select Visit
              </h2>
              <span className="ml-auto text-[11px] text-gray-400 font-medium">
                {allVisits.length}
              </span>
            </div>

            {/* Horizontal scroll on mobile, vertical list on desktop */}
            <div className="flex lg:flex-col gap-2 lg:gap-0 overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto lg:max-h-[70vh] p-2 lg:p-2">
              {allVisits.map((visit, index) => {
                const isActive = selectedIndex === index;
                const isLast = index === allVisits.length - 1;
                return (
                  <button
                    key={visit.id}
                    onClick={() => handleSelectVisit(index)}
                    className={`relative flex-shrink-0 lg:flex-shrink text-left rounded-md transition-colors w-36 lg:w-full
                      ${isActive ? "bg-blue-50" : "hover:bg-gray-50"}`}
                  >
                    <div className="flex lg:items-start gap-2 px-2.5 py-2">
                      {/* timeline rail — vertical (desktop) */}
                      <div className="hidden lg:flex flex-col items-center pt-0.5">
                        <Circle
                          className={`w-2.5 h-2.5 ${isActive ? "text-blue-600 fill-blue-600" : "text-gray-300 fill-gray-300"}`}
                        />
                        {!isLast && (
                          <div
                            className="w-px flex-1 bg-gray-200 mt-1"
                            style={{ minHeight: "28px" }}
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div
                          className={`text-xs font-semibold truncate ${isActive ? "text-blue-700" : "text-gray-700"}`}
                        >
                          {formatDateShort(visit.datetime)}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${isActive ? "text-blue-500" : "text-gray-400"}`}
                        >
                          {formatTime(visit.datetime)}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ---------- Visit Details ---------- */}
        <div className="flex-1 min-w-0 relative">
          {isVisitFetching && (
            <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-lg">
              <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-200 border-t-blue-600"></div>
            </div>
          )}

          {selectedVisit && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* Left Column */}
              <div className="space-y-4">
                <button
                  className="px-4  ml-auto py-2 bg-blue-600 text-white rounded-md flex items-center shadow-lg hover:bg-blue-700 transition-all active:scale-95"
                  onClick={() =>
                    navigate(
                      `/opd-prescription/${selectedVisit.opd_data}?visit_id=${selectedVisit.id}&print=true`,
                    )
                  }
                >
                  Print
                </button>
                {/* <button
                       >button<buttono/> */}
                <CompactCard title="Complaints" icon={AlertCircle}>
                  <div className="space-y-1">
                    {selectedVisit.chief_complaints?.map((complaint, index) => (
                      <div key={index} className="text-sm">
                        <span className="font-medium text-gray-700">
                          {complaint.complaints_data?.name}
                        </span>
                        {complaint.duration && (
                          <span className="text-gray-600 ml-2 text-xs">
                            ({complaint.duration})
                          </span>
                        )}
                        {complaint.optional &&
                          complaint.optional !== "No Opinion" && (
                            <div className="text-xs text-gray-500 mt-0.5">
                              {complaint.optional}
                            </div>
                          )}
                      </div>
                    ))}
                  </div>
                </CompactCard>
                <CompactCard title="Vitals" icon={Activity}>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ["BP", selectedVisit.vitals?.BP],
                      ["PR", selectedVisit.vitals?.PR],
                      ["SPO₂", selectedVisit.vitals?.SPO],
                      ["Sugar", selectedVisit.vitals?.Sugar],
                      ["Weight", selectedVisit.vitals?.Weight],
                      ["Temperature", selectedVisit.vitals?.Temp],
                    ].map(([label, val]) => (
                      <div
                        key={label}
                        className="text-center p-2 bg-gray-50 rounded"
                      >
                        <div className="text-xs text-gray-600">{label}</div>
                        <div className="font-semibold">{val || "--"}</div>
                      </div>
                    ))}
                  </div>
                </CompactCard>
                <CompactCard title="Examination" icon={Stethoscope}>
                  <div className="grid grid-cols-5 gap-2 text-sm">
                    <div>
                      <div className="text-xs text-gray-600">RS</div>
                      <div className="font-medium">
                        {selectedVisit.examination?.RS || "--"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600">CVS</div>
                      <div className="font-medium">
                        {selectedVisit.examination?.CVS || "--"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600">CNS</div>
                      <div className="font-medium">
                        {selectedVisit.examination?.CNS || "--"}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-600">PA</div>
                      <div className="font-medium">
                        {selectedVisit.examination?.PA || "--"}
                      </div>
                    </div>
                    {selectedVisit.examination?.Others && (
                      <div>
                        <div className="text-xs text-gray-600">Other</div>
                        <div className="font-medium">
                          {selectedVisit.examination.Others}
                        </div>
                      </div>
                    )}
                  </div>
                </CompactCard>
                <CompactCard
                  title="Visit Info"
                  icon={Clock}
                  actions={
                    <div className="flex gap-2">
                      <Printer
                        className="w-4 h-4 text-green-500 cursor-pointer hover:text-green-700"
                        onClick={() =>
                          navigate(
                            `/opd-prescription/${selectedVisit.opd_data}?visit_id=${selectedVisit.id}&print=true`,
                          )
                        }
                      />
                      <Edit
                        className="w-4 h-4 text-gray-500 cursor-pointer hover:text-blue-600"
                        onClick={() =>
                          navigate(`/edit-opd-visit/${selectedVisit.id}`)
                        }
                      />
                      <Trash2
                        className="w-4 h-4 text-red-500 cursor-pointer hover:text-red-700"
                        onClick={() => handleDeleteVisit(selectedVisit.id)}
                      />
                    </div>
                  }
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Date:</span>
                      <span className="font-medium">
                        {formatDateTimeCompact(selectedVisit.datetime)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Visit ID:</span>
                      <span className="font-medium">#{selectedVisit.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">OPD ID:</span>
                      <span className="font-medium">
                        #{selectedVisit.opd_data}
                      </span>
                    </div>
                  </div>
                </CompactCard>
              </div>

              {/* Right Column */}
              <div className="space-y-4">
                {selectedVisit.diagnosis_detail?.length > 0 && (
                  <CompactCard title="Diagnosis" icon={FileText}>
                    <div className="space-y-1.5">
                      {selectedVisit.diagnosis_detail.map(
                        (diagnosis, index) => (
                          <div key={index} className="text-sm flex items-start">
                            <span className="text-red-500 mr-2">•</span>
                            <span className="font-medium">
                              {diagnosis.diagnosis_data?.diagnosis_name}
                            </span>
                            {diagnosis.duration && (
                              <span className="text-gray-600 text-xs ml-2">
                                ({diagnosis.duration})
                              </span>
                            )}
                          </div>
                        ),
                      )}
                    </div>
                  </CompactCard>
                )}
                <CompactCard title="Prescriptions" icon={Pill}>
                  {selectedVisit.given_medicine?.length > 0 ? (
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-1">Medicine</th>
                          <th className="text-left py-1">Dose</th>
                          <th className="text-left py-1">Qty</th>
                          <th className="text-left py-1">Intake</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedVisit.given_medicine.map((m, i) => (
                          <tr key={i} className="border-b last:border-0">
                            <td className="py-1 font-medium">
                              {m.medicine_data?.medicine_name || "--"}
                            </td>
                            <td>{m.doses || "--"}</td>
                            <td>{m.quantity || "--"}</td>
                            <td>{m.intake_type || "--"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="text-sm text-gray-400 text-center">
                      No prescriptions available
                    </div>
                  )}
                </CompactCard>
                {selectedVisit.nextVisit?.length > 0 && (
                  <CompactCard title="Next Visit" icon={CalendarDays}>
                    <div className="bg-blue-50 p-2 rounded border border-blue-100">
                      {selectedVisit.nextVisit.map((visit, index) => (
                        <div key={index} className="text-center">
                          <div className="font-semibold text-blue-700">
                            {visit.visit}
                          </div>
                          <div className="text-xs text-blue-600 mt-0.5">
                            {visit.datetime}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CompactCard>
                )}
                <CompactCard title="suggested Diet" icon={FileText}>
                  {selectedVisit.suggested_diet?.length > 0 ? (
                    selectedVisit.suggested_diet.map((d, i) => (
                      <div key={i} className="font-medium text-sm">
                        • {d.name || "--"}
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-gray-400 text-center">
                      No diet recorded
                    </div>
                  )}
                </CompactCard>

                {selectedVisit.past_history?.length > 0 && (
                  <CompactCard title="Medical History" icon={History}>
                    <div className="space-y-1">
                      {selectedVisit.past_history.map((history, index) => (
                        <div
                          key={index}
                          className="flex justify-between items-center text-sm"
                        >
                          <span>{history.past_history_data?.name}</span>
                          <span className="text-gray-600 text-xs">
                            {history.duration}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CompactCard>
                )}



                {selectedVisit.adviced?.length > 0 && (
                  <CompactCard title="Advice" icon={ClipboardList}>
                    <div className="space-y-1.5">
                      {selectedVisit.adviced.map((advice, index) => (
                        <div key={index} className="text-sm">
                          <div className="font-medium">
                            {advice.opinion_details_data?.opinion_name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {advice.datetime}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CompactCard>
                )}


              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CompactCard = ({ title, icon: Icon, children, actions }) => (
  <div className="bg-white rounded border border-gray-200 shadow-sm">
    <div className="border-b border-gray-100 px-3 py-2 flex justify-between items-center">
      <div className="flex items-center">
        {Icon && <Icon className="w-4 h-4 text-blue-600 mr-1.5" />}
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>
      {actions}
    </div>
    <div className="px-3 py-2">{children}</div>
  </div>
);

export default VisitPad;
