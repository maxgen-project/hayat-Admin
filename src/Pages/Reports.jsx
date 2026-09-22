import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { FileText, Download, Plus, Loader2, RefreshCw, AlertTriangle, CheckCircle2, Calendar, Filter, XCircle, FileSpreadsheet, Database } from "lucide-react";
import { handleFitnessPrint } from "../utils/fitnessPrint";
import { formatDate as formatDateUtil } from "../utils/dateUtils";
import { getDoctors } from "../services/doctor.services";
import { getOpds } from "../services/opd.services";
import { getIpds } from "../services/ipd.services";
import { getLabForms } from "../services/labform.services";
import { getScalps } from "../services/scalp.services";
import { getAllDischarge, getAllFC } from "../services/certificates.services";
import { createRoot } from "react-dom/client";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { getDischarge } from "../services/certificates.services";
import * as XLSX from "xlsx";

const REPORT_TYPES = [
  { key: "opd", label: "OPD" },
  { key: "ipd", label: "IPD" },
  { key: "lab", label: "Lab" },
  { key: "scalp", label: "Scalp" },
  { key: "fitnessCertificate", label: "Fitness Certificate" },
  { key: "dischargeCertificate", label: "Discharge Certificate" },
  { key: "bill", label: "Bill" },

];

const toList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return data.data || data.results || [];
};

const safeText = (v) => {
  if (v === null || v === undefined) return "";
  return String(v);
};
const formatBool = (val) => {
  if (val === true || val === 'true' || val === 1) return 'YES';
  if (val === false || val === 'false' || val === 0) return 'NO';
  return val || 'NO';
};
const checkStatus = (list, label) => {
  if (!list || !Array.isArray(list)) return 'NO';
  const found = list.some(item => {
    const itemName = typeof item === 'string' ? item : item.name;
    return itemName?.toLowerCase().includes(label.toLowerCase());
  });
  return found ? 'YES' : 'NO';
};
let fitnessPDFHtml = (data) => {
  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8 flex flex-col items-center font-sans text-black">
      <style dangerouslySetInnerHTML={{
        __html: `
          @media screen {
            /* Hide scrollbars ONLY for this certificate view page on screen */
            html, body, main, div, section, .scrollbar-hide {
              scrollbar-width: none !important;
              -ms-overflow-style: none !important;
            }
            ::-webkit-scrollbar {
              display: none !important;
              width: 0 !important;
              height: 0 !important;
            }
            /* Hide the mobile Admin Panel bar ONLY on this page */
            .md\\:hidden {
              display: none !important;
            }
          }
  
          @media print {
            /* HIDE EVERYTHING EXCEPT THE CERTIFICATE */
            header, nav, aside, footer, .print-hidden, .print\:hidden, .md\:hidden, 
            [class*="sidebar"], [class*="Sidebar"], 
            .fixed, .sticky { 
              display: none !important; 
            }
            
            /* Force hide the sidebar specifically if it's a div */
            div[class*="bg-indigo-800"] {
              display: none !important;
            }
  
            @page { 
              margin: 0; 
              size: A4 portrait;
            }
            
            body, html, main, #root { 
              background: white !important; 
              margin: 0 !important; 
              padding: 0 !important;
              color: black !important;
              overflow: hidden !important; /* Prevents scrollbars & 2nd page in print */
              height: 100% !important;
            }

            .top-spacer {
              height: 150pt !important;
              min-height: 150pt !important;
              display: block !important;
            }
  
            ::-webkit-scrollbar {
              display: none !important;
            }
  
            .min-h-screen {
              background: white !important;
              padding: 0 !important;
              min-height: auto !important;
            }
  
            .certificate-container {
              width: 150mm !important;
              min-height: auto !important;
              margin: 0 auto !important;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
              box-sizing: border-box !important;
              display: block !important;
              overflow: hidden !important;
              transform: none !important;
            }
  
            .table-certificate th, .table-certificate td {
              padding: 4px 6px !important;
              font-size: 12px !important;
            }
            .text-header {
              font-size: 16px !important;
            }
            .signature-cell {
              height: 75px !important;
            }
            .mt-10-print-none {
              margin-top: 0 !important;
            }
          }
          
          .table-certificate {
            width: 100%;
            border-collapse: collapse;
            table-layout: fixed;
            background: white;
            border: 2px solid black;
          }
          .table-certificate th, .table-certificate td {
            border: 1.5px solid black;
            padding: 8px 12px;
            text-align: left;
            font-size: 14px;
          }
          .text-header {
            text-align: center !important;
            font-weight: 900 !important;
            font-size: 22px !important;
            letter-spacing: 0.5px;
          }
          .label-bold {
            font-weight: 800;
          }
          .section-header {
             width: 20%;
             vertical-align: middle;
          }
          .col-label {
             width: 20%;
          }
          .col-data {
             width: 26.66%;
          }
          .bg-highlight {
            background-color: #d1d5db !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        `}} />

      {/* Control Bar */}

      <div className="certificate-container w-full max-w-[850px] bg-white shadow-lg overflow-hidden p-4 md:p-8 scrollbar-hide">
        <div className="top-spacer" style={{ height: "150pt", minHeight: "150pt" }} />
        <table className="table-certificate">
          <colgroup>
            <col className="col-label" />
            <col className="col-data" />
            <col className="col-data" />
            <col className="col-data" />
          </colgroup>
          <tbody>
            {/* Title */}
            <tr className="bg-highlight">
              <td colSpan="4" className="text-header uppercase italic font-bold">Fitness Certificate</td>
            </tr>

            {/* Referrer & Date */}
            <tr>
              <td className="label-bold">Ref By Dr.</td>
              <td className="font-semibold">{data.referred_by || "N/A"}</td>
              <td className="font-bold">Date: {data.date || "N/A"}</td>
              <td className="font-bold">Fitness No: {data.sr_no || "N/A"}</td>
            </tr>

            {/* Patient Basic Info */}
            <tr>
              <td className="label-bold">Patient Name</td>
              <td colSpan="3" className="font-bold text-lg uppercase">{data.patient_name || "N/A"}</td>
            </tr>
            <tr>
              <td className="label-bold">Age / Gender</td>
              <td>{data.age || "N/A"} Yrs / {data.gender || "N/A"}</td>
              <td className="label-bold">UHID / OPD No.</td>
              <td>{data.uhid || "N/A"}</td>
            </tr>
            <tr>
              <td className="label-bold">Address</td>
              <td colSpan="3">{data.address || "N/A"}</td>
            </tr>

            {/* Vitals Section */}
            <tr className="bg-highlight">
              <td colSpan="4" className="font-bold uppercase tracking-wider text-center py-1">Vitals & Examination</td>
            </tr>
            <tr>
              <td className="label-bold">Height / Weight</td>
              <td>{data.height ? `${data.height} cm` : "N/A"} / {data.weight ? `${data.weight} kg` : "N/A"}</td>
              <td className="label-bold">Pulse / BP</td>
              <td>{data.pulse ? `${data.pulse} bpm` : "N/A"} / {data.bp || "N/A"}</td>
            </tr>
            <tr>
              <td className="label-bold">SpO2 / Temp</td>
              <td>{data.spo2 ? `${data.spo2}%` : "N/A"} / {data.temp ? `${data.temp} °F` : "N/A"}</td>
              <td className="label-bold">BMI</td>
              <td>{data.bmi || "N/A"}</td>
            </tr>

            {/* Medical History */}
            <tr className="bg-highlight">
              <td colSpan="4" className="font-bold uppercase tracking-wider text-center py-1">Medical History</td>
            </tr>
            <tr>
              <td className="label-bold">DM (Diabetes)</td>
              <td>{formatBool(data.is_dm)}</td>
              <td className="label-bold">HTN (Hypertension)</td>
              <td>{formatBool(data.is_htn)}</td>
            </tr>
            <tr>
              <td className="label-bold">IHD (Heart Disease)</td>
              <td>{formatBool(data.is_ihd)}</td>
              <td className="label-bold">Asthma / COPD</td>
              <td>{formatBool(data.is_asthma)}</td>
            </tr>
            <tr>
              <td className="label-bold">Other History</td>
              <td colSpan="3">{data.other_history || "None"}</td>
            </tr>

            {/* Systemic Examination */}
            <tr className="bg-highlight">
              <td colSpan="4" className="font-bold uppercase tracking-wider text-center py-1">Systemic Examination</td>
            </tr>
            <tr>
              <td className="label-bold">CVS</td>
              <td>{data.cvs || "S1 S2 Normal"}</td>
              <td className="label-bold">RS (Respiratory)</td>
              <td>{data.rs || "NVBS, Clear"}</td>
            </tr>
            <tr>
              <td className="label-bold">CNS</td>
              <td>{data.cns || "Conscious, Oriented"}</td>
              <td className="label-bold">P/A (Abdomen)</td>
              <td>{data.pa || "Soft, Non-tender"}</td>
            </tr>

            {/* Investigations & Fitness Status */}
            <tr className="bg-highlight">
              <td colSpan="4" className="font-bold uppercase tracking-wider text-center py-1">Investigations & Remarks</td>
            </tr>
            <tr>
              <td className="label-bold">Lab Results</td>
              <td colSpan="3">{data.investigations || "Within Normal Limits"}</td>
            </tr>
            <tr>
              <td className="label-bold">Fitness Status</td>
              <td colSpan="3" className="font-bold text-emerald-700 uppercase">{data.fitness_status || "FIT FOR PROCEDURE / SURGERY"}</td>
            </tr>
            <tr>
              <td className="label-bold">Remarks / Advice</td>
              <td colSpan="3">{data.remarks || "N/A"}</td>
            </tr>

            {/* Signatures */}
            <tr>
              <td colSpan="2" className="signature-cell vertical-bottom pt-8 text-center">
                <div className="font-bold border-t border-black inline-block px-8 pt-1">Patient / Relative Signature</div>
              </td>
              <td colSpan="2" className="signature-cell vertical-bottom pt-8 text-center">
                <div className="font-bold border-t border-black inline-block px-8 pt-1">Doctor's Signature & Stamp</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}


const handleFitnessPDFMaker = async (fData, customFilename) => {
  const zip = new JSZip();

  for (let i = 0; i < fData.length; i++) {
    const item = fData[i];

    // Create a temporary hidden container in DOM to render React component
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-99999px"; // hide far off-screen
    container.style.top = "0";
    container.style.width = "850px"; // match width of preview container
    container.style.background = "#fff";
    document.body.appendChild(container);

    const root = createRoot(container);
    root.render(fitnessPDFHtml(item));

    // Give react time to mount and styles to apply
    await new Promise((r) => setTimeout(r, 300));

    const targetEl = container.querySelector(".certificate-container");

    const canvas = await html2canvas(targetEl, {
      scale: 2, // quality
      useCORS: true,
      backgroundColor: "#ffffff",
      onclone: (doc) => {
        // Clean OKLCH colors if any exist
        doc.querySelectorAll("*").forEach((el) => {
          const style = getComputedStyle(el);

          if (style.color.includes("oklch")) {
            el.style.color = "#000";
          }

          if (style.backgroundColor.includes("oklch")) {
            el.style.backgroundColor = "#fff";
          }

          if (style.borderColor.includes("oklch")) {
            el.style.borderColor = "#000";
          }
        });
      },
    });

    const pdf = new jsPDF("p", "mm", "a4");

    const img = canvas.toDataURL("image/png");

    const pdfWidth = 210;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(img, "PNG", 0, 0, pdfWidth, pdfHeight);

    const blob = pdf.output("blob");

    zip.file(
      `${item.patient_name.replace(/[^\w\s]/gi, "_")}_${item.id}.pdf`,
      blob
    );

    root.unmount();
    container.remove();
  }

  const zipBlob = await zip.generateAsync({
    type: "blob",
  });

  saveAs(zipBlob, customFilename || "Fitness_Certificates.zip");

}
// ---- Helper functions (local to this component) ----

// Robust Date Parser to avoid JS Date parsing month/day swap issues with DD-MM-YYYY strings
const parseDateString = (input) => {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  const s = String(input).trim();
  if (!s) return null;

  // 1. Try DD-MM-YYYY or DD/MM/YYYY with optional time (e.g. "12-09-2026", "05/09/2026 02:30 PM", "12-09-2026 14:30:00")
  const ddmmyyyyRegex = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(.*))?$/;
  const ddmmyyyyMatch = s.match(ddmmyyyyRegex);
  if (ddmmyyyyMatch) {
    const day = parseInt(ddmmyyyyMatch[1], 10);
    const month = parseInt(ddmmyyyyMatch[2], 10) - 1; // 0-indexed month
    const year = parseInt(ddmmyyyyMatch[3], 10);
    const timeStr = ddmmyyyyMatch[4] ? ddmmyyyyMatch[4].trim() : "";

    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (timeStr) {
      const isPm = /pm$/i.test(timeStr);
      const isAm = /am$/i.test(timeStr);
      const cleanTime = timeStr.replace(/(am|pm)/i, "").trim();
      const timeParts = cleanTime.split(":").map((t) => parseInt(t, 10));

      if (!isNaN(timeParts[0])) hours = timeParts[0];
      if (!isNaN(timeParts[1])) minutes = timeParts[1];
      if (!isNaN(timeParts[2])) seconds = timeParts[2];

      if (isPm && hours < 12) hours += 12;
      if (isAm && hours === 12) hours = 0;
    }

    const dateObj = new Date(year, month, day, hours, minutes, seconds);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj;
    }
  }

  // 2. Try YYYY-MM-DD or YYYY/MM/DD (e.g. "2026-09-12", "2026-09-12 14:30:00", "2026-09-12T14:30:00.000Z")
  const yyyymmddRegex = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(.*))?$/;
  const yyyymmddMatch = s.match(yyyymmddRegex);
  if (yyyymmddMatch) {
    const year = parseInt(yyyymmddMatch[1], 10);
    const month = parseInt(yyyymmddMatch[2], 10) - 1;
    const day = parseInt(yyyymmddMatch[3], 10);
    const timeStr = yyyymmddMatch[4] ? yyyymmddMatch[4].trim() : "";

    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (timeStr) {
      const isPm = /pm$/i.test(timeStr);
      const isAm = /am$/i.test(timeStr);
      const cleanTime = timeStr.replace(/(am|pm|z)/i, "").trim();
      const timeParts = cleanTime.split(":").map((t) => parseInt(t, 10));

      if (!isNaN(timeParts[0])) hours = timeParts[0];
      if (!isNaN(timeParts[1])) minutes = timeParts[1];
      if (!isNaN(timeParts[2])) seconds = timeParts[2];

      if (isPm && hours < 12) hours += 12;
      if (isAm && hours === 12) hours = 0;
    }

    const dateObj = new Date(year, month, day, hours, minutes, seconds);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj;
    }
  }

  // 3. Fallback to standard JS Date parsing
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d;

  // 4. Fallback for ISO space-to-T
  if (s.includes(" ") && s.includes(":")) {
    const isoLike = s.replace(" ", "T");
    const d2 = new Date(isoLike);
    if (!Number.isNaN(d2.getTime())) return d2;
  }

  return null;
};

const onlyDate = (dateStr) => {
  if (!dateStr) return "N/A";
  const d = parseDateString(dateStr);
  if (!d) return dateStr;
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

const onlyTime = (dateStr) => {
  if (!dateStr) return "N/A";
  const d = parseDateString(dateStr);
  if (!d) return "N/A";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
};

const formatDosage = (dosage) => {
  if (!dosage) return "";
  const parts = dosage.split("-");
  if (parts.length === 3) {
    return `Morning: ${parts[0]} | Afternoon: ${parts[1]} | Evening: ${parts[2]}`;
  }
  return dosage;
};

const formatNextVisit = (nextVisitStr, dischargeDateStr) => {
  if (!nextVisitStr) return null;
  const nvDate = parseDateString(nextVisitStr);
  if (!nvDate) return nextVisitStr;

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = daysOfWeek[nvDate.getDay()];
  const formattedDate = `${String(nvDate.getDate()).padStart(2, '0')}-${String(nvDate.getMonth() + 1).padStart(2, '0')}-${nvDate.getFullYear()}, ${dayName}`;

  const baseDate = dischargeDateStr ? (parseDateString(dischargeDateStr) || new Date()) : new Date();
  baseDate.setHours(0, 0, 0, 0);
  const targetDate = new Date(nvDate);
  targetDate.setHours(0, 0, 0, 0);

  const diffTime = targetDate.getTime() - baseDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays > 0) return `${formattedDate} (After ${diffDays} Days)`;
  if (diffDays === 0) return `${formattedDate} (Today)`;
  return formattedDate;
};

// ---- JSX template (Page 1 + Page 2 as separate divs, ids used for capture) ----
let dischargePDFHtml = (d) => {
  const diagnosisStr = (d.diagnosis || []).map(x => x.diagnosis_name || x.name).join(", ").toUpperCase();
  const clinicalNotesStr = (d.clinical_notes || []).map(x => x.opinion_name || x.name).join(", ").toUpperCase();
  const treatmentGivenStr = (d.treatment_chart || [])
    .map(t => t.medicine_data?.medicine_name || t.medicine_name)
    .filter(Boolean)
    .join(", ")
    .toUpperCase();

  const conditionStr = d.discharge_condition
    ? Object.entries(d.discharge_condition)
      .filter(([k, v]) => k !== "date_time" && v)
      .map(([k, v]) => `${k.toUpperCase()} ${String(v).toUpperCase()}`)
      .join(" ")
    : "N/A";

  const advicedStr = (d.adviced || [])
    .map(a => (a.opinion_details_data?.opinion_name || a.opinion_name || "").toUpperCase())
    .filter(Boolean)
    .join(", ");

  const noteStr = (d.Note || [])
    .map(n => (n.opinion_details_data?.opinion_name || n.opinion_name || "").toUpperCase())
    .filter(Boolean)
    .join(", ");

  const nextVisitFormatted = formatNextVisit(d.next_visit, d.datetime_discharge);

  return (
    <div className="font-sans text-black bg-white">
      <style dangerouslySetInnerHTML={{
        __html: `
        .dc-page {
          padding: 15mm;
          width: 210mm;
          box-sizing: border-box;
          background: #fff;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 11pt;
          color: #000;
          line-height: 1.4;
        }
        .dc-first-page { padding-top: 35mm; }
        .dc-main-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #000;
          table-layout: fixed;
        }
        .dc-main-table td, .dc-main-table th {
          border: 1px solid #000;
          padding: 12px 14px;
          vertical-align: top;
          font-size: 11pt;
          font-family: Arial, Helvetica, sans-serif;
          line-height: 1.4;
        }
        .dc-text-center { text-align: center; }
        .dc-text-bold { font-weight: 700; }
        .dc-text-uppercase { text-transform: uppercase; }
        .dc-label-cell { font-weight: 400; }
        .dc-value-cell { font-weight: 700; }
        .dc-title-cell {
          text-align: center;
          font-size: 14pt;
          font-weight: 700;
          vertical-align: middle !important;
        }
        .dc-particulars-box {
          border: 1px solid black;
          border-radius: 12px;
          padding: 12px 20px;
          margin-bottom: 25px;
          display: flex;
          justify-content: space-between;
          font-weight: 800;
        }
        .dc-section-title {
          font-weight: 800;
          margin-top: 20px;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .dc-bg-highlight { background-color: transparent !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      `}} />

      {/* ---------- PAGE 1 ---------- */}
      <div id="dc-page-1" className="dc-page dc-first-page">
        <table className="dc-main-table">
          <colgroup>
            <col style={{ width: "32%" }} />
            <col style={{ width: "34%" }} />
            <col style={{ width: "34%" }} />
          </colgroup>
          <tbody>
            <tr className="dc-bg-highlight">
              <td colSpan="3" className="dc-title-cell">DISCHARGE CERTIFICATE</td>
            </tr>
            <tr>
              <td className="dc-label-cell">PATIENT'S NAME:</td>
              <td colSpan="2" className="dc-value-cell">{d.patient_name?.toUpperCase() || "N/A"}</td>
            </tr>
            <tr className="dc-bg-highlight">
              <td className="dc-label-cell">AGE/SEX: <span className="dc-text-bold">{d.age || "N/A"} / {d.gender || "N/A"}</span></td>
              <td colSpan="2" className="dc-label-cell">ADDRESS: <span className="dc-text-bold">{d.address?.toUpperCase() || "N/A"}</span></td>
            </tr>
            <tr>
              <td className="dc-label-cell">DOA: <span className="dc-text-bold">{onlyDate(d.datetime_admission)}</span><br />TOA: <span className="dc-text-bold">{onlyTime(d.datetime_admission)}</span></td>
              <td className="dc-label-cell">DOD: <span className="dc-text-bold">{onlyDate(d.datetime_discharge)}</span><br />TOD: <span className="dc-text-bold">{onlyTime(d.datetime_discharge)}</span></td>
              <td className="dc-label-cell">BED NO: <span className="dc-text-bold">{d.bed_data?.name?.toUpperCase() || ""} {d.bed_data?.bed_number || ""}</span></td>
            </tr>
            <tr className="dc-bg-highlight">
              <td className="dc-label-cell">TYPE OF DISCHARGE:</td>
              <td colSpan="2" className="dc-value-cell">{d.type_of_discharge?.toUpperCase() || "N/A"}</td>
            </tr>
            <tr>
              <td className="dc-label-cell">DIAGNOSIS:</td>
              <td colSpan="2" className="dc-value-cell">{diagnosisStr || "N/A"}</td>
            </tr>
            <tr className="dc-bg-highlight">
              <td className="dc-label-cell">CLINICAL NOTES:</td>
              <td colSpan="2" className="dc-value-cell">{clinicalNotesStr || "N/A"}</td>
            </tr>
            <tr>
              <td className="dc-label-cell">INVESTIGATION:</td>
              <td colSpan="2" className="dc-value-cell" style={{ whiteSpace: "pre-line" }}>{d.investigation?.toUpperCase() || "N/A"}</td>
            </tr>
            <tr className="dc-bg-highlight">
              <td className="dc-label-cell">TREATMENT GIVEN:</td>
              <td colSpan="2" className="dc-value-cell">{treatmentGivenStr || "N/A"}</td>
            </tr>
            <tr>
              <td className="dc-label-cell">CONDITION ON DISCHARGE:</td>
              <td colSpan="2" className="dc-value-cell">{conditionStr}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ---------- PAGE 2 ---------- */}
      <div id="dc-page-2" className="dc-page">
        <div className="dc-particulars-box">
          <div>
            {d.sr_no || ""} : {d.patient_name?.toUpperCase()} ({d.age} / {d.gender})<br />
            {d.address?.toUpperCase()} / {d.mobile}
          </div>
          <div style={{ textAlign: "right" }}>
            {onlyDate(d.datetime_discharge)} {onlyTime(d.datetime_discharge)}<br />
            UHID : {d.uhid?.toUpperCase() || "P" + (d.id || "")}
          </div>
        </div>

        {(d.Rx && d.Rx.length > 0) && (
          <>
            <div className="dc-text-bold dc-text-uppercase" style={{ marginBottom: "10px" }}>RX ON DISCHARGE</div>
            <table className="dc-main-table">
              <thead>
                <tr>
                  <th style={{ border: "1px solid black", padding: "6px", width: "50px" }}>SR</th>
                  <th style={{ border: "1px solid black", padding: "6px" }}>MEDICINE</th>
                  <th style={{ border: "1px solid black", padding: "6px" }}>MEAL TIME</th>
                  <th style={{ border: "1px solid black", padding: "6px" }}>DOSAGE</th>
                  <th style={{ border: "1px solid black", padding: "6px", width: "60px" }}>QTY</th>
                </tr>
              </thead>
              <tbody>
                {d.Rx.map((r, i) => (
                  <tr key={i}>
                    <td className="dc-text-center">{i + 1}</td>
                    <td className="dc-text-bold">
                      {(r.medicine_data?.medicine_name || r.medicine_name || "").toUpperCase()}
                      <br />
                      <small style={{ fontWeight: 400 }}>{formatDosage(r.doses || r.dosage)}</small>
                    </td>
                    <td>{(r.medicine_data?.meal_time || r.meal_time || "AFTER MEAL").toUpperCase()}</td>
                    <td>{(r.doses || r.dosage || "STAT").toUpperCase()}</td>
                    <td className="dc-text-center">{r.quantity || "1"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {advicedStr && (
          <>
            <div className="dc-section-title">ADVICE:</div>
            <div className="dc-text-uppercase" style={{ paddingLeft: "5px" }}>{advicedStr}</div>
          </>
        )}

        {nextVisitFormatted && (
          <div className="dc-section-title">
            NEXT VISIT: <span style={{ fontWeight: 500 }}>{nextVisitFormatted.toUpperCase()}</span>
          </div>
        )}

        {noteStr && (
          <>
            <div className="dc-section-title">NOTE:</div>
            <div className="dc-text-uppercase" style={{ paddingLeft: "5px" }}>{noteStr}</div>
          </>
        )}
      </div>
    </div>
  );
};

// ---- PDF maker (2 pages per record, zipped like fitness) ----
const handleDischargePDFMaker = async (fData, customFilename) => {
  const zip = new JSZip();

  for (let i = 0; i < fData.length; i++) {
    const item = fData[i];

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-99999px";
    container.style.top = "0";
    container.style.width = "794px"; // ~210mm at 96dpi
    container.style.background = "#fff";
    document.body.appendChild(container);

    const root = createRoot(container);
    root.render(dischargePDFHtml(item));

    await new Promise((r) => setTimeout(r, 300));

    const cleanOklch = (doc) => {
      doc.querySelectorAll("*").forEach((el) => {
        const style = getComputedStyle(el);
        if (style.color.includes("oklch")) el.style.color = "#000";
        if (style.backgroundColor.includes("oklch")) el.style.backgroundColor = "#fff";
        if (style.borderColor.includes("oklch")) el.style.borderColor = "#000";
      });
    };

    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = 210;

    // Page 1
    const page1El = container.querySelector("#dc-page-1");
    const canvas1 = await html2canvas(page1El, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#fff",
      onclone: cleanOklch,
    });
    const img1 = canvas1.toDataURL("image/png");
    const pdfHeight1 = (canvas1.height * pdfWidth) / canvas1.width;
    pdf.addImage(img1, "PNG", 0, 0, pdfWidth, pdfHeight1);

    // Page 2
    const page2El = container.querySelector("#dc-page-2");
    const canvas2 = await html2canvas(page2El, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#fff",
      onclone: cleanOklch,
    });
    const img2 = canvas2.toDataURL("image/png");
    const pdfHeight2 = (canvas2.height * pdfWidth) / canvas2.width;
    pdf.addPage();
    pdf.addImage(img2, "PNG", 0, 0, pdfWidth, pdfHeight2);

    const blob = pdf.output("blob");

    zip.file(
      `${(item.patient_name || "discharge").replace(/[^\w\s]/gi, "_")}_${item.id}.pdf`,
      blob
    );

    root.unmount();
    container.remove();
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, customFilename || "Discharge_Certificates.zip");
};

const detectDateValue = (row) => {
  if (!row) return null;

  const candidates = [
    row?.date,
    row?.datetime_admission,
    row?.date_time,
    row?.datetime,
    row?.datetime_discharge,
    row?.admission_date,
    row?.discharge_date,
    row?.visit_date,
    row?.appointment_date,
    row?.issue_date,
    row?.created_at,
    row?.created,
    row?.createdAt,
    row?.updated_at,
  ];

  for (const c of candidates) {
    if (!c) continue;
    const parsed = parseDateString(c);
    if (parsed) return parsed;
  }

  return null;
};

// ---- Bill PDF HTML template matching BillPdfGenerate.jsx (/ipd-bill/:id) ----
let billPDFHtml = (item) => {
  const hsd = item.hospital_service_data || {};
  const services = hsd.services || [];
  const bedStr = `${item.bed_data?.name || ''} ${item.bed_data?.bed_number || item.bed_no || ''}`.trim() || "Not Available";
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="font-sans text-black bg-white p-6" style={{ width: "800px", margin: "0 auto", boxSizing: "border-box" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        .bill-title { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 25px; color: #000; text-transform: uppercase; }
        .bill-info-table { width: 100%; border-collapse: collapse; margin-bottom: 0px; border: 1.5px solid #000; }
        .bill-info-table th, .bill-info-table td { border: 1.5px solid #000; padding: 10px; font-size: 13px; color: #000; }
        .bill-info-table th { background-color: #d1d5db !important; font-weight: bold; width: 15%; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .bill-info-table td { width: 35%; font-weight: bold; text-transform: uppercase; }

        .bill-services-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; }
        .bill-services-table th, .bill-services-table td { border: 1.5px solid #000; padding: 10px; font-size: 13px; color: #000; }
        .bill-services-table thead th { background-color: #9ca3af !important; font-weight: bold; text-align: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

        .bill-bg-light-gray { background-color: #d1d5db !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .bill-bg-red { background-color: #fca5a5 !important; color: #b91c1c !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

        .bill-signatures { 
          display: flex; 
          justify-content: space-between; 
          margin-top: 100px; 
          padding: 0 10px;
        }
        .bill-signature-box { text-align: center; font-size: 13px; color: #000; font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
      `}} />

      <div className="bill-title">{hsd.bill_type || 'PROVISIONAL BILL'}</div>

      <table className="bill-info-table">
        <tbody>
          <tr>
            <th>Patient Name</th>
            <td>{item.patient_name || 'Not Available'}{item.age ? ` (${item.age}/${item.gender || ''})` : ''}</td>
            <th>Date</th>
            <td>{todayStr}</td>
          </tr>
          <tr>
            <th>Mobile</th>
            <td>{item.mobile || item.mobile_no || 'Not Available'}</td>
            <th>Bill No</th>
            <td>{item.sr_no || item.id || ''}</td>
          </tr>
          <tr>
            <th>Address</th>
            <td>{item.address || 'Not Available'}</td>
            <th>Bed No</th>
            <td>{bedStr}</td>
          </tr>
          <tr>
            <th>DOA</th>
            <td>{onlyDate(item.datetime_admission) || 'Not Available'}</td>
            <th>DOD</th>
            <td>{onlyDate(item.datetime_discharge) || 'Pending'}</td>
          </tr>
        </tbody>
      </table>

      <table className="bill-services-table">
        <thead>
          <tr>
            <th style={{ width: '8%' }}>Sr</th>
            <th style={{ width: '47%', textAlign: 'left' }}>Service Particulars</th>
            <th style={{ width: '15%' }}>Rate</th>
            <th style={{ width: '10%' }}>Qty</th>
            <th style={{ width: '20%' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {services && services.length > 0 ? (
            services.map((s, idx) => (
              <tr key={idx}>
                <td className="text-center">{idx + 1}</td>
                <td className="font-bold">{(s.hospital_service_data?.name || s.name || 'UNKNOWN SERVICE').toUpperCase()}</td>
                <td className="text-right">{Number(s.fees || 0).toFixed(2)}</td>
                <td className="text-center">{s.quantity || '1'}</td>
                <td className="text-right">{Number(s.total || 0).toFixed(2)}</td>
              </tr>
            ))
          ) : (
            <tr><td colSpan="5" className="text-center">No services added</td></tr>
          )}

          <tr className="bill-bg-light-gray">
            <td colSpan="4" className="font-bold text-left uppercase">GROSS TOTAL:</td>
            <td className="text-right font-bold">{Number(hsd.gross_total || 0).toFixed(2)}</td>
          </tr>
          {Number(hsd.discount_total || 0) > 0 && (
            <tr className="bill-bg-light-gray">
              <td colSpan="4" className="font-bold text-left uppercase">DISCOUNT:</td>
              <td className="text-right font-bold">{Number(hsd.discount_total || 0).toFixed(2)}</td>
            </tr>
          )}
          <tr className="bill-bg-light-gray">
            <td colSpan="4" className="font-bold text-left uppercase">ADVANCED PAID:</td>
            <td className="text-right font-bold">{Number(hsd.advanced_paid || 0).toFixed(2)}</td>
          </tr>
          <tr className="bill-bg-light-gray">
            <td colSpan="4" className="font-bold text-left uppercase">TOTAL PAID:</td>
            <td className="text-right font-bold">{Number(hsd.total_paid || 0).toFixed(2)}</td>
          </tr>
          <tr className="bill-bg-red">
            <td colSpan="4" className="font-bold text-left uppercase">BALANCE DUE:</td>
            <td className="text-right font-bold">{Number(hsd.total_due || 0).toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      <div className="bill-signatures">
        <div className="bill-signature-box">Doctor's Signature</div>
        <div className="bill-signature-box">Cashier's Signature</div>
      </div>
    </div>
  );
};

// ---- Bill PDF Maker (ZIP of PDF files matching /ipd-bill/:id) ----
const handleBillPDFMaker = async (fData, customFilename) => {
  const zip = new JSZip();
  let skippedCount = 0;

  for (let i = 0; i < fData.length; i++) {
    const item = fData[i];
    const hsd = item.hospital_service_data;

    // Skip records with no bill data (empty array / null / undefined)
    if (!hsd || Array.isArray(hsd) || Object.keys(hsd).length === 0) {
      skippedCount++;
      continue;
    }

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-99999px";
    container.style.top = "0";
    container.style.width = "800px";
    container.style.background = "#fff";
    document.body.appendChild(container);

    const root = createRoot(container);
    root.render(billPDFHtml(item));

    await new Promise((r) => setTimeout(r, 300));

    const cleanOklch = (doc) => {
      doc.querySelectorAll("*").forEach((el) => {
        const style = getComputedStyle(el);
        if (style.color.includes("oklch")) el.style.color = "#000";
        if (style.backgroundColor.includes("oklch")) el.style.backgroundColor = "#fff";
        if (style.borderColor.includes("oklch")) el.style.borderColor = "#000";
      });
    };

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      onclone: cleanOklch,
    });

    const pdf = new jsPDF("p", "mm", "a4");
    const img = canvas.toDataURL("image/png");
    const pdfWidth = 210;
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

    pdf.addImage(img, "PNG", 0, 0, pdfWidth, pdfHeight);
    const blob = pdf.output("blob");

    zip.file(
      `${(item.patient_name || "bill").replace(/[^\w\s]/gi, "_")}_${item.id}.pdf`,
      blob
    );

    root.unmount();
    container.remove();
  }

  if (skippedCount > 0) {
    toast.info(`${skippedCount} record(s) skipped — no bill data available`);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, customFilename || "Bill_Reports.zip");
};

const rowDoctorId = (row, type) => {
  if (type === "opd") {
    return (
      row?.doctor_id ||           // Direct doctor_id
      row?.doctor?.id ||          // Nested doctor object with id
      row?.doctor?._id ||         // Nested doctor object with _id
      row?.doctor_data?.id ||     // doctor_data object
      row?.doctor_data?._id ||    // doctor_data with _id
      row?.doctorId ||            // camelCase version
      row?.DoctorId ||            // PascalCase version
      row?.assigned_doctor ||     // Alternative field name
      row?.consulting_doctor ||   // Alternative field name
      (row?.doctor && typeof row.doctor === 'object' ? (row.doctor.id || row.doctor._id) : null) ||
      null
    );
  }

  return (
    row?.doctor_data?.id ||
    row?.doctor_data?._id ||
    row?.doctor_id ||
    row?.doctor?.id ||
    row?.doctor?._id ||
    row?.doctorId ||
    null
  );
};

const formatDateForCsv = (d) => {
  if (!d) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `\t${dd}-${mm}-${yyyy}`;
};

const escapeCsv = (v) => {
  const s = safeText(v);
  if (s.includes("\n") || s.includes(",") || s.includes("\"")) {
    return `"${s.replaceAll("\"", '""')}"`;
  }
  return s;
};

const buildCsvFromColumns = (rows, columns) => {
  const headers = (columns || []).map((c) => safeText(c.header));
  const lines = [headers.map(escapeCsv).join(",")];

  for (const r of rows || []) {
    const line = (columns || []).map((c) => {
      try {
        return escapeCsv(c.get(r));
      } catch {
        return "";
      }
    });
    lines.push(line.join(","));
  }

  return lines.join("\n");
};

const getBedNameForIpd = (r) => {
  const b = r?.bed_data;
  if (b && typeof b === "object") {
    if (b.name && b.bed_number) return `${b.name}-${b.bed_number}`;
    return b.name || b.bed_number || "";
  }
  return r?.bed_no ? String(r.bed_no) : "";
};

const formatAdmissionDateForIpd = (val) => {
  if (!val) return "";
  return String(val).replace(/\s+/g, " ").trim();
};

const formatDischargeDateForIpd = (r) => {
  const isDischarged = Boolean(r?.is_discharge) || r?.is_discharge === 1 || r?.is_discharge === "1" || r?.is_discharge === "true" || r?.is_discharge === true;
  if (!isDischarged && !r?.datetime_discharge) return "Not Discharged";
  if (!r?.datetime_discharge) return isDischarged ? "Discharged" : "Not Discharged";
  return String(r.datetime_discharge).replace(/\s+/g, " ").trim();
};

const getPaymentSlotForIpd = (r, idx) => {
  const pd = r?.payment_details;
  const payments = (pd && !Array.isArray(pd) && Array.isArray(pd.payments)) ? pd.payments : [];
  if (!payments[idx]) {
    return { amount: "", mode: "", date: "", staffName: "", isReceived: "" };
  }
  const p = payments[idx];
  const amount = (p?.amount !== undefined && p?.amount !== null && p?.amount !== "") ? Number(p.amount) : "";
  const mode = p?.payment_mode || "";
  const date = p?.payment_date_time || "";
  let staffName = "";
  if (p?.staff_data && typeof p.staff_data === "object") {
    staffName = p.staff_data.staff_name || p.staff_data.name || "";
  } else if (typeof p?.staff_data === "string") {
    staffName = p.staff_data;
  } else if (p?.staff_name) {
    staffName = p.staff_name;
  }
  let isReceived = "";
  if (p?.is_received !== undefined && p?.is_received !== null && p?.is_received !== "") {
    const val = p.is_received;
    if (val === true || val === "true" || val === 1 || val === "Yes") isReceived = "Yes";
    else if (val === false || val === "false" || val === 0 || val === "No") isReceived = "No";
    else isReceived = String(val);
  }
  return { amount, mode, date, staffName, isReceived };
};

const getIsReceivedForIpd = (r) => {
  const pd = r?.payment_details;
  if (pd && !Array.isArray(pd) && pd.is_received !== undefined && pd.is_received !== null) {
    const val = pd.is_received;
    if (val === true || val === "true" || val === 1 || val === "Yes") return "Yes";
    if (val === false || val === "false" || val === 0 || val === "No") return "No";
    return String(val);
  }
  const hsd = r?.hospital_service_data;
  if (hsd && typeof hsd === "object" && !Array.isArray(hsd) && hsd.is_receive !== undefined && hsd.is_receive !== null) {
    const val = hsd.is_receive;
    if (val === true || val === "true" || val === 1 || val === "Yes") return "Yes";
    if (val === false || val === "false" || val === 0 || val === "No") return "No";
    return String(val);
  }
  return "No";
};

const buildIpdReportRows = (rows) => {
  return (rows || []).map((r) => {
    const isDischarged = Boolean(r?.is_discharge) || r?.is_discharge === 1 || r?.is_discharge === "1" || r?.is_discharge === "true" || r?.is_discharge === true;
    const pd = (r?.payment_details && !Array.isArray(r.payment_details)) ? r.payment_details : null;
    const hsd = (r?.hospital_service_data && typeof r.hospital_service_data === "object" && !Array.isArray(r.hospital_service_data)) ? r.hospital_service_data : null;

    const p1 = getPaymentSlotForIpd(r, 0);
    const p2 = getPaymentSlotForIpd(r, 1);
    const p3 = getPaymentSlotForIpd(r, 2);
    const p4 = getPaymentSlotForIpd(r, 3);

    return {
      "ID": Number(r?.id),
      "Sr No": r?.sr_no ? String(r.sr_no) : "",
      "Patient Name": r?.patient_name || r?.name || "",
      "Age": (r?.age !== undefined && r?.age !== null && r?.age !== "") ? (Number(r.age) || r.age) : "",
      "Gender": r?.gender || "",
      "Address": r?.address || "",
      "Mobile": r?.mobile ? String(r.mobile) : (r?.mobile_no ? String(r.mobile_no) : ""),
      "Doctor Name": r?.doctor_data?.doctor_name || r?.doctor_data?.name || r?.doctor_name || "",
      "Bed Name": getBedNameForIpd(r),
      "Admission Date": formatAdmissionDateForIpd(r?.datetime_admission),
      "Discharge Date": formatDischargeDateForIpd(r),
      "Discharge Time": "",
      "Total Amount": Number(pd?.total_amount ?? hsd?.gross_total ?? 0),
      "Advanced Paid": Number(pd?.total_paid ?? hsd?.advanced_paid ?? 0),
      "Balance Due": Number(pd?.total_unpaid ?? hsd?.total_due ?? 0),
      "1st Payment Amount": p1.amount,
      "1st Payment Mode": p1.mode,
      "1st Payment Date": p1.date,
      "1st Payment Staff Name": p1.staffName,
      "1st Payment Is Received": p1.isReceived,
      "2nd Payment Amount": p2.amount,
      "2nd Payment Mode": p2.mode,
      "2nd Payment Date": p2.date,
      "2nd Payment Staff Name": p2.staffName,
      "2nd Payment Is Received": p2.isReceived,
      "3rd Payment Amount": p3.amount,
      "3rd Payment Mode": p3.mode,
      "3rd Payment Date": p3.date,
      "3rd Payment Staff Name": p3.staffName,
      "3rd Payment Is Received": p3.isReceived,
      "4th Payment Amount": p4.amount,
      "4th Payment Mode": p4.mode,
      "4th Payment Date": p4.date,
      "4th Payment Staff Name": p4.staffName,
      "4th Payment Is Received": p4.isReceived,
      "Discharge Status": isDischarged ? "Discharged" : "Admitted",
      "Is Discharge": isDischarged ? "Yes" : "No",
      "Is Received": getIsReceivedForIpd(r),
    };
  });
};

const getColumnsForType = (type) => {
  const doctorName = (r) => {
    return (
      r?.doctor_data?.doctor_name ||
      r?.doctor_data?.name ||
      r?.doctor?.doctor_name ||
      r?.doctor?.name ||
      r?.doctor_name ||
      r?.assigned_doctor_name ||
      ""
    );
  };

  const date = (r) => formatDateForCsv(detectDateValue(r));

  if (type === "opd") {
    return [
      { header: "OPD ID", get: (r) => r?.id ?? r?.opd_id ?? r?.opd_number ?? "" },
      { header: "Date", get: date },
      { header: "SR Number", get: (r) => r?.sr_no ?? "" },
      { header: "Address", get: (r) => r?.address ?? "" },
      {
        header: "Time", get: (r) => {
          const d = detectDateValue(r);
          if (!d) return "";
          const t = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          return `\t${t}`;
        }
      },
      { header: "Patient Name", get: (r) => r?.patient_name ?? r?.name ?? r?.patient?.name ?? "" },
      {
        header: "Mobile", get: (r) => {
          const val = r?.mobile_no ?? r?.mobile ?? r?.phone ?? "";
          return val ? `\t${val}` : "";
        }
      },
      { header: "Age", get: (r) => r?.age ?? "" },
      { header: "Gender", get: (r) => r?.gender ?? "" },
      { header: "Doctor", get: doctorName },
      { header: "Total Amount", get: (r) => r?.total_amount ?? r?.amount ?? r?.fees ?? "" },
      { header: "Payment Mode", get: (r) => r?.payment_mode ?? r?.payment_method ?? "" },
      { header: "Status", get: (r) => r?.status ?? r?.visit_status ?? "" },
    ];
  }

  if (type === "ipd") {
    return [
      { header: "ID", get: (r) => Number(r?.id) },
      { header: "Sr No", get: (r) => r?.sr_no ? String(r.sr_no) : "" },
      { header: "Patient Name", get: (r) => r?.patient_name || r?.name || "" },
      { header: "Age", get: (r) => (r?.age !== undefined && r?.age !== null && r?.age !== "") ? (Number(r.age) || r.age) : "" },
      { header: "Gender", get: (r) => r?.gender || "" },
      { header: "Address", get: (r) => r?.address || "" },
      { header: "Mobile", get: (r) => r?.mobile ? String(r.mobile) : (r?.mobile_no ? String(r.mobile_no) : "") },
      { header: "Doctor Name", get: (r) => r?.doctor_data?.doctor_name || r?.doctor_data?.name || r?.doctor_name || "" },
      { header: "Bed Name", get: getBedNameForIpd },
      { header: "Admission Date", get: (r) => formatAdmissionDateForIpd(r?.datetime_admission) },
      { header: "Discharge Date", get: formatDischargeDateForIpd },
      { header: "Discharge Time", get: () => "" },
      {
        header: "Total Amount",
        get: (r) => {
          const pd = (r?.payment_details && !Array.isArray(r.payment_details)) ? r.payment_details : null;
          const hsd = (r?.hospital_service_data && typeof r.hospital_service_data === "object" && !Array.isArray(r.hospital_service_data)) ? r.hospital_service_data : null;
          return Number(pd?.total_amount ?? hsd?.gross_total ?? 0);
        }
      },
      {
        header: "Advanced Paid",
        get: (r) => {
          const pd = (r?.payment_details && !Array.isArray(r.payment_details)) ? r.payment_details : null;
          const hsd = (r?.hospital_service_data && typeof r.hospital_service_data === "object" && !Array.isArray(r.hospital_service_data)) ? r.hospital_service_data : null;
          return Number(pd?.total_paid ?? hsd?.advanced_paid ?? 0);
        }
      },
      {
        header: "Balance Due",
        get: (r) => {
          const pd = (r?.payment_details && !Array.isArray(r.payment_details)) ? r.payment_details : null;
          const hsd = (r?.hospital_service_data && typeof r.hospital_service_data === "object" && !Array.isArray(r.hospital_service_data)) ? r.hospital_service_data : null;
          return Number(pd?.total_unpaid ?? hsd?.total_due ?? 0);
        }
      },
      { header: "1st Payment Amount", get: (r) => getPaymentSlotForIpd(r, 0).amount },
      { header: "1st Payment Mode", get: (r) => getPaymentSlotForIpd(r, 0).mode },
      { header: "1st Payment Date", get: (r) => getPaymentSlotForIpd(r, 0).date },
      { header: "1st Payment Staff Name", get: (r) => getPaymentSlotForIpd(r, 0).staffName },
      { header: "1st Payment Is Received", get: (r) => getPaymentSlotForIpd(r, 0).isReceived },
      { header: "2nd Payment Amount", get: (r) => getPaymentSlotForIpd(r, 1).amount },
      { header: "2nd Payment Mode", get: (r) => getPaymentSlotForIpd(r, 1).mode },
      { header: "2nd Payment Date", get: (r) => getPaymentSlotForIpd(r, 1).date },
      { header: "2nd Payment Staff Name", get: (r) => getPaymentSlotForIpd(r, 1).staffName },
      { header: "2nd Payment Is Received", get: (r) => getPaymentSlotForIpd(r, 1).isReceived },
      { header: "3rd Payment Amount", get: (r) => getPaymentSlotForIpd(r, 2).amount },
      { header: "3rd Payment Mode", get: (r) => getPaymentSlotForIpd(r, 2).mode },
      { header: "3rd Payment Date", get: (r) => getPaymentSlotForIpd(r, 2).date },
      { header: "3rd Payment Staff Name", get: (r) => getPaymentSlotForIpd(r, 2).staffName },
      { header: "3rd Payment Is Received", get: (r) => getPaymentSlotForIpd(r, 2).isReceived },
      { header: "4th Payment Amount", get: (r) => getPaymentSlotForIpd(r, 3).amount },
      { header: "4th Payment Mode", get: (r) => getPaymentSlotForIpd(r, 3).mode },
      { header: "4th Payment Date", get: (r) => getPaymentSlotForIpd(r, 3).date },
      { header: "4th Payment Staff Name", get: (r) => getPaymentSlotForIpd(r, 3).staffName },
      { header: "4th Payment Is Received", get: (r) => getPaymentSlotForIpd(r, 3).isReceived },
      {
        header: "Discharge Status",
        get: (r) => (Boolean(r?.is_discharge) || r?.is_discharge === 1 || r?.is_discharge === "1" || r?.is_discharge === "true" || r?.is_discharge === true) ? "Discharged" : "Admitted"
      },
      {
        header: "Is Discharge",
        get: (r) => (Boolean(r?.is_discharge) || r?.is_discharge === 1 || r?.is_discharge === "1" || r?.is_discharge === "true" || r?.is_discharge === true) ? "Yes" : "No"
      },
      { header: "Is Received", get: getIsReceivedForIpd },
    ];
  }

  if (type === "lab") {
    return [
      { header: "Lab ID", get: (r) => r?.id ?? r?.lab_id ?? "" },
      { header: "SR No", get: (r) => r?.sr_no ?? r?.serial_no ?? "" },
      { header: "Date", get: date },
      { header: "Patient Name", get: (r) => r?.name ?? r?.patient_name ?? r?.patient?.name ?? "" },
      {
        header: "Mobile", get: (r) => {
          const val = r?.mobile_no ?? r?.mobile ?? "";
          return val ? `\t${val}` : "";
        }
      },
      { header: "Age", get: (r) => r?.age ?? "" },
      { header: "Gender", get: (r) => r?.gender ?? "" },
      { header: "Payment Mode", get: (r) => r?.payment_mode ?? r?.payment_method ?? "" },
      { header: "Total Amount", get: (r) => r?.total_amount ?? r?.lab_investigation_fees ?? r?.amount ?? "" },
    ];
  }

  return [
    { header: "ID", get: (r) => r?.id ?? "" },
    { header: "Date", get: date },
    { header: "Patient Name", get: (r) => r?.patient_name ?? r?.name ?? r?.patient?.name ?? "" },
    {
      header: "Mobile", get: (r) => {
        const val = r?.mobile_no ?? r?.mobile ?? "";
        return val ? `\t${val}` : "";
      }
    },
    { header: "Age", get: (r) => r?.age ?? "" },
    { header: "Gender", get: (r) => r?.gender ?? "" },
    { header: "Amount", get: (r) => r?.total_amount ?? r?.amount ?? "" },
  ];
};

const downloadTextFile = (text, filename, mime = "text/csv;charset=utf-8") => {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export default function Reports() {
  const [type, setType] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isAllData, setIsAllData] = useState(false);

  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [doctorLimit, setDoctorLimit] = useState(10);

  const [rawData, setRawData] = useState([]);
  const [dataLoadError, setDataLoadError] = useState(null);

  const abortControllerRef = useRef(null);
  const fetchSeqRef = useRef(0);

  const showDoctor = type === "opd";

  useEffect(() => {
    (async () => {
      try {
        const d = await getDoctors();
        const list = toList(d);
        setDoctors(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error("Error loading doctors:", error);
        setDoctors([]);
        toast.error("Failed to load doctors list");
      }
    })();
  }, []);

  useEffect(() => {
    setDoctorId("");
    setFromDate("");
    setToDate("");
    setIsAllData(false);
  }, [type]);

  const shownDoctors = useMemo(() => {
    if (!Array.isArray(doctors)) return [];
    return doctors.slice(0, doctorLimit);
  }, [doctors, doctorLimit]);

  const fetchReportData = async (targetType = type) => {
    if (!targetType || (!isAllData && (!fromDate || !toDate))) {
      setRawData([]);
      setDataLoadError(null);
      setLoading(false);
      return;
    }

    // Cancel any previous ongoing fetch request immediately
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const currentSeq = ++fetchSeqRef.current;

    setLoading(true);
    setDataLoadError(null);
    setRawData([]); // Clear previous data for clean transition

    try {
      let res;
      const options = { signal: controller.signal };

      // Query params for backend filtering across endpoints
      const queryParams = {
        all: true,
        page_size: "all",
      };

      if (!isAllData) {
        if (fromDate) queryParams.from_date = fromDate;
        if (toDate) queryParams.to_date = toDate;
      }

      if (targetType === "opd" && doctorId) {
        queryParams.doctor_id = doctorId;
      }

      if (targetType === "opd") {
        res = await getOpds(queryParams, options);
      } else if (targetType === "ipd") {
        res = await getIpds(queryParams, options);
      } else if (targetType === "lab") {
        res = await getLabForms(queryParams, options);
      } else if (targetType === "scalp") {
        res = await getScalps(queryParams, options);
      } else if (targetType === "fitnessCertificate") {
        res = await getAllFC(queryParams, options);
      } else if (targetType === "dischargeCertificate") {
        res = await getAllDischarge(queryParams, options);
      } else if (targetType === "bill") {
        res = await getIpds(queryParams, options);
      } else {
        res = null;
      }

      // Ignore results if user switched inputs while this fetch was in progress
      if (currentSeq !== fetchSeqRef.current || controller.signal.aborted) {
        return;
      }

      const list = toList(res);
      const dataArray = Array.isArray(list) ? list : [];

      setRawData(dataArray);

      if (dataArray.length === 0) {
        toast.info(isAllData ? `No ${targetType.toUpperCase()} records found in server` : `No ${targetType.toUpperCase()} records found between ${fromDate} and ${toDate}`);
      } else {
        toast.success(`Loaded ${dataArray.length} ${targetType.toUpperCase()} records ${isAllData ? "(All Data)" : ""}`);
      }
    } catch (e) {
      // Ignore abort/cancel errors silently
      if (e?.name === "CanceledError" || e?.name === "AbortError" || e?.code === "ERR_CANCELED" || controller.signal.aborted) {
        console.log("Fetch request cancelled by user input change");
        return;
      }

      if (currentSeq !== fetchSeqRef.current) return;

      console.error(`Failed to load ${targetType} data:`, e);
      setDataLoadError(e.message || "Could not connect to server or fetch records.");
      toast.error(`Failed to load ${targetType.toUpperCase()} report data: ${e.message || "Unknown error"}`);
      setRawData([]);
    } finally {
      if (currentSeq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!type || (!isAllData && (!fromDate || !toDate))) {
      setRawData([]);
      setDataLoadError(null);
      setLoading(false);
      return;
    }
    fetchReportData(type);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, fromDate, toDate, doctorId, isAllData]);

  const filtered = useMemo(() => {
    const rows = Array.isArray(rawData) ? rawData : [];

    if (isAllData) {
      if (showDoctor && doctorId) {
        const doctorIdStr = String(doctorId);
        return rows.filter((r) => {
          const id = rowDoctorId(r, type);
          return String(id ?? "") === doctorIdStr;
        });
      }
      return rows;
    }

    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59`) : null;

    const filteredRows = rows.filter((r) => {
      // Date filtering fallback using robust date parser
      const d = detectDateValue(r);
      if (from && (!d || d < from)) return false;
      if (to && (!d || d > to)) return false;

      // Doctor filtering for OPD
      if (showDoctor && doctorId) {
        const id = rowDoctorId(r, type);
        const doctorIdStr = String(doctorId);
        const rowDoctorIdStr = String(id ?? "");
        return rowDoctorIdStr === doctorIdStr;
      }

      return true;
    });

    return filteredRows;
  }, [rawData, fromDate, toDate, doctorId, showDoctor, type, isAllData]);

  const fetchAllDataHandler = () => {
    if (!type) {
      toast.error("Please select a Report Type first");
      return;
    }
    setFromDate("");
    setToDate("");
    setIsAllData(true);
    toast.info(`Fetching ALL records for ${REPORT_TYPES.find((t) => t.key === type)?.label}...`);
  };

  const todayOnly = () => {
    setIsAllData(false);
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const s = `${yyyy}-${mm}-${dd}`;
    setFromDate(s);
    setToDate(s);
    toast.info(`Date range set to today: ${s}`);
  };

  const clearDates = () => {
    setFromDate("");
    setToDate("");
    setIsAllData(false);
    setRawData([]);
    toast.info("Cleared filters. Select Date Range or click 'Fetch All Data'.");
  };

  const generateReportFilename = (typeKey, extension) => {
    const typeLabelMap = {
      opd: "OPD_Report",
      ipd: "IPD_Report",
      lab: "Lab_Report",
      scalp: "Scalp_Report",
      fitnessCertificate: "Fitness_Certificates",
      dischargeCertificate: "Discharge_Certificates",
      bill: "Bill_Report",
    };

    const prefix = typeLabelMap[typeKey] || `${typeKey}_Report`;

    let dateSuffix = "";
    if (isAllData) {
      const today = new Date().toISOString().split("T")[0];
      dateSuffix = `All_Data_${today}`;
    } else if (fromDate && toDate) {
      dateSuffix = fromDate === toDate ? fromDate : `${fromDate}_to_${toDate}`;
    } else if (fromDate) {
      dateSuffix = `From_${fromDate}`;
    } else if (toDate) {
      dateSuffix = `Until_${toDate}`;
    } else {
      dateSuffix = new Date().toISOString().split("T")[0];
    }

    return `${prefix}_${dateSuffix}.${extension}`.replaceAll(" ", "_");
  };

  const downloadReport = async () => {
    if (!type) {
      toast.error("Please select a Report Type first");
      return;
    }

    if (!isAllData && (!fromDate || !toDate)) {
      toast.error("Please select From and To dates or click 'Fetch All Data'");
      return;
    }

    if (showDoctor && !doctorId) {
      toast.error("Please select a doctor");
      return;
    }

    if (filtered.length === 0) {
      toast.warning("No records found for the selected criteria");
      return;
    }

    setDownloading(true);
    try {
      if (type === "fitnessCertificate") {
        const filename = generateReportFilename(type, "zip");
        await handleFitnessPDFMaker(filtered, filename);
        toast.success(`Fitness Certificates ZIP downloaded as "${filename}" (${filtered.length} records)`);
        return;
      }
      if (type === "dischargeCertificate") {
        const filename = generateReportFilename(type, "zip");
        await handleDischargePDFMaker(filtered, filename);
        toast.success(`Discharge Certificates ZIP downloaded as "${filename}" (${filtered.length} records)`);
        return;
      }
      if (type === "bill") {
        const filename = generateReportFilename(type, "zip");
        await handleBillPDFMaker(filtered, filename);
        toast.success(`Bill PDF Reports ZIP downloaded as "${filename}" (${filtered.length} records)`);
        return;
      }

      if (type === "ipd") {
        const rows = buildIpdReportRows(filtered);
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "IPD");
        const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
        const blob = new Blob([excelBuffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
        });
        const filename = generateReportFilename(type, "xlsx");
        saveAs(blob, filename);
        toast.success(`IPD Report downloaded as "${filename}" (${filtered.length} records)`);
        return;
      }

      const columns = getColumnsForType(type);
      const csv = buildCsvFromColumns(filtered, columns);
      const filename = generateReportFilename(type, "csv");
      downloadTextFile(csv, filename);
      toast.success(`Report downloaded as "${filename}" (${filtered.length} records)`);
    } catch (err) {
      console.error("Error downloading report:", err);
      toast.error(`Error generating report: ${err.message || "Unknown error"}`);
    } finally {
      setDownloading(false);
    }
  };

  const selectedDoctorName = useMemo(() => {
    if (!doctorId) return "";
    const d = (doctors || []).find((x) => String(x?.id) === String(doctorId));
    return d?.doctor_name || d?.name || "";
  }, [doctorId, doctors]);

  const selectedSummary = useMemo(() => {
    const typeLabel = REPORT_TYPES.find((t) => t.key === type)?.label || "";
    if (!typeLabel) return "No Report Type Selected";
    const doc = showDoctor && selectedDoctorName ? ` | Doctor: ${selectedDoctorName}` : "";
    const range = isAllData
      ? "All Historical Records (No Date Limit)"
      : (fromDate && toDate ? `${fromDate} to ${toDate}` : (fromDate ? `From ${fromDate}` : (toDate ? `Until ${toDate}` : "Select Date Range")));

    return `${typeLabel} Report${doc} | Range: ${range}`;
  }, [type, fromDate, toDate, showDoctor, selectedDoctorName, isAllData]);

  return (
    <div className="hp-page">
      <div className="hp-page-bg">
        <div className="hp-blob hp-animate-float -top-24 -left-28 h-80 w-80 bg-gradient-to-br from-indigo-400/70 via-fuchsia-400/60 to-sky-400/60" />
        <div
          className="hp-blob hp-animate-float top-10 -right-24 h-72 w-72 bg-gradient-to-br from-emerald-400/60 via-cyan-400/60 to-indigo-400/50"
          style={{ animationDelay: "-1.6s" }}
        />
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <FileSpreadsheet className="text-indigo-600 h-8 w-8" />
              Reports Dashboard
            </h1>
            <div className="mt-2 text-sm text-gray-600">Generate, filter and download accurate hospital reports</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 sm:p-6 hp-animate-pop">
          <div className="flex items-center justify-between mb-6 border-b pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <FileText className="text-indigo-600" size={20} />
              </div>
              <div>
                <div className="text-xl font-bold text-gray-800">Generate Report</div>
                <div className="text-xs text-gray-500">Select report type and date range or click "Fetch All Data" below</div>
              </div>
            </div>

            {/* Quick Status Pill */}
            <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700">
              <span className={`h-2 w-2 rounded-full ${!type ? "bg-slate-400" : (!isAllData && (!fromDate || !toDate)) ? "bg-amber-400" : loading ? "bg-amber-500 animate-ping" : dataLoadError ? "bg-rose-500" : "bg-emerald-500"}`} />
              {!type ? "Select Report Type" : (!isAllData && (!fromDate || !toDate)) ? "Select Date / All Data" : loading ? "Fetching Data..." : dataLoadError ? "Server Error" : `${rawData.length} Loaded`}
            </div>
          </div>

          {/* Error Banner */}
          {dataLoadError && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start justify-between gap-3 text-rose-800">
              <div className="flex items-start gap-3">
                <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <div className="font-semibold text-sm">Failed to Load Report Data</div>
                  <div className="text-xs text-rose-600 mt-1">{dataLoadError}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fetchReportData(type)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg transition-colors shrink-0 flex items-center gap-1.5"
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Report Type (Select First)</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={loading || downloading}
                className="w-full border rounded-lg px-4 py-2.5 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors font-medium text-gray-800"
              >
                <option value="">-- Select Report Type --</option>
                {REPORT_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label} Report
                  </option>
                ))}
              </select>
            </div>

            {showDoctor && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Doctor (Optional)</label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  disabled={loading || downloading}
                  className="w-full border rounded-lg px-4 py-2.5 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                >
                  <option value="">-- All Doctors --</option>
                  {shownDoctors.map((d) => (
                    <option key={d.id || d._id} value={d.id || d._id}>
                      {d.doctor_name || d.name || `Doctor #${d.id || d._id}`}
                    </option>
                  ))}
                </select>

                {doctors.length > shownDoctors.length && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => setDoctorLimit((p) => Math.min((doctors || []).length, p + 10))}
                      className="hp-action-btn hp-action-neutral hp-glow-btn px-3 py-1.5 inline-flex items-center gap-1.5 text-xs"
                    >
                      <Plus size={16} className="shrink-0" />
                      Load More Doctors ({shownDoctors.length}/{doctors.length})
                    </button>
                  </div>
                )}

                <div className="mt-1 text-xs text-gray-500">
                  {doctors.length} doctors available
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center justify-between">
                <span>From Date</span>
                {fromDate && (
                  <span className="text-xs text-indigo-600 font-normal">Active</span>
                )}
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setIsAllData(false);
                  setFromDate(e.target.value);
                }}
                disabled={loading || downloading || !type}
                className="w-full border rounded-lg px-4 py-2 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center justify-between">
                <span>To Date</span>
                {toDate && (
                  <span className="text-xs text-indigo-600 font-normal">Active</span>
                )}
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setIsAllData(false);
                  setToDate(e.target.value);
                }}
                disabled={loading || downloading || !type}
                className="w-full border rounded-lg px-4 py-2 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3 items-center">
            <button
              type="button"
              onClick={todayOnly}
              disabled={loading || downloading || !type}
              className="hp-action-btn hp-action-neutral hp-glow-btn px-4 py-2.5 text-sm inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Calendar size={16} />
              Today's Report Only
            </button>

            <button
              type="button"
              onClick={fetchAllDataHandler}
              disabled={loading || downloading || !type}
              className={`hp-glow-btn px-4 py-2.5 text-sm font-medium rounded-xl transition-all duration-300 inline-flex items-center gap-2 disabled:opacity-50 ${isAllData ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30" : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"}`}
            >
              <Database size={16} />
              Fetch All Data (All Dates)
            </button>

            {(fromDate || toDate || isAllData) && (
              <button
                type="button"
                onClick={clearDates}
                disabled={loading || downloading || !type}
                className="px-3 py-2.5 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <XCircle size={15} />
                Clear Filters
              </button>
            )}

            <button
              type="button"
              onClick={downloadReport}
              disabled={!type || (!isAllData && (!fromDate || !toDate)) || loading || downloading || filtered.length === 0}
              className="hp-glow-btn bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-rose-600 text-white px-6 py-2.5 rounded-xl shadow-[0_12px_32px_rgba(99,102,241,0.35)] hover:shadow-[0_16px_48px_rgba(236,72,153,0.3)] transition-all duration-300 inline-flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <>
                  <Loader2 size={18} className="animate-spin shrink-0" />
                  Generating File...
                </>
              ) : loading ? (
                <>
                  <Loader2 size={18} className="animate-spin shrink-0" />
                  Loading Data...
                </>
              ) : (
                <>
                  <Download size={18} className="shrink-0" />
                  Download Report ({filtered.length})
                </>
              )}
            </button>

            {type && (fromDate && toDate || isAllData) && (
              <button
                type="button"
                onClick={() => fetchReportData(type)}
                disabled={loading || downloading}
                className="px-4 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors inline-flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw size={16} className={loading ? "animate-spin text-indigo-600" : ""} />
                Refresh Data
              </button>
            )}
          </div>

          {/* Initial Prompt state when no report type is selected */}
          {!type ? (
            <div className="mt-6 p-8 text-center bg-slate-50/80 border border-dashed border-slate-200 rounded-2xl">
              <FileSpreadsheet className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
              <div className="text-base font-semibold text-slate-800">Select a Report Type to Begin</div>
              <div className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Select a Report Type (e.g. OPD, IPD, Lab, Bill) and choose Date Range or click "Fetch All Data" to get records from server.
              </div>
            </div>
          ) : !isAllData && (!fromDate || !toDate) ? (
            <div className="mt-6 p-8 text-center bg-amber-50/60 border border-dashed border-amber-200 rounded-2xl">
              <Calendar className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <div className="text-base font-semibold text-amber-900">Select Date Range or Fetch All Data</div>
              <div className="text-xs text-amber-700 max-w-md mx-auto mt-1 mb-4">
                Please select both <strong>From Date</strong> and <strong>To Date</strong> above, or click <strong>"Fetch All Data"</strong> to load all historical records for <strong>{REPORT_TYPES.find(t => t.key === type)?.label}</strong>.
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={todayOnly}
                  className="hp-action-btn hp-action-neutral hp-glow-btn px-4 py-2 text-xs inline-flex items-center gap-2"
                >
                  <Calendar size={14} />
                  Today's Report Only
                </button>
                <button
                  type="button"
                  onClick={fetchAllDataHandler}
                  className="hp-glow-btn bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2 font-medium shadow-sm transition-all"
                >
                  <Database size={14} />
                  Fetch All Data (All Dates)
                </button>
              </div>
            </div>
          ) : (
            /* Response & Status Summary Card */
            <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <div className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Filter size={16} className="text-indigo-600" />
                    {selectedSummary}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Total Records Fetched: <span className="font-semibold text-gray-700">{rawData.length}</span> | Matched Filter: <span className="font-semibold text-indigo-600">{filtered.length}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  {loading ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full">
                      <Loader2 size={14} className="animate-spin" /> Fetching Records...
                    </span>
                  ) : filtered.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-full">
                      <CheckCircle2 size={14} /> Ready for Export ({filtered.length} records)
                    </span>
                  ) : rawData.length === 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full">
                      <AlertTriangle size={14} /> No Records Found
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                      <Filter size={14} /> No Records Match Filters
                    </span>
                  )}
                </div>
              </div>

              {/* Detailed feedback when 0 records match */}
              {filtered.length === 0 && !loading && !dataLoadError && (
                <div className="mt-3 text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                  <span>
                    No <strong>{REPORT_TYPES.find((t) => t.key === type)?.label}</strong> records found {isAllData ? "in system." : `for the date range (${fromDate} to ${toDate}) ${showDoctor && doctorId ? "and doctor filter." : "."}`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}