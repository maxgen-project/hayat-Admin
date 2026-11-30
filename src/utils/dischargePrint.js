// src/utils/dischargePrint.js
import { parseDate } from './dateUtils';

const PRINT_STYLES = `
  @page { 
    size: A4; 
    margin: 0; 
  }
    .top-space-div{
    height:70pt;
    }
  html, body { 
    font-family: Arial, Helvetica, sans-serif; 
    font-size: 11pt; 
    color: #000; 
    background: #fff; 
    margin: 0; 
    padding: 0; 
    line-height: 1.4;
    width: 210mm;
    max-width: 210mm;
    box-sizing: border-box;
    word-wrap: break-word;
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .page-container {
    padding: 15mm;
    width: 210mm;
    max-width: 210mm;
    box-sizing: border-box;
    margin: 0 auto;
    word-wrap: break-word;
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .first-page {
    padding-top: 35mm !important;
  }
  .page-break {
    page-break-after: always;
    clear: both;
  }
  
  .main-table {
    width: 100%;
    border-collapse: collapse;
    border: 1px solid #000;
    table-layout: fixed;
  }
  .main-table td,
  .main-table th {
    border: 1px solid #000;
    padding: 12px 14px;
    vertical-align: top;
    font-size: 11pt;
    font-family: Arial, Helvetica, sans-serif;
    line-height: 1.4;
  }
  .no-top-border { border-top: 0 !important; }
  .no-bottom-border { border-bottom: 0 !important; }
  .no-left-border { border-left: 0 !important; }
  .no-right-border { border-right: 0 !important; }
  
  .text-center { text-align: center; }
  .text-bold { font-weight: 700; }
  .text-uppercase { text-transform: uppercase; }
  .font-large { font-size: 13pt; }

  .advice-content,
  .diet-content,
  .note-content,
  .section-content {
    word-wrap: break-word !important;
    overflow-wrap: break-word !important;
    word-break: break-word !important;
    white-space: pre-wrap !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
    display: block;
  }
  
  .label-cell {
    font-weight: 400;
  }
  .value-cell {
    font-weight: 700;
  }
  
  .title-cell {
    text-align: center;
    font-size: 14pt;
    font-weight: 700;
    vertical-align: middle !important;
  }

  .particulars-box {
    border: 1px solid black;
    border-radius: 12px;
    padding: 12px 20px;
    margin-bottom: 25px;
    display: flex;
    justify-content: space-between;
    font-weight: 800;
  }
  
  .section-title {
    font-weight: 800;
    margin-top: 20px;
    margin-bottom: 8px;
    text-transform: uppercase;
  }
    .font-bold{
    font-weight: 700;
    }
  
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .bg-highlight {
    background-color: transparent !important;
  }
`;

const onlyDate = (dateStr) => {
  if (!dateStr) return "N/A";
  const d = parseDate(dateStr);
  if (!d || isNaN(d.getTime())) return String(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const onlyTime = (dateStr) => {
  if (!dateStr) return "N/A";
  const d = parseDate(dateStr);
  if (!d || isNaN(d.getTime())) return "N/A";
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${hh}:${minutes} ${ampm}`;
};

const formatDosage = (dosage) => {
  if (!dosage) return "";
  const parts = dosage.split("-");
  if (parts.length === 3) {
    return `Morning: ${parts[0]} | Afternoon: ${parts[1]} | Evening: ${parts[2]}`;
  }
  return dosage;
};

const formatSingleNextVisit = (str, dischargeDateStr) => {
  if (!str) return '';
  let cleanStr = str.trim();
  let prefix = '';
  if (cleanStr.includes('|')) {
    const parts = cleanStr.split('|');
    prefix = parts[0].trim();
    cleanStr = parts[1].trim();
  }
  const nvDate = parseDate(cleanStr);
  if (!nvDate || isNaN(nvDate.getTime())) return str;
  
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = daysOfWeek[nvDate.getDay()];
  const formattedDate = `${String(nvDate.getDate()).padStart(2, '0')}/${String(nvDate.getMonth() + 1).padStart(2, '0')}/${nvDate.getFullYear()}, ${dayName}`;
  
  const baseDate = dischargeDateStr ? (parseDate(dischargeDateStr) || new Date()) : new Date();
  baseDate.setHours(0, 0, 0, 0);
  const targetDate = new Date(nvDate);
  targetDate.setHours(0, 0, 0, 0);
  
  const diffTime = targetDate.getTime() - baseDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  
  let result = formattedDate;
  if (diffDays > 0) {
    result = `${formattedDate} (After ${diffDays} Days)`;
  } else if (diffDays === 0) {
    result = `${formattedDate} (Today)`;
  }
  return prefix ? `${prefix} - ${result}` : result;
};

const formatNextVisit = (nextVisitStr, dischargeDateStr) => {
  if (!nextVisitStr) return null;
  const lines = String(nextVisitStr).split('\n').filter(Boolean);
  if (lines.length === 0) return null;
  return lines.map(line => formatSingleNextVisit(line, dischargeDateStr)).join(', ');
};

const generatePrintContent = (d) => {
  const diagnosisStr = (d.diagnosis || []).map(x => x.diagnosis_name || x.name).join(", ").toUpperCase();
  const clinicalNotesStr = (d.clinical_notes || []).map(x => x.opinion_name || x.name).join(", ").toUpperCase();
  const treatmentGivenStr = [
    ...new Set(
      (d.treatment_chart || [])
        .map(t => (typeof t.medicine_data === 'object' ? t.medicine_data?.medicine_name : null) || t.medicine_name || (typeof t.medicine_data === 'string' ? t.medicine_data : ''))
        .filter(Boolean)
        .map(m => String(m).trim().toUpperCase())
    )
  ].filter(Boolean).join(", ");
  
  const conditionStr = d.discharge_condition 
    ? Object.entries(d.discharge_condition)
        .filter(([k, v]) => k !== "date_time" && v)
        .map(([k, v]) => `${k.toUpperCase()} ${v.toUpperCase()}`)
        .join(" ")
    : "N/A";

  const getOpinionItemName = (item) => {
    if (!item) return "";
    if (typeof item === "string") return item;
    return (
      item.opinion_details_data?.opinion_name ||
      item.opinion_details_data?.name ||
      item.opinion_name ||
      item.name ||
      (typeof item.opinion_details_data === "string" ? item.opinion_details_data : "")
    );
  };

  const rawAdviced = Array.isArray(d.adviced) && d.adviced.length > 0
    ? d.adviced
    : (Array.isArray(d.advice) && d.advice.length > 0
        ? d.advice
        : (d.adviced ? [d.adviced] : (d.advice ? [d.advice] : [])));

  const advicedStr = rawAdviced
    .map(getOpinionItemName)
    .filter(Boolean)
    .map(s => String(s).toUpperCase())
    .join(", ");

  const rawNotes = Array.isArray(d.Note) && d.Note.length > 0
    ? d.Note
    : (Array.isArray(d.note) && d.note.length > 0
        ? d.note
        : (Array.isArray(d.notes) && d.notes.length > 0
            ? d.notes
            : (d.Note ? [d.Note] : (d.note ? [d.note] : []))));

  const noteStr = rawNotes
    .map(getOpinionItemName)
    .filter(Boolean)
    .map(s => String(s).toUpperCase())
    .join(", ");

  const dietRaw = Array.isArray(d.diet) && d.diet.length > 0
    ? d.diet.map(x => x.name || x.diet_name || x)
    : (d.dd_note ? String(d.dd_note).split(/[\n,]+/).map(s => s.trim()).filter(Boolean) : []);
  const dietStr = [...new Set(dietRaw)].map(s => String(s).toUpperCase()).join(", ");
  
  const pickDischargeDate = (...candidates) => {
    const list = candidates.filter(Boolean);
    const withTime = list.find(c => {
      const s = String(c).trim();
      return s.includes(':') || /am|pm/i.test(s);
    });
    return withTime || list[0] || null;
  };
  const dischargeDateTime = pickDischargeDate(d.date, d.datetime_discharge, d.discharge_date);
  const nextVisitFormatted = formatNextVisit(d.next_visit, dischargeDateTime);

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Discharge Certificate – ${d.patient_name}</title>
        <style>${PRINT_STYLES}</style>
      </head>
      <body>
        <div class="page-container page-break first-page">
        <div class='top-space-div'></div>
          <table class="main-table">
            <colgroup>
              <col style="width: 32%;" />
              <col style="width: 34%;" />
              <col style="width: 34%;" />
            </colgroup>
            <tbody>
                <!-- Title Row (GRAY) -->
                <tr class="bg-highlight">
                    <td colspan="3" class="title-cell">DISCHARGE  CERTIFICATE</td>
                </tr>
                <!-- Patient Name (WHITE) -->
                <tr>
                    <td class="font-bold label-cell no-right-border font-bold">PATIENT'S NAME:</td>
                    <td colspan="2" class="font-bold value-cell no-left-border">${d.patient_name?.toUpperCase() || "N/A"}</td>
                </tr>
                <!-- Age/Sex + Address (GRAY) -->
                <tr class="font-bold bg-highlight">
                    <td class="font-bold label-cell no-right-border">AGE/SEX: <span class="text-bold">${d.age || "N/A"} / ${d.gender || "N/A"}</span></td>
                    <td colspan="2" class="font-bold label-cell no-left-border">ADDRESS: <span class="text-bold">${d.address?.toUpperCase() || "N/A"}</span></td>
                </tr>
                <!-- DOA/DOD/Bed (WHITE) -->
                <tr class="font-bold">
                    <td class="font-bold label-cell">DOA: <span class="text-bold">${onlyDate(d.datetime_admission)}</span><br/>TOA: <span class="text-bold">${onlyTime(d.datetime_admission)}</span></td>
                    <td class="font-bold label-cell">DOD: <span class="text-bold">${onlyDate(dischargeDateTime)}</span><br/>TOD: <span class="text-bold">${onlyTime(dischargeDateTime)}</span></td>
                    <td class="font-bold label-cell">BED NO: <span class="text-bold">${d.bed_data?.name?.toUpperCase() || ""} ${d.bed_data?.bed_number || ""}</span></td>
                </tr>
                <!-- Type of Discharge (GRAY) -->
                <tr class="font-bold bg-highlight">
                    <td class="font-bold label-cell">TYPE OF DISCHARGE:</td>
                    <td colspan="2" class="font-bold value-cell">${d.type_of_discharge?.toUpperCase() || "N/A"}</td>
                </tr>
                <!-- Diagnosis (WHITE) -->
                <tr>
                    <td class="font-bold label-cell">DIAGNOSIS:</td>
                    <td colspan="2" class="font-bold value-cell">${diagnosisStr || "N/A"}</td>
                </tr>
                <!-- Clinical Notes (GRAY) -->
                <tr class="bg-highlight">
                    <td class="font-bold label-cell">CLINICAL NOTES:</td>
                    <td colspan="2" class="font-bold value-cell">${clinicalNotesStr || "N/A"}</td>
                </tr>
                <!-- Investigation (WHITE) -->
                <tr>
                    <td class="font-bold label-cell">INVESTIGATION:</td>
                    <td colspan="2" class="font-bold value-cell">${d.investigation?.toUpperCase().replace(/\\n/g, '<br/>') || "N/A"}</td>
                </tr>
                <!-- Treatment Given (GRAY) -->
                <tr class="bg-highlight">
                    <td class="font-bold label-cell">TREATMENT GIVEN:</td>
                    <td colspan="2" class="font-bold value-cell">${treatmentGivenStr || "N/A"}</td>
                </tr>
                <!-- Condition on Discharge (WHITE) -->
                <tr>
                    <td class="font-bold label-cell">CONDITION ON DISCHARGE:</td>
                    <td colspan="2" class="font-bold  value-cell">${conditionStr}</td>
                </tr>
            </tbody>
          </table>
        </div>

        <div class="page-container">
          <div class="particulars-box">
            <div>
              ${d.sr_no || ""} : ${d.patient_name?.toUpperCase()} (${d.age} / ${d.gender})<br/>
              ${d.address?.toUpperCase()} / ${d.mobile}
            </div>
            <div style="text-align: right">
              ${onlyDate(dischargeDateTime)} ${onlyTime(dischargeDateTime)}<br/>
              UHID : ${d.uhid?.toUpperCase() || "P" + (d.id || "")}
            </div>
          </div>

          ${(d.Rx && d.Rx.length > 0) ? `
          <div class="text-bold text-uppercase" style="margin-bottom: 10px">RX ON DISCHARGE</div>
          <table class="main-table">
            <thead>
              <tr>
                <th style="border: 1px solid black; padding: 6px; width: 50px">SR</th>
                <th style="border: 1px solid black; padding: 6px; width:50% !important;">MEDICINE</th>
                <th style="border: 1px solid black; padding: 6px">MEAL TIME</th>
                <th style="border: 1px solid black; padding: 6px">DOSAGE</th>
                <th style="border: 1px solid black; padding: 6px; width: 60px">QTY</th>
              </tr>
            </thead>
            <tbody>
              ${(d.Rx || []).map((r, i) => `
                <tr>
                  <td class="text-center">${i + 1}</td>
                  <td class="text-bold">${(r.medicine_data?.medicine_name || r.medicine_name || "").toUpperCase()}<br/><small style="font-weight: 400">${formatDosage(r.doses || r.dosage)}</small></td>
                  <td>${(r.medicine_data?.meal_time || r.meal_time || "AFTER MEAL").toUpperCase()}</td>
                  <td>${(r.doses || r.dosage || "STAT").toUpperCase()}</td>
                  <td class="text-center">${r.quantity || "1"}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          ` : ""}

          ${advicedStr ? `
          <div class="section-title">ADVICE:</div>
          <div class="text-uppercase advice-content" style="padding-left: 5px; word-wrap: break-word; overflow-wrap: break-word; word-break: break-word; white-space: pre-wrap; max-width: 100%; box-sizing: border-box;">${advicedStr}</div>
          ` : ""}

          ${dietStr ? `
          <div class="section-title">SUGGESTED DIET:</div>
          <div class="text-uppercase diet-content" style="padding-left: 5px; word-wrap: break-word; overflow-wrap: break-word; word-break: break-word; white-space: pre-wrap; max-width: 100%; box-sizing: border-box;">${dietStr}</div>
          ` : ""}
          
          ${nextVisitFormatted ? `
          <div class="section-title">NEXT VISIT: <span style="font-weight: 500">${nextVisitFormatted.toUpperCase()}</span></div>
          ` : ""}
          
          ${noteStr ? `
          <div class="section-title">NOTE:</div>
          <div class="text-uppercase note-content" style="padding-left: 5px; word-wrap: break-word; overflow-wrap: break-word; word-break: break-word; white-space: pre-wrap; max-width: 100%; box-sizing: border-box;">${noteStr}</div>
          ` : ""}
        </div>
      </body>
    </html>
  `;
};

export const handleDischargePrint = (data, setIsPrinting) => {
  if (!data) return;
  if (setIsPrinting) setIsPrinting(true);
  
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
  iframe.style.border = 'none';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.zIndex = '-9999';
  document.body.appendChild(iframe);
  
  const iframeDoc = iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(generatePrintContent(data));
  iframeDoc.close();
  
  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      
      const printHandler = () => {
        document.body.removeChild(iframe);
        if (setIsPrinting) setIsPrinting(false);
        window.removeEventListener('focus', printHandler);
      };
      
      iframe.contentWindow.onafterprint = printHandler;
      window.addEventListener('focus', printHandler);
    }, 250);
  };
};
