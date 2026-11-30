// src/utils/fitnessPrint.js
import { formatDate } from "./dateUtils";

export const PRINT_STYLES = `
  @page { 
    size: A4 portrait; 
    margin: 0; 
  }
  html, body { 
    height: 100%;
    margin: 0; 
    padding: 0; 
  }
  body { 
    font-family: Arial, Helvetica, sans-serif; 
    font-size: 10.5pt; 
    color: #000; 
    background: #fff; 
    line-height: 1.3;
  }
  .no-right-border { border-right: 0 !important; }
  .no-left-border { border-left: 0 !important; }

  .page-container {
    width: 150mm;
    margin-top: 0;
    margin-bottom: 0;
    margin-left: calc(30mm + 30px);
    margin-right: auto;
    padding: 0;
    box-sizing: border-box;
  }
  .top-spacer { 
    height: calc(160pt + 30px) !important; 
    min-height: calc(160pt + 30px) !important; 
    display: block !important; 
  }
  .table-certificate { 
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    border: 1px solid #000;
    background: #fff;
  }
  .table-certificate th, .table-certificate td {
    border: 1px solid #000;
    padding: 4px 6px;
    vertical-align: top !important;
    font-size: 10.5pt;
    font-family: Arial, Helvetica, sans-serif;
    color: #000;
    box-sizing: border-box;
    line-height: 1.3;
    word-break: break-word;
    overflow-wrap: break-word;
  }
  .bg-highlight {
    background-color: #cccccc !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .font-bold {
    font-weight: 700;
  }
  .font-normal {
    font-weight: 400;
  }
  .text-header {
    text-align: center;
    font-size: 11pt;
    font-weight: 700;
    letter-spacing: 0.5px;
    padding: 6px !important;
    vertical-align: middle !important;
  }
  .signature-box {
    margin-top: 15px;
    height: 75px;
    border: 1px solid #000;
    position: relative;
    background: #fff;
    -webkit-print-color-adjust: exact; 
    print-color-adjust: exact;
  }
  .signature-box span {
    position: absolute;
    top: 8px;
    right: 15px;
    font-size: 10.5pt;
    font-weight: 700;
    font-family: Arial, Helvetica, sans-serif;
  }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
`;

const checkStatus = (list, label) => {
  if (!list || !Array.isArray(list)) return 'NO';
  const found = list.some(item => {
    const itemName = typeof item === 'string' ? item : item.name;
    return itemName?.toLowerCase().includes(label.toLowerCase());
  });
  return found ? 'YES' : 'NO';
};

const formatBool = (val) => {
  if (val === true || val === 'true' || val === 1) return 'YES';
  if (val === false || val === 'false' || val === 0) return 'NO';
  return val ? val : 'NO';
};

export const generatePrintContent = (rawData) => {
  const data = rawData || {};
  const ageSex = [data.age, data.gender].filter(Boolean).join('/');
  const condition = (typeof data.patient_condition === 'string'
    ? (() => { try { return JSON.parse(data.patient_condition); } catch { return {}; } })()
    : data.patient_condition) || {};
  const patientCondition = condition;
  const referrer = data.referrer || data.referred_by || "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Fitness Certificate – ${data.patient_name || ""}</title>
        <style>${PRINT_STYLES}</style>
      </head>
      <body>
        <div class="page-container">
          <div class="top-spacer"></div>
          <table class="table-certificate">
            <colgroup>
              <col style="width: 25%;" />
              <col style="width: 25%;" />
              <col style="width: 25%;" />
              <col style="width: 25%;" />
            </colgroup>
            <tbody>
              <tr class="bg-highlight">
                <td colspan="4" class="text-header">FITNESS CERTIFICATE</td>
              </tr>
              <tr>
                <td colspan="3" class="font-bold uppercase">REFERRING DOCTOR/HOSPITAL: ${(referrer || "")}</td>
                <td class="font-bold">Date: ${formatDate(data.date) || data.date || ""}</td>
              </tr>
              <tr>
                <td colspan="3" class="uppercase font-bold">PATIENT'S NAME: ${(data.patient_name || data.name || "")}</td>
                <td class="font-bold">Age/ Sex: ${ageSex}</td>
              </tr>
              <tr>
                <td colspan="3" class="font-bold uppercase">Address: ${(data.address || "")}</td>
                <td class="font-bold uppercase">Mobile:<br />${data.mobile_no || data.mobile || ""}</td>
              </tr>
              <tr class="bg-highlight">
                <td colspan="4" class="font-bold uppercase" style="vertical-align: middle !important;">POSTED FOR: ${data.posted_for || ""}</td>
              </tr>
              
              <tr>
                <td rowspan="3" class="font-bold">COMPLAINTS:</td>
                <td class="font-normal">Chest Pain = ${checkStatus(patientCondition?.complaints, "Chest Pain")}</td>
                <td class="font-normal">Palpitation = ${checkStatus(patientCondition?.complaints, "Palpitation")}</td>
                <td class="font-normal">Breathlessness = ${checkStatus(patientCondition?.complaints, "Breathlessness")}</td>
              </tr>
              <tr>
                <td class="font-normal">Cough = ${checkStatus(patientCondition?.complaints, "Cough")}</td>
                <td class="font-normal">Dyspnea on Exertion = ${checkStatus(patientCondition?.complaints, "Exertion")}</td>
                <td class="font-normal">Angina on Exertion = ${checkStatus(patientCondition?.complaints, "Angina")}</td>
              </tr>
              <tr>
                <td class="font-normal">Prolonged Fever = ${checkStatus(patientCondition?.complaints, "Fever")}</td>
                <td class="font-normal">&nbsp;</td>
                <td class="font-normal">&nbsp;</td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">PAST HISTORY OF<br />:</td>
                <td class="font-normal">HTN = ${checkStatus(patientCondition?.past_history, "HTN")}</td>
                <td class="font-normal">DM = ${checkStatus(patientCondition?.past_history, "DM")}</td>
                <td class="font-normal">CAD/CVA = ${checkStatus(patientCondition?.past_history, "CAD")}</td>
              </tr>
              <tr>
                <td class="font-normal">KOCH = ${checkStatus(patientCondition?.past_history, "KOCH")}</td>
                <td class="font-normal">CKD = ${checkStatus(patientCondition?.past_history, "CKD")}</td>
                <td class="font-normal">Asthma/COPD = ${checkStatus(patientCondition?.past_history, "Asthma")}</td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">PERSONAL H/O:</td>
                <td class="font-normal">Tobacco = ${checkStatus(patientCondition?.personal_H_O, "Tobacco")}</td>
                <td class="font-normal">Bidi/Cigarette = ${checkStatus(patientCondition?.personal_H_O, "Bidi")}</td>
                <td class="font-normal">Alcohol = ${checkStatus(patientCondition?.personal_H_O, "Alcohol")}</td>
              </tr>
              <tr>
                <td class="font-normal">H/O Hospitalization = ${checkStatus(patientCondition?.personal_H_O, "Hospitalization")}</td>
                <td class="font-normal">Any Drug Reaction = ${checkStatus(patientCondition?.personal_H_O, "Reaction")}</td>
                <td class="font-normal">&nbsp;</td>
              </tr>
              
              <tr>
                <td rowspan="5" class="font-bold">GENERAL<br />EXAMINATION:</td>
                <td class="font-normal">BP = ${patientCondition?.blood_pressure || "---/---"}</td>
                <td class="font-normal">Blood Sugar = ${patientCondition?.blood_sugar || "--"}</td>
                <td class="font-normal">Pulse = ${patientCondition?.pulse || "--"}</td>
              </tr>
              <tr>
                <td class="font-normal">ECG = ${patientCondition?.ECG ? String(patientCondition.ECG).toUpperCase() : "---"}</td>
                <td class="font-normal">&nbsp;</td>
                <td class="font-normal">&nbsp;</td>
              </tr>
              <tr>
                <td class="font-normal">Temp = ${patientCondition?.temperature ? (parseFloat(patientCondition.temperature) <= 99 ? 'AFEBRILE' : patientCondition.temperature + ' F') : "---"}</td>
                <td class="font-normal">Pallor = ${formatBool(patientCondition?.poller)}</td>
                <td class="font-normal">Icterus = ${formatBool(patientCondition?.icterus)}</td>
              </tr>
              <tr>
                <td class="font-normal">EdemaFeet = ${formatBool(patientCondition?.edema_feet)}</td>
                <td class="font-normal">LAP = ${formatBool(patientCondition?.LAP)}</td>
                <td class="font-normal">Clubbing = ${formatBool(patientCondition?.clubbing)}</td>
              </tr>
              <tr>
                <td class="font-normal">Cyanosis = ${formatBool(patientCondition?.cyanosis)}</td>
                <td class="font-normal">&nbsp;</td>
                <td class="font-normal">&nbsp;</td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">SYSTEMIC<br />EXAMINATION:</td>
                <td class="font-normal">RS = ${patientCondition?.RS ? String(patientCondition.RS).toUpperCase() : "---"}</td>
                <td class="font-normal">CVS = ${patientCondition?.CVS ? String(patientCondition.CVS).toUpperCase() : "---"}</td>
                <td class="font-normal">P/A = ${patientCondition?.PA ? String(patientCondition.PA).toUpperCase() : "---"}</td>
              </tr>
              <tr>
                <td class="font-normal">CNS = ${patientCondition?.CNS ? String(patientCondition.CNS).toUpperCase() : "---"}</td>
                <td class="font-normal">&nbsp;</td>
                <td class="font-normal">&nbsp;</td>
              </tr>
              
              <tr>
                <td colspan="4" class="font-bold uppercase">OPINION : ${data.Opinion || data.opinion || "CARDIO RESPIRATORY STATUS OF THE PATIENT IS STABLE AND PATIENT IS FIT FOR ALCOHOL ANTABUSE TREATMENT."}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="signature-box">
            <span>DOCTOR'S SIGNATURE</span>
          </div>
        </div>
      </body>
    </html>
  `;
};

export const handleFitnessPrint = (data) => {
  if (!data) return;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'absolute';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  iframe.style.top = '-9999px';
  iframe.style.left = '-9999px';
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
        window.removeEventListener('focus', printHandler);
      };

      iframe.contentWindow.onafterprint = printHandler;
      window.addEventListener('focus', printHandler);
    }, 250);
  };
};
