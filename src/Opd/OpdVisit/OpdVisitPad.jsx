import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  opdVisitById,
  deleteOpdVisit,
  getOpdById,
  updateOpd,
} from "../../services/opd.services";
import { formatDateTime } from "../../utils/dateUtils";
import AccessRestrictedModal from "../../components/AccessRestrictedModal";
import {
  CalendarDays,
  Trash2,
  Edit,
  Activity,
  FileText,
  Pill,
  Stethoscope,
  AlertCircle,
  ClipboardList,
  History,
  Printer,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const formatNextVisitDate = (datetimeStr) => {
  if (!datetimeStr) return "";
  const datePart = datetimeStr.split(" ")[0];

  let year, month, day;

  if (datePart.includes("-")) {
    const parts = datePart.split("-");
    if (parts.length === 3 && parts[0].length === 4) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10);
      day = parseInt(parts[2], 10);
    }
  } else if (datePart.includes("/")) {
    const parts = datePart.split("/");
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10);
        day = parseInt(parts[2], 10);
      } else if (parts[2].length === 4) {
        const p1 = parseInt(parts[0], 10);
        const p2 = parseInt(parts[1], 10);
        year = parseInt(parts[2], 10);

        if (!isNaN(p1) && !isNaN(p2)) {
          if (p2 > 12) {
            month = p1;
            day = p2;
          } else if (p1 > 12) {
            day = p1;
            month = p2;
          } else {
            month = p1;
            day = p2;
          }
        }
      }
    }
  }

  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  if (year && month && day) {
    const dateObj = new Date(year, month - 1, day);
    if (!isNaN(dateObj.getTime())) {
      const dayName = days[dateObj.getDay()];
      const d = String(day).padStart(2, "0");
      const m = String(month).padStart(2, "0");
      return `${d}/${m}/${year}, ${dayName}`;
    }
  }

  const fallbackObj = new Date(datetimeStr);
  if (!isNaN(fallbackObj.getTime())) {
    const dayName = days[fallbackObj.getDay()];
    const d = String(fallbackObj.getDate()).padStart(2, "0");
    const m = String(fallbackObj.getMonth() + 1).padStart(2, "0");
    const y = fallbackObj.getFullYear();
    return `${d}/${m}/${y}, ${dayName}`;
  }

  return datePart;
};

const VisitPad = ({ opdId }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  const navigate = useNavigate();
  const visitRefs = useRef([]);
  const isManualScrollRef = useRef(false);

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

  // IntersectionObserver to auto-highlight left timeline on scroll
  useEffect(() => {
    if (!allVisits || allVisits.length === 0) return;

    const observerOptions = {
      root: null,
      rootMargin: "-15% 0px -60% 0px",
      threshold: 0,
    };

    const observer = new IntersectionObserver((entries) => {
      if (isManualScrollRef.current) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = Number(entry.target.getAttribute("data-index"));
          if (!isNaN(index)) {
            setSelectedIndex(index);
          }
        }
      });
    }, observerOptions);

    visitRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [allVisits]);

  const handleSelectVisit = (index) => {
    setSelectedIndex(index);
    isManualScrollRef.current = true;
    if (visitRefs.current[index]) {
      visitRefs.current[index].scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
    setTimeout(() => {
      isManualScrollRef.current = false;
    }, 800);
  };

  const formatDateTimeCompact = (dateTime) => {
    if (!dateTime) return "N/A";
    return formatDateTime(dateTime);
  };

  const handleDeleteVisit = async (visitId) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (!window.confirm("Are you sure you want to delete this visit?")) return;
    try {
      const visitToDelete = allVisits?.find((v) => v.id === visitId);
      const visitAmount = parseFloat(visitToDelete?.amount_paid || 0);

      await deleteOpdVisit(visitId);

      if (opdId && visitAmount > 0) {
        try {
          const opdRes = await getOpdById(opdId);
          const parentOpd = Array.isArray(opdRes.data) ? opdRes.data[0] : (opdRes.data || opdRes);
          const updatedTotal = Math.max(0, parseFloat(parentOpd?.total_amount || 0) - visitAmount);
          await updateOpd(opdId, { total_amount: updatedTotal });
          window.dispatchEvent(new Event("opd_info_updated"));
        } catch (syncErr) {
          console.error("Failed to sync parent OPD on visit delete:", syncErr);
        }
      }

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
    <div className="w-full py-1">
      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete OPD visits."
      />

      <div className="flex flex-col lg:flex-row gap-4 items-start">
        {/* ---------- Vertical Visit Timeline Sidebar (Matching refimage.png) ---------- */}
        <div className="lg:w-24 flex-shrink-0 w-full lg:sticky lg:top-4 z-10 flex flex-col items-center">
          <div className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 w-full text-center">
            Past Visits
          </div>

          <div className="flex lg:flex-col items-center overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto lg:max-h-[75vh] p-0.5 w-full">
            {allVisits.map((visit, index) => {
              const isActive = selectedIndex === index;
              const isLast = index === allVisits.length - 1;
              const dateObj = new Date(visit.datetime || visit.created_at);
              const dayNum = dateObj.getDate();
              const monthAbbrs = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
              const monthStr = monthAbbrs[dateObj.getMonth()];

              return (
                <div key={visit.id} className="flex flex-col items-center w-full shrink-0">
                  <button
                    onClick={() => handleSelectVisit(index)}
                    className={`w-14 py-1 px-1 rounded text-center transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-white border-2 border-blue-600 shadow-md ring-2 ring-blue-500/20 scale-105"
                        : "bg-white border border-gray-300 hover:border-blue-400 shadow-xs"
                    }`}
                  >
                    <div className="text-sm font-extrabold text-blue-800 leading-tight">
                      {String(dayNum).padStart(2, "0")}
                    </div>
                    <div className="text-[11px] font-semibold text-blue-600">
                      {monthStr}
                    </div>
                  </button>

                  {!isLast && (
                    <div className="w-0 border-r-2 border-dashed border-gray-300 h-3 my-0.5" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ---------- ALL VISITS DETAILS (Scrollable right list) ---------- */}
        <div className="flex-1 min-w-0 space-y-2">
          {allVisits.map((visit, index) => (
            <div
              key={visit.id}
              data-index={index}
              ref={(el) => (visitRefs.current[index] = el)}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden scroll-mt-4"
            >
              {/* Main Box Header for Visit */}
              <div className="px-3 py-1 bg-blue-50/60 border-b border-blue-100 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-bold text-xs text-gray-800">
                    Visit: {formatDateTimeCompact(visit.datetime)}
                  </span>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded-full font-bold">
                    #{visit.id}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    title="Print Prescription"
                    style={{ backgroundColor: "rgb(1, 65, 162)" }}
                    className="px-2 py-0.5 text-white rounded text-xs font-medium flex items-center shadow hover:opacity-90 transition-all active:scale-95 gap-1"
                    onClick={() =>
                      navigate(
                        `/opd-prescription/${visit.opd_data}?visit_id=${visit.id}&print=true`,
                      )
                    }
                  >
                    <Printer className="w-3 h-3" /> Print
                  </button>
                  <button
                    title="Edit Visit"
                    className="p-0.5 text-gray-500 hover:text-blue-600 hover:bg-gray-100 rounded transition-colors"
                    onClick={() => navigate(`/edit-opd-visit/${visit.id}`)}
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    title="Delete Visit"
                    className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                    onClick={() => handleDeleteVisit(visit.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Box Content */}
              <div className="p-2.5 space-y-1.5">
                {/* Complaints */}
                {visit.chief_complaints?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 text-blue-600" /> Complaints
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                      {visit.chief_complaints.map((complaint, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">
                            {complaint.complaints_data?.name || complaint.complaint_name}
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
                          {i < visit.chief_complaints.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Vitals */}
                {visit.vitals && Object.values(visit.vitals).some(Boolean) && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <Activity className="w-3 h-3 text-blue-600" /> Vitals
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                      {[
                        ["BP", visit.vitals?.BP],
                        ["PR", visit.vitals?.PR],
                        ["SPO₂", visit.vitals?.SPO],
                        ["Sugar", visit.vitals?.Sugar],
                        ["Weight", visit.vitals?.Weight],
                        ["Temperature", visit.vitals?.Temp],
                      ].map(([label, val]) => (
                        <div
                          key={label}
                          className="text-center py-0.5 px-1 bg-blue-50/40 rounded-md border border-blue-100"
                        >
                          <div className="text-[9px] font-bold text-gray-500 uppercase tracking-tight">
                            {label}
                          </div>
                          <div className="font-bold text-[11px] text-blue-700">
                            {val || "--"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Examination */}
                {visit.examination && Object.values(visit.examination).some(Boolean) && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <Stethoscope className="w-3 h-3 text-blue-600" /> Examination
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs">
                      {["RS", "CVS", "CNS", "PA", "Others"].map((key) => (
                        visit.examination[key] ? (
                          <div key={key}>
                            <div className="text-[10px] text-gray-500 font-semibold">
                              {key === "Others" ? "Other" : key}
                            </div>
                            <div className="font-medium text-gray-800">
                              {visit.examination[key]}
                            </div>
                          </div>
                        ) : null
                      ))}
                    </div>
                  </div>
                )}

                {/* Diagnosis */}
                {visit.diagnosis_detail?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-blue-600" /> Diagnosis
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                      {visit.diagnosis_detail.map((diagnosis, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">
                            {diagnosis.diagnosis_data?.diagnosis_name || diagnosis.name}
                          </span>
                          {diagnosis.duration && (
                            <span className="text-gray-500 ml-1">
                              ({diagnosis.duration})
                            </span>
                          )}
                          {i < visit.diagnosis_detail.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Prescriptions */}
                {visit.given_medicine?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-900 mb-0.5 flex items-center gap-1">
                      <Pill className="w-3 h-3 text-blue-600" /> Prescriptions
                    </div>
                    <div className="overflow-x-auto border border-blue-100 rounded-md bg-blue-50/30 p-1">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-blue-200/70 text-blue-900/70 text-[10px]">
                            <th className="text-left py-0.5">Medicine</th>
                            <th className="text-left py-0.5">Dose</th>
                            <th className="text-left py-0.5">Qty</th>
                            <th className="text-left py-0.5">Intake</th>
                          </tr>
                        </thead>
                        <tbody>
                          {visit.given_medicine.map((m, i) => (
                            <tr key={i} className="border-b border-blue-100/80 last:border-0">
                              <td className="py-0.5 font-semibold text-blue-700">
                                {m.medicine_data?.medicine_name || m.name || "--"}
                              </td>
                              <td className="py-0.5 font-semibold text-blue-700">{m.doses || "--"}</td>
                              <td className="py-0.5 font-semibold text-blue-700">{m.quantity || "--"}</td>
                              <td className="py-0.5 font-semibold text-blue-700">{m.intake_type || "--"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Medical History */}
                {visit.past_history?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <History className="w-3 h-3 text-blue-600" /> Medical History
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                      {visit.past_history.map((history, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">
                            {history.past_history_data?.name || history.name}
                          </span>
                          {history.duration && (
                            <span className="text-gray-500 ml-1">
                              ({history.duration})
                            </span>
                          )}
                          {i < visit.past_history.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Advice */}
                {visit.adviced?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <ClipboardList className="w-3 h-3 text-blue-600" /> Advice
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                      {visit.adviced.map((advice, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">
                            {advice.opinion_details_data?.opinion_name || advice.opinion_name || advice.name}
                          </span>
                          {advice.datetime && (
                            <span className="text-gray-500 ml-1">
                              ({advice.datetime})
                            </span>
                          )}
                          {i < visit.adviced.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Suggested Diet */}
                {visit.suggested_diet?.length > 0 && (
                  <div className="border-b border-gray-100 pb-1.5 last:border-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <FileText className="w-3 h-3 text-blue-600" /> Suggested Diet
                    </div>
                    <div className="text-xs flex flex-wrap items-center gap-x-1 gap-y-0.5">
                      {visit.suggested_diet.map((d, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-medium text-gray-800">{d.name || "--"}</span>
                          {i < visit.suggested_diet.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Next Visit */}
                {visit.nextVisit?.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <CalendarDays className="w-3 h-3 text-blue-600" /> Next Visit
                    </div>
                    <div className="bg-blue-50 px-2 py-0.5 rounded border border-blue-100 inline-flex flex-wrap items-center gap-x-1 text-xs">
                      {visit.nextVisit.map((nv, i) => (
                        <span key={i} className="inline-flex items-center">
                          <span className="font-semibold text-blue-700">{nv.visit}</span>
                          {nv.datetime && <span className="text-blue-600 ml-1">({formatNextVisitDate(nv.datetime)})</span>}
                          {i < visit.nextVisit.length - 1 && (
                            <span className="text-black font-bold mr-1">,</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Services */}
                {visit.service_id?.length > 0 && (
                  <div className="border-t border-gray-100 pt-1.5 mt-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5 flex items-center gap-1">
                      <Stethoscope className="w-3 h-3 text-blue-600" /> Services
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {visit.service_id.map((s, i) => (
                        <span key={i} className="inline-flex items-center bg-gray-100 px-2 py-0.5 rounded text-gray-800 font-medium">
                          {s.service_name || s.name || `Service #${s.id || s}`}
                          {(s.service_price != null || s.price != null) && (
                            <span className="text-gray-500 ml-1">(₹{s.service_price || s.price})</span>
                          )}
                        </span>
                      ))}
                      {visit.amount_paid != null && (
                        <span className="font-bold text-gray-700 ml-auto">
                          Total: ₹{Number(visit.amount_paid).toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VisitPad;
