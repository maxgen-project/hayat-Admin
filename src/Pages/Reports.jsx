import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { FileText, Download, Plus } from "lucide-react";
import { handleFitnessPrint } from "../utils/fitnessPrint";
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
import { getDischarge } from  "../services/certificates.services";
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
let fitnessPDFHtml = (data)=>{
  return (
      <div className="min-h-screen bg-gray-100 p-4 md:p-8 flex flex-col items-center font-sans text-black">
        <style dangerouslySetInnerHTML={{ __html: `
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
              size: A4;
            }
            
            body, html, main, #root { 
              background: white !important; 
              margin: 0 !important; 
              padding: 0 !important;
              color: black !important;
              overflow: visible !important; /* Prevents scrollbars in print */
              height: auto !important;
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
              width: 210mm !important;
              min-height: 297mm !important;
              margin: 0 auto !important;
              padding-top: 0 !important;
              padding-left: 2.5cm !important;
              padding-right: 1.5cm !important;
              padding-bottom: 1.5cm !important;
              box-shadow: none !important;
              border: none !important;
              box-sizing: border-box !important;
              display: block !important;
              overflow: visible !important;
            }
  
            .table-certificate th, .table-certificate td {
              padding: 5px 10px !important;
              font-size: 13px !important;
            }
            .text-header {
              font-size: 18px !important;
            }
            .signature-cell {
              height: 100px !important;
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
                <td colSpan="3" className="font-bold uppercase">Referring Doctor/Hospital: {data.referrer?.toLowerCase() || "N/A"}</td>
                <td className="font-bold">Date: {data.date || "N/A"}</td>
              </tr>
  
              {/* Patient Name & Age/Sex */}
              <tr>
                <td colSpan="3" className="font-bold">Patient's Name: {data.patient_name?.toLowerCase() || "N/A"}</td>
                <td className="font-bold">Age/ Sex: {data.age || "N/A"} / {data.gender || "N/A"}</td>
              </tr>
  
              {/* Address & Mobile */}
              <tr>
                <td colSpan="3" className="font-bold">Address: {data.address?.toLowerCase() || "N/A"}</td>
                <td className="font-bold uppercase">Mobile: {data.mobile_no || "N/A"}</td>
              </tr>
  
              {/* Posted For */}
              <tr className="bg-highlight">
                <td colSpan="4" className="font-bold uppercase">Posted For: {data.posted_for?.toUpperCase() || "N/A"}</td>
              </tr>
  
              {/* Complaints Section */}
              <tr>
                <td rowSpan="3" className="section-header font-bold">COMPLAINTS:</td>
                <td>Chest Pain = {checkStatus(data.patient_condition?.complaints, "Chest Pain")}</td>
                <td>Palpitation = {checkStatus(data.patient_condition?.complaints, "Palpitation")}</td>
                <td>Breathlessness = {checkStatus(data.patient_condition?.complaints, "Breathlessness")}</td>
              </tr>
              <tr>
                <td>Cough = {checkStatus(data.patient_condition?.complaints, "Cough")}</td>
                <td>Dyspnea on Exertion = {checkStatus(data.patient_condition?.complaints, "Exertion")}</td>
                <td>Angina on Exertion = {checkStatus(data.patient_condition?.complaints, "Angina")}</td>
              </tr>
              <tr>
                <td>Prolonged Fever = {checkStatus(data.patient_condition?.complaints, "Fever")}</td>
                <td></td>
                <td></td>
              </tr>
  
              {/* Past History Section */}
              <tr>
                <td rowSpan="2" className="section-header font-bold">PAST HISTORY OF:</td>
                <td>HTN = {checkStatus(data.patient_condition?.past_history, "HTN")}</td>
                <td>DM = {checkStatus(data.patient_condition?.past_history, "DM")}</td>
                <td>CAD/CVA = {checkStatus(data.patient_condition?.past_history, "CAD")}</td>
              </tr>
              <tr>
                <td>KOCH = {checkStatus(data.patient_condition?.past_history, "KOCH")}</td>
                <td>CKD = {checkStatus(data.patient_condition?.past_history, "CKD")}</td>
                <td>Asthma/COPD = {checkStatus(data.patient_condition?.past_history, "Asthma")}</td>
              </tr>
  
              {/* Personal H/O Section */}
              <tr>
                <td rowSpan="2" className="section-header font-bold uppercase tracking-tight">Personal H/O:</td>
                <td>Tobacco = {checkStatus(data.patient_condition?.personal_H_O, "Tobacco")}</td>
                <td>Bidi/Cigarette = {checkStatus(data.patient_condition?.personal_H_O, "Bidi")}</td>
                <td>Alcohol = {checkStatus(data.patient_condition?.personal_H_O, "Alcohol")}</td>
              </tr>
              <tr>
                <td>H/O Hospitalization = {checkStatus(data.patient_condition?.personal_H_O, "Hospitalization")}</td>
                <td>Any Drug Reaction = {checkStatus(data.patient_condition?.personal_H_O, "Reaction")}</td>
                <td></td>
              </tr>
  
              {/* General Examination Section */}
              <tr>
                <td rowSpan="5" className="section-header font-bold uppercase">General Examination:</td>
                <td>BP = {data.patient_condition?.blood_pressure || "---/---"}</td>
                <td>Blood Sugar = {data.patient_condition?.blood_sugar || "--"}</td>
                <td>Pulse = {data.patient_condition?.pulse || "--"}</td>
              </tr>
              <tr>
                <td>ECG = {data.patient_condition?.ECG?.toUpperCase() || "---"}</td>
                <td></td>
                <td></td>
              </tr>
              <tr>
                <td>Temp = {data.patient_condition?.temperature ? (parseFloat(data.patient_condition.temperature) <= 99 ? 'AFEBRILE' : data.patient_condition.temperature + ' F') : "---"}</td>
                <td>Pallor = {formatBool(data.patient_condition?.poller)}</td>
                <td>Icterus = {formatBool(data.patient_condition?.icterus)}</td>
              </tr>
              <tr>
                <td>EdemaFeet = {formatBool(data.patient_condition?.edema_feet)}</td>
                <td>LAP = {formatBool(data.patient_condition?.LAP)}</td>
                <td>Clubbing = {formatBool(data.patient_condition?.clubbing)}</td>
              </tr>
              <tr>
                <td>Cyanosis = {formatBool(data.patient_condition?.cyanosis)}</td>
                <td></td>
                <td></td>
              </tr>
  
              {/* Systemic Examination Section */}
              <tr>
                <td rowSpan="2" className="section-header font-bold uppercase">Systemic Examination:</td>
                <td>RS = {data.patient_condition?.RS?.toUpperCase() || "---"}</td>
                <td>CVS = {data.patient_condition?.CVS?.toUpperCase() || "---"}</td>
                <td>P/A = {data.patient_condition?.PA?.toUpperCase() || "---"}</td>
              </tr>
              <tr>
                <td>CNS = {data.patient_condition?.CNS?.toUpperCase() || "---"}</td>
                <td></td>
                <td></td>
              </tr>
  
              {/* Opinion Section */}
              
            </tbody>
          </table>
  
          {/* Signature Section - Bottom Right */}
          <div className="mt-6 border-2 border-black" style={{ padding: '15px', minHeight: '120px', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
            <span style={{ fontWeight: 'bold', textTransform: 'uppercase', paddingRight: '20px', paddingBottom: '10px' }}>Doctor's Signature</span>
          </div>
        </div>
      </div>
    );
}

  
const handleFitnessPDFMaker = async (fData) => {
  const zip = new JSZip();

  for (let i = 0; i < fData.length; i++) {
    const item = fData[i];

    // hidden container
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-99999px";
    container.style.top = "0";
    container.style.width = "850px";
    container.style.background = "#fff";
    document.body.appendChild(container);

    const root = createRoot(container);
    root.render(fitnessPDFHtml(item));

    // React render complete hone do
    await new Promise((r) => setTimeout(r, 300));

  const canvas = await html2canvas(container, {
  scale: 2,
  useCORS: true,
  backgroundColor: "#fff",
  onclone: (doc) => {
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

  saveAs(zipBlob, "Fitness_Certificates.zip");

}
// ---- Helper functions (local to this component) ----
const onlyDate = (dateStr) => {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

const onlyTime = (dateStr) => {
  if (!dateStr) return "N/A";
  return new Date(dateStr).toLocaleTimeString("en-IN", {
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
  const nvDate = new Date(nextVisitStr);
  if (isNaN(nvDate.getTime())) return nextVisitStr;

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = daysOfWeek[nvDate.getDay()];
  const formattedDate = `${String(nvDate.getDate()).padStart(2, '0')}-${String(nvDate.getMonth() + 1).padStart(2, '0')}-${nvDate.getFullYear()}, ${dayName}`;

  const baseDate = dischargeDateStr ? new Date(dischargeDateStr) : new Date();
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
      <style dangerouslySetInnerHTML={{ __html: `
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
const handleDischargePDFMaker = async (fData) => {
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
  saveAs(zipBlob, "Discharge_Certificates.zip");
};
const detectDateValue = (row) => {
  const candidates = [
    row?.date,
    row?.date_time,
    row?.datetime,
    row?.created_at,
    row?.created,
    row?.createdAt,
    row?.updated_at,
    row?.visit_date,
    row?.appointment_date,
  ];

  for (const c of candidates) {
    if (!c) continue;
    const s = String(c).trim();
    if (!s) continue;

    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return d;

    // Try "YYYY-MM-DD HH:mm:ss" -> ISO
    if (s.includes(" ") && s.includes(":")) {
      const isoLike = s.replace(" ", "T");
      const d2 = new Date(isoLike);
      if (!Number.isNaN(d2.getTime())) return d2;
    }
  }
  return null;
};
// ---- Bill Excel Maker ----
const handleBillExcelMaker = async (fData) => {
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

    const wb = XLSX.utils.book_new();

    // ---- Sheet 1: Summary ----
    const summaryRows = [
      ["Patient Name", item.patient_name || "N/A"],
      ["SR No", item.sr_no || "N/A"],
      ["Age / Gender", `${item.age || "N/A"} / ${item.gender || "N/A"}`],
      ["Address", item.address || "N/A"],
      ["Mobile", item.mobile || "N/A"],
      ["Bed", `${hsd?.bed_name || item.bed_data?.name || ""} ${item.bed_data?.bed_number || ""}`.trim()],
      [],
      ["Bill Type", hsd.bill_type || "N/A"],
      ["Gross Total", hsd.gross_total ?? 0],
      ["Discount Total", hsd.discount_total ?? 0],
      ["Net Total", hsd.net_total ?? 0],
      ["Advanced Paid", hsd.advanced_paid ?? 0],
      ["Total Paid", hsd.total_paid ?? 0],
      ["Total Due", hsd.total_due ?? 0],
      ["Balance", hsd.balance ?? 0],
      ["Is Settled", hsd.is_settled ? "YES" : "NO"],
      ["Is Received", hsd.is_receive ? "YES" : "NO"],
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
    summarySheet["!cols"] = [{ wch: 22 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");

    // ---- Sheet 2: Services ----
    const servicesHeader = ["Sr", "Service Name", "Fees", "Quantity", "Total"];
    const servicesRows = (hsd.services || []).map((s, idx) => [
      idx + 1,
      s.hospital_service_data?.name || "N/A",
      s.fees ?? 0,
      s.quantity ?? "0",
      s.total ?? 0,
    ]);
    const servicesSheet = XLSX.utils.aoa_to_sheet([servicesHeader, ...servicesRows]);
    servicesSheet["!cols"] = [{ wch: 6 }, { wch: 25 }, { wch: 10 }, { wch: 10 }, { wch: 10 }];
    XLSX.utils.book_append_sheet(wb, servicesSheet, "Services");

    // ---- Sheet 3: Payment History ----
    const paymentHeader = ["Sr", "Type", "Amount", "Payment Mode", "Timestamp"];
    const paymentRows = (hsd.payment_history || []).map((p, idx) => [
      idx + 1,
      p.type || "N/A",
      p.amount ?? 0,
      p.payment_mode || "N/A",
      p.timestamp || "N/A",
    ]);
    const paymentSheet = XLSX.utils.aoa_to_sheet([paymentHeader, ...paymentRows]);
    paymentSheet["!cols"] = [{ wch: 6 }, { wch: 18 }, { wch: 10 }, { wch: 15 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, paymentSheet, "Payment History");

    // ---- Convert workbook to binary and add to zip ----
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });

    zip.file(
      `${(item.patient_name || "bill").replace(/[^\w\s]/gi, "_")}_${item.id}.xlsx`,
      blob
    );
  }

  if (skippedCount > 0) {
    toast.info(`${skippedCount} record(s) skipped — no bill data available`);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, "Bill_Reports.zip");
};
const rowDoctorId = (row, type) => {
  // For OPD records, check all possible doctor field variations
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

  // For other types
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
  // Using DD-MM-YYYY and prefixing with tab to force Excel to treat as text, preventing #### issue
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

const getColumnsForType = (type) => {
  const doctorName = (r) => {
    // Try multiple possible paths for doctor name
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
    { header: "Time", get: (r) => {
      const d = detectDateValue(r);
      if (!d) return "";
      const t = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      return `\t${t}`;
    }},
    { header: "Patient Name", get: (r) => r?.patient_name ?? r?.name ?? r?.patient?.name ?? "" },
    { header: "Mobile", get: (r) => {
      const val = r?.mobile_no ?? r?.mobile ?? r?.phone ?? "";
      return val ? `\t${val}` : ""; // Prefix with tab to force Excel to treat as text
    }},
    { header: "Age", get: (r) => r?.age ?? "" },
    { header: "Gender", get: (r) => r?.gender ?? "" },
    { header: "Doctor", get: doctorName },
    { header: "Total Amount", get: (r) => r?.total_amount ?? r?.amount ?? r?.fees ?? "" },
    { header: "Payment Mode", get: (r) => r?.payment_mode ?? r?.payment_method ?? "" },
    { header: "Status", get: (r) => r?.status ?? r?.visit_status ?? "" },
  ];
}

      


 if (type === "ipd") {
    const billServicesText = (r) => {
      const services = r?.hospital_service_data?.services;
      if (!Array.isArray(services) || services.length === 0) return "";
      return services
        .map((s) => {
          const name = s?.hospital_service_data?.name || "";
          const fees = s?.fees ?? "";
          const qty = s?.quantity ?? "";
          const total = s?.total ?? "";
          return `${name} (Fees:${fees} x Qty:${qty} = ${total})`;
        })
        .join(" | ");
    };

    const paymentHistoryText = (r) => {
      const history = r?.hospital_service_data?.payment_history;
      if (!Array.isArray(history) || history.length === 0) return "";
      return history
        .map((p) => {
          const type = p?.type || "";
          const amount = p?.amount ?? "";
          const mode = p?.payment_mode || "";
          const time = p?.timestamp || "";
          return `${type}: ${amount}${mode ? ` (${mode})` : ""}${time ? ` @${time}` : ""}`;
        })
        .join(" | ");
    };

    return [
      { header: "IPD ID", get: (r) => r?.id ?? r?.ipd_id ?? r?.ipd_number ?? "" },
      { header: "SR No", get: (r) => r?.sr_no ?? "" },
      { header: "Date", get: date },
      { header: "Admission Date & Time", get: (r) => {
        if (!r?.datetime_admission) return "";
        const d = new Date(r.datetime_admission);
        return Number.isNaN(d.getTime()) ? r.datetime_admission : `${d.toLocaleDateString("en-IN")} ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
      }},
      { header: "Patient Name", get: (r) => r?.patient_name ?? r?.name ?? r?.patient?.name ?? "" },
      { header: "Mobile", get: (r) => {
        const val = r?.mobile_no ?? r?.mobile ?? "";
        return val ? `\t${val}` : "";
      }},
      { header: "Age", get: (r) => r?.age ?? "" },
      { header: "Gender", get: (r) => r?.gender ?? "" },
      { header: "Address", get: (r) => r?.address ?? "" },
      { header: "Doctor", get: doctorName },
      { header: "Referred By", get: (r) => r?.referred_by ?? r?.admitted_by ?? "" },
      { header: "Bed", get: (r) => r?.bed_data?.bed_number ?? r?.bed_data?.bed_no ?? r?.bed_no ?? r?.bed?.bed_no ?? "" },

      // ---- hospital_service_data (bill) fields ----
      { header: "Bill Type", get: (r) => r?.hospital_service_data?.bill_type ?? "" },
      { header: "Services Detail", get: billServicesText },
      { header: "Gross Total", get: (r) => r?.hospital_service_data?.gross_total ?? "" },
      { header: "Discount Total", get: (r) => r?.hospital_service_data?.discount_total ?? "" },
      { header: "Net Total", get: (r) => r?.hospital_service_data?.net_total ?? "" },
      { header: "Advance Paid", get: (r) => r?.hospital_service_data?.advanced_paid ?? "" },
      { header: "Total Paid", get: (r) => r?.hospital_service_data?.total_paid ?? "" },
      { header: "Total Due", get: (r) => r?.hospital_service_data?.total_due ?? "" },
      { header: "Balance", get: (r) => r?.hospital_service_data?.balance ?? "" },
      { header: "Is Settled", get: (r) => {
        const hsd = r?.hospital_service_data;
        if (!hsd || typeof hsd !== "object") return "";
        return hsd.is_settled ? "Yes" : "No";
      }},
      { header: "Is Receive", get: (r) => {
        const hsd = r?.hospital_service_data;
        if (!hsd || typeof hsd !== "object") return "";
        return hsd.is_receive ? "Yes" : "No";
      }},
      { header: "Payment History", get: paymentHistoryText },

      { header: "Discharge Status", get: (r) => r?.is_discharge ? "Discharged" : "Active" },
    ];
  }

  if (type === "lab") {
    return [
      { header: "Lab ID", get: (r) => r?.id ?? r?.lab_id ?? "" },
      { header: "SR No", get: (r) => r?.sr_no ?? r?.serial_no ?? "" },
      { header: "Date", get: date },
      { header: "Patient Name", get: (r) => r?.name ?? r?.patient_name ?? r?.patient?.name ?? "" },
      { header: "Mobile", get: (r) => {
        const val = r?.mobile_no ?? r?.mobile ?? "";
        return val ? `\t${val}` : ""; // Prefix with tab to force Excel to treat as text
      }},
      { header: "Age", get: (r) => r?.age ?? "" },
      { header: "Gender", get: (r) => r?.gender ?? "" },
      { header: "Payment Mode", get: (r) => r?.payment_mode ?? r?.payment_method ?? "" },
      { header: "Total Amount", get: (r) => r?.total_amount ?? r?.lab_investigation_fees ?? r?.amount ?? "" },
    ];
  }

  // scalp + fallback
  return [
    { header: "ID", get: (r) => r?.id ?? "" },
    { header: "Date", get: date },
    { header: "Patient Name", get: (r) => r?.patient_name ?? r?.name ?? r?.patient?.name ?? "" },
    { header: "Mobile", get: (r) => {
      const val = r?.mobile_no ?? r?.mobile ?? "";
      return val ? `\t${val}` : ""; // Prefix with tab to force Excel to treat as text
    }},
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
  const [type, setType] = useState("opd");
  const [doctorId, setDoctorId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [doctorLimit, setDoctorLimit] = useState(10);

  const [rawData, setRawData] = useState([]);
  const [dataLoadError, setDataLoadError] = useState(null);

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
    // reset doctor when switching type
    setDoctorId("");
  }, [type]);

  const shownDoctors = useMemo(() => {
    if (!Array.isArray(doctors)) return [];
    return doctors.slice(0, doctorLimit);
  }, [doctors, doctorLimit]);

  const fetchReportData = async () => {
    setLoading(true);
    setDataLoadError(null);
    try {
      let res;
      console.log(`Fetching ${type} data...`);

      if (type === "opd") {
        res = await getOpds();
        console.log("OPD Response:", res);
      } else if (type === "ipd") {
        res = await getIpds();
        console.log("IPD Response:", res);
      } else if (type === "lab") {
        res = await getLabForms();
        console.log("Lab Response:", res);
      } else if (type === "scalp") {
        res = await getScalps();
        console.log("Scalp Response:", res);
      }else if (type === "fitnessCertificate") {
    res = await getAllFC();
    console.log("Fitness Certificate Response:", res);
}
 else if (type === "dischargeCertificate") {
    res = await getAllDischarge();
    console.log("Discharge Certificate Response:", res);
}
 else if (type === "bill") {
    res = await getIpds();
    console.log("Discharge Certificate Response:", res);
}
 else {
        res = null;
      }

      const list = toList(res);
      const dataArray = Array.isArray(list) ? list : [];
      

      // Log first record structure for debugging
      if (dataArray.length > 0) {
        JSON.stringify(dataArray.find(r => r.payment_details && r.payment_details.length > 0)?.payment_details, null, 2)
        
        console.log(`Sample ${type} record:`, dataArray[0]);
        console.log(`Doctor field in sample:`, dataArray[0].doctor_id, dataArray[0].doctor);
      }

      setRawData(dataArray);

      if (dataArray.length === 0) {
        toast.info(`No ${type.toUpperCase()} records found`);
      } else {
        toast.success(`Loaded ${dataArray.length} ${type.toUpperCase()} records`);
      }
    } catch (e) {
      console.error(`Failed to load ${type} data:`, e);
      setDataLoadError(e.message);
      toast.error(`Failed to load ${type.toUpperCase()} report data: ${e.message || "Unknown error"}`);
      setRawData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const filtered = useMemo(() => {
    const rows = Array.isArray(rawData) ? rawData : [];

    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59`) : null;

    const filteredRows = rows.filter((r) => {
      // Date filtering
      const d = detectDateValue(r);
      if (from && (!d || d < from)) return false;
      if (to && (!d || d > to)) return false;

      // Doctor filtering for OPD
      if (showDoctor && doctorId) {
        const id = rowDoctorId(r, type);
        const doctorIdStr = String(doctorId);
        const rowDoctorIdStr = String(id ?? "");

        // Debug logging for doctor filtering
        if (process.env.NODE_ENV === 'development') {
          console.log(`Comparing doctor: ${rowDoctorIdStr} with filter: ${doctorIdStr}`);
        }

        return rowDoctorIdStr === doctorIdStr;
      }

      return true;
    });

    console.log(`Filtered ${filteredRows.length} records from ${rows.length} total`);
    return filteredRows;
  }, [rawData, fromDate, toDate, doctorId, showDoctor, type]);

  const todayOnly = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const s = `${yyyy}-${mm}-${dd}`;
    setFromDate(s);
    setToDate(s);
    toast.info(`Date range set to today: ${s}`);
  };

  const downloadReport = () => {
    if (!fromDate || !toDate) {
      toast.error("Please select From and To dates");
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

    if(type === "fitnessCertificate") {
      handleFitnessPDFMaker(filtered);
      return;
    }
     if(type === "dischargeCertificate") {
      handleDischargePDFMaker(filtered);
      return;
    } if(type === "bill") {
      handleBillExcelMaker(filtered);
      return;
    }

console.log('filtered data' , filtered, filtered.length)
    const columns = getColumnsForType(type);
    const csv = buildCsvFromColumns(filtered, columns);

    const typeLabel = REPORT_TYPES.find((t) => t.key === type)?.label || type;
    const filename = `report_${typeLabel}_${fromDate}_to_${toDate}.csv`.replaceAll(" ", "_");
    downloadTextFile(csv, filename);
    toast.success(`Report downloaded with ${filtered.length} records`);
  };

  const selectedDoctorName = useMemo(() => {
    if (!doctorId) return "";
    const d = (doctors || []).find((x) => String(x?.id) === String(doctorId));
    return d?.doctor_name || d?.name || "";
  }, [doctorId, doctors]);

  const selectedSummary = useMemo(() => {
    const typeLabel = REPORT_TYPES.find((t) => t.key === type)?.label || "";
    if (!typeLabel) return "";
    const doc = showDoctor && selectedDoctorName ? ` | Doctor: ${selectedDoctorName}` : "";
    const range = fromDate && toDate ? `${fromDate} to ${toDate}` : "All dates";
    const count = ` | Total Records: ${filtered.length}`;

    return `${typeLabel} Report${doc} | Date: ${range}${count}`;
  }, [type, fromDate, toDate, showDoctor, selectedDoctorName, filtered.length]);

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
            <h1 className="text-3xl font-bold text-gray-800">Reports Dashboard</h1>
            <div className="mt-2 text-sm text-gray-600">Generate and download filtered reports</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 sm:p-6 hp-animate-pop">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
              <FileText className="text-indigo-600" size={20} />
            </div>
            <div className="text-xl font-bold text-gray-800">Generate Report</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {REPORT_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label} Report
                  </option>
                ))}
              </select>
            </div>

            {showDoctor && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Doctor (Required)</label>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Select Doctor --</option>
                  {shownDoctors.map((d) => (
                    <option key={d.id || d._id} value={d.id || d._id}>
                      {d.doctor_name || d.name || `Doctor #${d.id || d._id}`}
                    </option>
                  ))}
                </select>

                {doctors.length > shownDoctors.length && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => setDoctorLimit((p) => Math.min((doctors || []).length, p + 10))}
                      className="hp-action-btn hp-action-neutral hp-glow-btn px-4 py-2 inline-flex items-center gap-2 text-sm"
                    >
                      <Plus size={18} className="shrink-0" />
                      Load More Doctors ({shownDoctors.length}/{doctors.length})
                    </button>
                  </div>
                )}

                <div className="mt-2 text-xs text-gray-500">
                  {doctors.length} doctors available
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={todayOnly}
              className="hp-action-btn hp-action-neutral hp-glow-btn px-4 py-3"
            >
              Today's Report Only
            </button>

            <button
              type="button"
              onClick={downloadReport}
              disabled={loading}
              className="hp-glow-btn bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-rose-600 text-white px-5 py-3 rounded-2xl shadow-[0_18px_48px_rgba(99,102,241,0.35)] hover:shadow-[0_22px_70px_rgba(236,72,153,0.28)] transition-all duration-300 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Download size={18} className="shrink-0" />
              {loading ? "Loading Data..." : "Download Report"}
            </button>

            <button
              type="button"
              onClick={fetchReportData}
              disabled={loading}
              className="px-4 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Refresh Data
            </button>
          </div>

          {selectedSummary && (
            <div className="mt-5 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-700 font-medium">{selectedSummary}</div>
              {loading && <div className="text-xs text-gray-500 mt-1">Loading data...</div>}
              {dataLoadError && (
                <div className="text-xs text-red-600 mt-1">Error: {dataLoadError}</div>
              )}
            </div>
          )}

          <div className="mt-2 text-xs text-gray-500">
            {filtered.length} record(s) match the selected criteria
          </div>
        </div>
      </div>
    </div>
  );
}