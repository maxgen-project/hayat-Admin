import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { formatDate, formatDateTime, formatDateWithDay } from "../utils/dateUtils";
import {
  getOpdById,
  opdVisitById,
  opdVisitByVisitId,
  opinion,
} from "../services/opd.services";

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

const getTimingText = (doses) => {
  if (!doses) return "";
  const trimmed = doses.trim();

  if (trimmed.includes("-")) {
    const parts = trimmed.split("-").map((p) => p.trim());
    if (parts.length === 3) {
      return `Morning ${parts[0] || "0"} | Evening ${parts[1] || "0"} | Night ${parts[2] || "0"}`;
    }
    if (parts.length === 4) {
      return `Morning ${parts[0] || "0"} | Afternoon ${parts[1] || "0"} | Evening ${parts[2] || "0"} | Night ${parts[3] || "0"}`;
    }
  }

  return trimmed;
};

const getNonEmptyArray = (...arrays) => {
  for (const arr of arrays) {
    if (Array.isArray(arr) && arr.length > 0) return arr;
  }
  return [];
};

const formatOpdState = (opdData, visitData = null) => {
  if (!opdData) return null;
  if (visitData) {
    let visitDateStr = formatDate(opdData.date || "");
    let visitTimeStr = opdData.time;
    if (visitData.datetime) {
      const dt = new Date(visitData.datetime);
      if (!isNaN(dt.getTime())) {
        visitDateStr = formatDate(dt);
        let hours = dt.getHours();
        const minutes = String(dt.getMinutes()).padStart(2, "0");
        const period = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12;
        visitTimeStr = `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
      }
    }

    return {
      id: opdData.id,
      sr_no: opdData.sr_no,
      patient_name: opdData.patient_name,
      age: opdData.age,
      gender: opdData.gender,
      address: opdData.address,
      mobile_no: opdData.mobile_no,
      date: visitDateStr,
      time: visitTimeStr,

      chief_complaints: getNonEmptyArray(visitData?.chief_complaints, opdData.chief_complaints),
      vitals: (visitData?.vitals && Object.keys(visitData.vitals).length > 0) ? visitData.vitals : (opdData.vitals || {}),
      examination: (visitData?.examination && Object.keys(visitData.examination).length > 0) ? visitData.examination : (opdData.examination || {}),
      past_history: getNonEmptyArray(visitData?.past_history, opdData.past_history),
      diagnosis_detail: getNonEmptyArray(visitData?.diagnosis_detail, opdData.diagnosis_detail),
      given_medicine: getNonEmptyArray(visitData?.given_medicine, opdData.given_medicine),
      adviced: getNonEmptyArray(visitData?.adviced, opdData.adviced, opdData.advice),
      Note: getNonEmptyArray(visitData?.Note, visitData?.note, opdData.Note, opdData.note),
      suggested_diet: getNonEmptyArray(visitData?.suggested_diet, visitData?.diet, opdData.suggested_diet, opdData.diet),
      nextVisit: getNonEmptyArray(visitData?.nextVisit, visitData?.next_visit, opdData.nextVisit, opdData.next_visit),
    };
  }

  return {
    id: opdData.id,
    sr_no: opdData.sr_no,
    patient_name: opdData.patient_name,
    age: opdData.age,
    gender: opdData.gender,
    address: opdData.address,
    mobile_no: opdData.mobile_no,
    date: formatDate(opdData.date || ""),
    time: opdData.time,

    chief_complaints: opdData.chief_complaints || [],
    vitals: opdData.vitals || {},
    examination: opdData.examination || {},
    past_history: opdData.past_history || [],
    diagnosis_detail: opdData.diagnosis_detail || [],
    given_medicine: opdData.given_medicine || [],
    adviced: opdData.adviced || opdData.advice || [],
    Note: opdData.Note || opdData.note || [],
    suggested_diet: opdData.suggested_diet || opdData.diet || [],
    nextVisit: opdData.nextVisit || opdData.next_visit || [],
  };
};

const getInitialOpinionsMap = () => {
  try {
    const cached = localStorage.getItem("master_opinion");
    if (!cached) return {};
    const parsed = JSON.parse(cached);
    const list = Array.isArray(parsed) ? parsed : (parsed?.data || parsed?.results || []);
    const map = {};
    list.forEach((op) => {
      if (op && op.id) {
        map[op.id] = op.opinion_name || op.name || "";
      }
    });
    return map;
  } catch (e) {
    return {};
  }
};

const OpdPrescription = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const printParam = new URLSearchParams(location.search).get("print");
  const visitIdParam = new URLSearchParams(location.search).get("visit_id");
  const preloadedOpd = location.state?.preloadedOpd;

  // Initialize immediately from preloaded data if available (e.g. from OPD Update "Save & Print")
  const [opd, setOpd] = useState(() => {
    if (preloadedOpd && !visitIdParam) {
      return formatOpdState(preloadedOpd);
    }
    return null;
  });
  const [opinionsMap, setOpinionsMap] = useState(getInitialOpinionsMap);

  useEffect(() => {
    // If we have preloaded OPD and no visit_id, data is already ready.
    // Fetch opinions in the background only if not yet cached.
    if (preloadedOpd && !visitIdParam) {
      if (Object.keys(opinionsMap).length === 0) {
        opinion()
          .then((opRes) => {
            const opList = Array.isArray(opRes) ? opRes : (opRes?.data || opRes?.results || []);
            const opMap = {};
            opList.forEach((op) => {
              if (op && op.id) {
                opMap[op.id] = op.opinion_name || op.name || "";
              }
            });
            if (Object.keys(opMap).length > 0) {
              setOpinionsMap(opMap);
              try { localStorage.setItem("master_opinion", JSON.stringify(opList)); } catch (e) {}
            }
          })
          .catch((err) => console.warn("Background opinion fetch failed:", err));
      }
      return;
    }

    let isMounted = true;
    const fetchData = async () => {
      try {
        const promises = [getOpdById(id)];
        if (visitIdParam) {
          promises.push(opdVisitByVisitId(visitIdParam));
        }
        const needOpinion = Object.keys(opinionsMap).length === 0;
        if (needOpinion) {
          promises.push(opinion());
        }

        const results = await Promise.allSettled(promises);
        if (!isMounted) return;

        let opdData = null;
        if (results[0].status === "fulfilled" && results[0].value) {
          const res = results[0].value;
          opdData = Array.isArray(res.data) ? res.data[0] : (res.data || res);
        }

        let visitData = null;
        let opinionIndex = 1;
        if (visitIdParam) {
          opinionIndex = 2;
          if (results[1].status === "fulfilled" && results[1].value) {
            const res = results[1].value;
            const vData = res?.data || res;
            visitData = Array.isArray(vData) ? vData[0] : vData;
          }
        }

        if (needOpinion && results[opinionIndex] && results[opinionIndex].status === "fulfilled") {
          const res = results[opinionIndex].value;
          const opList = Array.isArray(res) ? res : (res?.data || res?.results || []);
          const opMap = {};
          opList.forEach((op) => {
            if (op && op.id) {
              opMap[op.id] = op.opinion_name || op.name || "";
            }
          });
          if (Object.keys(opMap).length > 0) {
            setOpinionsMap((prev) => ({ ...opMap, ...prev }));
            try { localStorage.setItem("master_opinion", JSON.stringify(opList)); } catch (e) {}
          }
        }

        if (opdData) {
          setOpd(formatOpdState(opdData, visitData));
        }
      } catch (err) {
        console.error("Error fetching prescription data:", err);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [id, visitIdParam]);

  // Auto-print if print parameter is true - fast trigger once content is ready
  useEffect(() => {
    if (opd && printParam === "true") {
      const timer = setTimeout(() => {
        window.print();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [opd, printParam]);

  if (!opd) {
    return (
      <div className="max-w-4xl mx-auto p-12 min-h-screen font-sans flex flex-col items-center justify-center text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-700 font-medium text-sm">Preparing Prescription...</p>
      </div>
    );
  }
  const capitalizeWords = (str) => {
    return str
      ?.toLowerCase()
      .split(" ")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };
  const currentDateTime = formatDateTime(new Date());

  return (
    <div className="max-w-4xl mx-auto p-4 bg-gray-50 min-h-screen font-sans text-gray-800 print:bg-white print:p-0 print:m-0">
      {/* SURGICAL PRINT STYLES */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
} 
        @media print {
          /* HIDE SIDEBAR, ADMIN HEADER, AND ACTION BUTTONS */
          
          aside, 
          nav, 
          .print-hidden,
          div[class*="md:hidden flex items-center p-4 bg-white border-b"],
          .flex.h-screen.overflow-hidden > div:first-child,
          .bg-indigo-800,
          button {
            display: none !important;
          }

          /* HIDE SCROLLBARS */
          * {
            -ms-overflow-style: none !important;
            scrollbar-width: none !important;
          }
          *::-webkit-scrollbar {
            display: none !important;
          }
          
      @page { 
            margin: 0; 
            size: A4;
          } 
          
          body { 
            background: white !important; 
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
          }

          main {
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }

          /* Force every possible scrollable/fixed-height ancestor layout
             wrapper to release its clipping, so content can flow to
             additional printed pages instead of being cut off. */
          html, body, #root, #root > div, #root > div > div,
          .overflow-y-auto, .overflow-auto, .overflow-hidden,
          .h-screen {
            height: auto !important;
            max-height: none !important;
            min-height: 0 !important;
            overflow: visible !important;
          }

          .prescription-content {
            border: none !important;
            box-shadow: none !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 8mm 25mm !important;
          }
        }

        /* Typography matching Image 1 */
        .rx-title { font-weight: 600 !important; color: #000; font-size: 13px; }
        .section-label { font-weight: 600; font-size: 13px; color: #000; text-transform: uppercase; }
        .data-text { font-size: 13px; color: #000; line-height: 1.4; }
        .rx-mark { font-size: 16px; font-weight: 600; margin-bottom: 2px; color: #000; }
        
        /* Medicine table matching Image 2 */
        .medicine-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 3px;
          border: 1.5px solid #000 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .medicine-table th { 
          color: #000; 
          font-weight: 600; 
          font-size: 12px;
          text-align: center;
          padding: 4px 6px;
          border: 1.5px solid #000 !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        .med-name { font-weight: 500; font-size: 13px; text-transform: uppercase; color: #000; margin: 0; line-height: 1.2; }
        .med-sub { font-size: 11px; color: #333; margin-top: 1px; font-weight: 500; line-height: 1.2; }
        .medicine-table td { 
          padding: 3px 6px;
          font-size: 12px;
          vertical-align: middle;
          color: #000;
          border: 1.5px solid #000 !important;
        }
        .medicine-table tr {
          page-break-inside: avoid;
          break-inside: avoid;
        }


     .keep-together {
       page-break-inside: avoid;
       break-inside: avoid;
     }
        `,
        }}
      />

      {/* ===== ACTION BAR (Hidden on Print) ===== */}
      <div className="flex gap-2 mb-4 print-hidden">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-4 py-2 bg-white border rounded-lg shadow-sm hover:bg-gray-50 transition-all text-sm"
        >
          <ArrowLeft size={18} /> Back
        </button>
        <button
          onClick={() => window.print()}
          data-print-btn="true"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-500 text-white rounded-lg shadow-md hover:bg-indigo-700 transition-all text-sm"
        >
          <Printer size={18} /> Print Prescription
        </button>
      </div>

      {/* ===== PRESCRIPTION CONTENT ===== */}
      <div className="prescription-content bg-white shadow-sm border rounded-xl p-8 md:px-12 md:py-8 print:shadow-none print:border-none print:rounded-none flex flex-col print:min-h-[297mm] min-h-[900px]">
        <div style={{ height: "140pt" }} />
        {/* 1. PATIENT HEADER BOX */}
        <div className="border border-black rounded-xl p-4 mb-4">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <h1 className="rx-title flex items-center font-semibold" style={{ fontWeight: 600, fontSize: "13px" }}>
                ({opd.sr_no !== undefined && opd.sr_no !== null ? String(opd.sr_no).padStart(2, "0") : (opd.id ? String(opd.id).padStart(2, "0") : "01")}) &nbsp; <span>{capitalizeWords(opd.patient_name)}</span>&nbsp;  ({opd.age}/{opd.gender})
              </h1>
              <p className="data-text font-semibold">
                {capitalizeWords(opd.address)} / {opd.mobile_no}
              </p>
            </div>
            <div className="text-right space-y-1">
              <p className="data-text font-semibold">
                {opd.date} {opd.time || ""}
              </p>
              <p className="data-text font-semibold uppercase">UHID : HP{opd.id}</p>
            </div>
          </div>
        </div>

        {/* 2. THREE-COLUMN DATA - titles always shown, values blank if missing */}
        <div className="grid grid-cols-3 gap-6 mb-1">
          <div>
            <h4 className="section-label ">CHIEF COMPLAINTS:</h4>
            <div className="data-text">
              {opd.chief_complaints?.length > 0 ? (
                opd.chief_complaints.map((c, i) => (
                  <p key={i}>{c.complaints_data?.name}</p>
                ))
              ) : (
                <p></p>
              )}
            </div>
          </div>

          <div>
            <h4 className="section-label ">VITALS:</h4>
            <div className="data-text">
              <p>BP: {opd.vitals?.BP && opd.vitals.BP !== "-" ? opd.vitals.BP : ""}</p>
              <p>PR: {opd.vitals?.PR && opd.vitals.PR !== "-" ? opd.vitals.PR : ""}</p>
              <p>SPO2: {opd.vitals?.SPO && opd.vitals.SPO !== "-" ? opd.vitals.SPO : ""}</p>
              <p>Sugar: {opd.vitals?.Sugar && opd.vitals.Sugar !== "-" ? opd.vitals.Sugar : ""}</p>
              <p>Weight: {opd.vitals?.Weight && opd.vitals.Weight !== "-" ? opd.vitals.Weight : ""}</p>
            </div>
          </div>

          <div>
            <h4 className="section-label">EXAMINATION:</h4>
            <div className="data-text">
              <p>RS: {opd.examination?.RS && opd.examination.RS !== "-" ? opd.examination.RS : ""}</p>
              <p>CVS: {opd.examination?.CVS && opd.examination.CVS !== "-" ? opd.examination.CVS : ""}</p>
              <p>CNS: {opd.examination?.CNS && opd.examination.CNS !== "-" ? opd.examination.CNS : ""}</p>
              <p>PA: {opd.examination?.PA && opd.examination.PA !== "-" ? opd.examination.PA : ""}</p>
              <p>Other: {opd.examination?.Other && opd.examination.Other !== "-" ? opd.examination.Other : ""}</p>
            </div>
          </div>
        </div>

        {/* 3. PAST HISTORY & DIAGNOSIS */}
        <div className="mb-2 space-y-1">
          <p className="data-text font-semibold flex gap-2">
            <span>PAST HISTORY:</span>
            <span className="font-normal">
              {opd.past_history?.length > 0
                ? opd.past_history.map((p) => p.past_history_data?.name).join(", ")
                : ""}
            </span>
          </p>

          <p className="data-text font-semibold flex gap-2">
            <span>DIAGNOSIS:</span>
            <span className="font-normal">
              {opd.diagnosis_detail?.length > 0
                ? opd.diagnosis_detail.map((d) => d.diagnosis_data?.diagnosis_name).join(", ")
                : ""}
            </span>
          </p>
        </div>

        {/* 4. MEDICINE SECTION (Matching Image 2) */}
        {opd.given_medicine?.length > 0 && (
          <div className="mb-4">
            <div className="rx-mark">Rx:</div>
            <table className="medicine-table">
              <thead>
                <tr>
                  <th className="w-12">Sr</th>
                  <th>Medicine</th>
                  <th className="w-32">Meal Time</th>
                  <th className="w-24">Dosage</th>
                  <th className="w-16">Qty</th>
                </tr>
              </thead>
              <tbody>
                {opd.given_medicine.map((m, i) => {
                  const timingText = getTimingText(m.doses);
                  return (
                    <tr key={i}>
                      <td className="text-center">{i + 1}</td>
                      <td>
                        <p className="med-name">
                          {m.medicine_data?.medicine_name || m.medicine_name || m.name || (typeof m.medicine_data === "string" ? m.medicine_data : "")}
                        </p>
                        {timingText && (
                          <p className="med-sub">
                            {timingText}
                          </p>
                        )}
                      </td>
                      <td className="text-center font-medium">
                        {m.intake_type}
                      </td>
                      <td className="text-center font-semibold">{m.doses}</td>
                      <td className="text-center font-semibold">{m.quantity}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 6. ADVICE, NOTES, SUGGESTED DIET, NEXT VISIT */}
        {(() => {
          const getAdviceText = (a) => {
            if (!a) return "";
            if (typeof a === "string") return a.trim();
            if (typeof a === "number") return (opinionsMap[a] || "").trim();
            if (typeof a === "object") {
              const nameFromDetails =
                typeof a.opinion_details_data === "object"
                  ? (a.opinion_details_data?.opinion_name || a.opinion_details_data?.name || "")
                  : (typeof a.opinion_details_data === "string" ? a.opinion_details_data : "");

              const idFromDetails =
                typeof a.opinion_details_data === "number"
                  ? a.opinion_details_data
                  : (typeof a.opinion_details_data === "object" ? a.opinion_details_data?.id : a.opinion_id);

              const nameFromMap = idFromDetails ? (opinionsMap[idFromDetails] || "") : "";

              return (
                nameFromDetails ||
                nameFromMap ||
                a.opinion_name ||
                a.name ||
                ""
              ).trim();
            }
            return "";
          };

          const getNoteText = (n) => {
            if (!n) return "";
            if (typeof n === "string") return n.trim();
            if (typeof n === "number") return (opinionsMap[n] || "").trim();
            if (typeof n === "object") {
              const nameFromDetails =
                typeof n.opinion_details_data === "object"
                  ? (n.opinion_details_data?.opinion_name || n.opinion_details_data?.name || "")
                  : (typeof n.opinion_details_data === "string" ? n.opinion_details_data : "");

              const idFromDetails =
                typeof n.opinion_details_data === "number"
                  ? n.opinion_details_data
                  : (typeof n.opinion_details_data === "object" ? n.opinion_details_data?.id : n.opinion_id);

              const nameFromMap = idFromDetails ? (opinionsMap[idFromDetails] || "") : "";

              return (
                nameFromDetails ||
                nameFromMap ||
                n.opinion_name ||
                n.name ||
                n.note ||
                ""
              ).trim();
            }
            return "";
          };

          const getDietText = (d) => {
            if (!d) return "";
            if (typeof d === "string") return d.trim();
            if (typeof d === "object") {
              return (
                d.name ||
                d.diet_name ||
                d.diet_data?.name ||
                (typeof d.diet_data === "string" ? d.diet_data : "") ||
                ""
              ).trim();
            }
            return "";
          };

          const getNextVisitText = (v) => {
            if (!v) return "";
            if (typeof v === "string") return v.trim();
            if (typeof v === "object") {
              const visitStr = (v.visit || "").trim();
              const dateStr = v.datetime ? formatNextVisitDate(v.datetime) : "";
              if (visitStr && dateStr) return `${visitStr} (${dateStr})`;
              return visitStr || dateStr || "";
            }
            return "";
          };

          const adviceItems = (Array.isArray(opd.adviced) ? opd.adviced : [])
            .map(getAdviceText)
            .filter(Boolean);
          const adviceText = adviceItems.join(", ");

          const noteItems = (Array.isArray(opd.Note) ? opd.Note : [])
            .map(getNoteText)
            .filter(Boolean);
          const notesText = noteItems.join(", ");

          const dietItems = (Array.isArray(opd.suggested_diet) ? opd.suggested_diet : [])
            .map(getDietText)
            .filter(Boolean);
          const dietText = dietItems.join(", ");

          const nextVisitItems = (Array.isArray(opd.nextVisit) ? opd.nextVisit : [])
            .map(getNextVisitText)
            .filter(Boolean);
          const nextVisitText = nextVisitItems.join(", ");

          const hasAny = adviceText || notesText || dietText || nextVisitText;
          if (!hasAny) return null;

          return (
            <div className="keep-together space-y-1.5 mt-3 mb-4">
              {Boolean(adviceText) && (
                <div className="flex items-baseline gap-2">
                  <h4 className="section-label whitespace-nowrap">ADVICE :</h4>
                  <div className="data-text font-medium">{adviceText}</div>
                </div>
              )}

              {Boolean(notesText) && (
                <div className="flex items-baseline gap-2">
                  <h4 className="section-label whitespace-nowrap">NOTES:</h4>
                  <div className="data-text font-medium">{notesText}</div>
                </div>
              )}

              {Boolean(dietText) && (
                <div className="flex items-baseline gap-2">
                  <h4 className="section-label whitespace-nowrap">SUGGESTED DIET:</h4>
                  <div className="data-text font-medium">{dietText}</div>
                </div>
              )}

              {Boolean(nextVisitText) && (
                <div className="flex items-baseline gap-2">
                  <h4 className="section-label whitespace-nowrap">NEXT VISIT:</h4>
                  <div className="data-text font-medium">{nextVisitText}</div>
                </div>
              )}
            </div>
          );
        })()}

        {/* 5. FOOTER / SIGNATURE — pinned to the bottom of the page */}
        <div className="mt-auto flex justify-end items-end w-full pt-4">
          <div className="text-right">
            <div className="inline-block text-center">
              <p className="section-label">DOCTOR SIGNATURE</p>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5">
              Generated: {currentDateTime}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
export default OpdPrescription;
