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
    <div className="w-full py-3">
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
                          className={`w-2.5 h-2.5 ${isActive ? "text-[#0141a2] fill-[#0141a2]" : "text-gray-300 fill-gray-300"}`}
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
                          className={`text-xs font-semibold truncate ${isActive ? "text-[#0141a2]" : "text-gray-700"}`}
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
            <div className="w-full space-y-2">
              <div className="flex justify-end">
                <button
                  style={{ backgroundColor: "rgb(1, 65, 162)" }}
                  className="px-3 py-1.5 text-white rounded-md flex items-center shadow hover:opacity-90 transition-all active:scale-95 text-xs font-medium"
                  onClick={() =>
                    navigate(
                      `/opd-prescription/${selectedVisit.opd_data}?visit_id=${selectedVisit.id}&print=true`,
                    )
                  }
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" /> Print
                </button>
              </div>

              {selectedVisit.chief_complaints?.length > 0 && (
                <CompactCard title="Complaints" icon={AlertCircle}>
                  <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    {selectedVisit.chief_complaints?.map((complaint, index) => (
                      <span key={index} className="inline-flex items-center">
                        <span className="font-medium text-gray-700">
                          {complaint.complaints_data?.name}
                        </span>
                        {complaint.duration && (
                          <span className="text-gray-500 ml-1">
                            ({complaint.duration})
                          </span>
                        )}
                        {complaint.optional &&
                          complaint.optional !== "No Opinion" && (
                            <span className="text-gray-500 ml-1">
                              - {complaint.optional}
                            </span>
                          )}
                        {index < selectedVisit.chief_complaints.length - 1 && (
                          <span className="text-black font-bold mr-1">,</span>
                        )}
                      </span>
                    ))}
                  </div>
                </CompactCard>
              )}

              <CompactCard title="Vitals" icon={Activity}>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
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
                      className="text-center p-2 bg-blue-50/40 rounded-lg border border-blue-100 shadow-2xs"
                    >
                      <div className="text-[11px] font-bold text-gray-500 uppercase tracking-tight">{label}</div>
                      <div className="font-bold text-sm text-blue-700 mt-0.5">{val || "--"}</div>
                    </div>
                  ))}
                </div>
              </CompactCard>

              <CompactCard title="Examination" icon={Stethoscope}>
                <div className="grid grid-cols-5 gap-2 text-xs">
                  <div>
                    <div className="text-[11px] text-gray-500">RS</div>
                    <div className="font-medium text-gray-800">
                      {selectedVisit.examination?.RS || "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500">CVS</div>
                    <div className="font-medium text-gray-800">
                      {selectedVisit.examination?.CVS || "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500">CNS</div>
                    <div className="font-medium text-gray-800">
                      {selectedVisit.examination?.CNS || "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500">PA</div>
                    <div className="font-medium text-gray-800">
                      {selectedVisit.examination?.PA || "--"}
                    </div>
                  </div>
                  {selectedVisit.examination?.Others && (
                    <div>
                      <div className="text-[11px] text-gray-500">Other</div>
                      <div className="font-medium text-gray-800">
                        {selectedVisit.examination.Others}
                      </div>
                    </div>
                  )}
                </div>
              </CompactCard>

              {selectedVisit.diagnosis_detail?.length > 0 && (
                <CompactCard title="Diagnosis" icon={FileText}>
                  <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    {selectedVisit.diagnosis_detail.map(
                      (diagnosis, index) => (
                        <span key={index} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">
                            {diagnosis.diagnosis_data?.diagnosis_name}
                          </span>
                          {diagnosis.duration && (
                            <span className="text-gray-500 ml-1">
                              ({diagnosis.duration})
                            </span>
                          )}
                          {index < selectedVisit.diagnosis_detail.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ),
                    )}
                  </div>
                </CompactCard>
              )}

              <CompactCard
                title="Prescriptions"
                icon={Pill}
                headerBg="bg-blue-100/90 text-blue-900 border-b border-blue-200"
                bodyBg="bg-blue-50/40"
              >
                {selectedVisit.given_medicine?.length > 0 ? (
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-blue-200/70 text-blue-900/70 text-[11px]">
                        <th className="text-left py-0.5">Medicine</th>
                        <th className="text-left py-0.5">Dose</th>
                        <th className="text-left py-0.5">Qty</th>
                        <th className="text-left py-0.5">Intake</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedVisit.given_medicine.map((m, i) => (
                        <tr key={i} className="border-b border-blue-100/80 last:border-0">
                          <td className="py-1 font-semibold text-blue-700">
                            {m.medicine_data?.medicine_name || m.name || "--"}
                          </td>
                          <td className="py-1 font-semibold text-blue-700">{m.doses || "--"}</td>
                          <td className="py-1 font-semibold text-blue-700">{m.quantity || "--"}</td>
                          <td className="py-1 font-semibold text-blue-700">{m.intake_type || "--"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-xs text-blue-400 text-center py-1">
                    No prescriptions available
                  </div>
                )}
              </CompactCard>

              {selectedVisit.past_history?.length > 0 && (
                <CompactCard title="Medical History" icon={History}>
                  <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    {selectedVisit.past_history.map((history, index) => (
                      <span key={index} className="inline-flex items-center">
                        <span className="font-medium text-gray-800">{history.past_history_data?.name}</span>
                        {history.duration && (
                          <span className="text-gray-500 ml-1">
                            ({history.duration})
                          </span>
                        )}
                        {index < selectedVisit.past_history.length - 1 && (
                          <span className="text-black font-bold mr-1">,</span>
                        )}
                      </span>
                    ))}
                  </div>
                </CompactCard>
              )}

              {selectedVisit.adviced?.length > 0 && (
                <CompactCard title="Advice" icon={ClipboardList}>
                  <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    {selectedVisit.adviced.map((advice, index) => (
                      <span key={index} className="inline-flex items-center">
                        <span className="font-medium text-gray-800">
                          {advice.opinion_details_data?.opinion_name}
                        </span>
                        {advice.datetime && (
                          <span className="text-gray-500 ml-1">
                            ({advice.datetime})
                          </span>
                        )}
                        {index < selectedVisit.adviced.length - 1 && (
                          <span className="text-black font-bold mr-1">,</span>
                        )}
                      </span>
                    ))}
                  </div>
                </CompactCard>
              )}

              <CompactCard title="Suggested Diet" icon={FileText}>
                {selectedVisit.suggested_diet?.length > 0 ? (
                  <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    {selectedVisit.suggested_diet.map((d, i) => (
                      <span key={i} className="inline-flex items-center">
                        <span className="font-medium text-gray-800">{d.name || "--"}</span>
                        {i < selectedVisit.suggested_diet.length - 1 && (
                          <span className="text-black font-bold mr-1">,</span>
                        )}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-gray-400 text-center py-1">
                    No diet recorded
                  </div>
                )}
              </CompactCard>

              {selectedVisit.nextVisit?.length > 0 && (
                <CompactCard title="Next Visit" icon={CalendarDays}>
                  <div className="bg-blue-50 px-3 py-1.5 rounded border border-blue-100 flex flex-wrap items-center gap-x-1 text-xs">
                    {selectedVisit.nextVisit.map((visit, index) => (
                      <span key={index} className="inline-flex items-center">
                        <span className="font-semibold text-blue-700">{visit.visit}</span>
                        {visit.datetime && <span className="text-blue-600 ml-1">({visit.datetime})</span>}
                        {index < selectedVisit.nextVisit.length - 1 && (
                          <span className="text-black font-bold mr-1">,</span>
                        )}
                      </span>
                    ))}
                  </div>
                </CompactCard>
              )}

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
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Date:</span>
                    <span className="font-medium text-gray-800">
                      {formatDateTimeCompact(selectedVisit.datetime)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Visit ID:</span>
                    <span className="font-medium text-gray-800">#{selectedVisit.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">OPD ID:</span>
                    <span className="font-medium text-gray-800">
                      #{selectedVisit.opd_data}
                    </span>
                  </div>
                </div>
              </CompactCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CompactCard = ({
  title,
  icon: Icon,
  children,
  actions,
  headerBg = "bg-gray-50/50 border-b border-gray-100 text-gray-800",
  bodyBg = "",
  className = "",
}) => (
  <div className={`bg-white rounded border border-gray-200 shadow-sm overflow-hidden ${className}`}>
    <div className={`px-2.5 py-1 flex justify-between items-center ${headerBg}`}>
      <div className="flex items-center">
        {Icon && <Icon className={`w-3.5 h-3.5 mr-1.5 ${headerBg.includes('text-white') ? 'text-white' : 'text-blue-600'}`} />}
        <h3 className="text-xs font-bold">{title}</h3>
      </div>
      {actions}
    </div>
    <div className={`px-2.5 py-1.5 ${bodyBg}`}>{children}</div>
  </div>
);

export default VisitPad;
