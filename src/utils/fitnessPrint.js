// src/utils/fitnessPrint.js
import { formatDate } from "./dateUtils";

const PRINT_STYLES = `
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
    margin: 0 auto;
    padding: 0;
    box-sizing: border-box;
  }
  .top-spacer { 
    height: 170pt !important; 
    min-height: 150pt !important; 
    display: block !important; 
  }
  .table-certificate { 
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    border: 1px solid #000;
  }
  .table-certificate th, .table-certificate td {
    border: 1px solid #000;
    padding: 4px 6px;
    vertical-align: top;
    font-size: 10.5pt;
    font-family: Arial, Helvetica, sans-serif;
    color: #000;
  }
  .bg-highlight {
    background-color: #cccccc !important;
  }
  .font-bold {
    font-weight: 700;
  }
  .font-normal {
    font-weight: 400;
  }
  .text-header {
    text-align: center;
    font-size: 14pt;
    font-weight: 700;
    padding: 6px !important;
  }
  .signature-box {
    margin-top: 15px;
    height: 75px;
    border: 1px solid #000;
    position: relative;
    -webkit-print-color-adjust: exact; 
    print-color-adjust: exact;
  }
  .signature-box span {
    position: absolute;
    top: 8px;
    right: 15px;
    font-size: 10.5pt;
    font-weight: 700;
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

const generatePrintContent = (data) => {
  const ageSex = [data.age, data.gender].filter(Boolean).join('/');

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
                <td colspan="3" class="font-bold uppercase no-right-border">REFERRING DOCTOR/HOSPITAL: <span class="font-bold">${(data.referrer || "")}</span></td>
                <td class="uppercase font-bold no-left-border">Date: <span class="font-bold">${formatDate(data.date)}</span></td>
              </tr>
              <tr>
                <td colspan="3" class="uppercase font-bold no-right-border">PATIENT'S NAME: <span class="font-bold">${(data.patient_name || "")}</span></td>
                <td class=" uppercase font-bold no-left-border">Age/ Sex: <span class="font-bold">${ageSex}</span></td>
              </tr>
              <tr>
                <td colspan="3" class="font-bold uppercase no-right-border">Address: <span class="font-bold">${(data.address || "")}</span></td>
                <td class="font-bold uppercase no-left-border">Mobile: <span class="font-bold">${data.mobile_no || ""}</span></td>
              </tr>
              <tr class="bg-highlight">
                <td colspan="4" class="font-bold">POSTED FOR: <span class="font-bold">${data.posted_for || ""}</span></td>
              </tr>
              
              <tr>
                <td rowspan="3" class="font-bold">COMPLAINTS:</td>
                <td class="font-normal">Chest Pain = ${checkStatus(data.patient_condition?.complaints, "Chest Pain")}</td>
                <td class="font-normal">Palpitation = ${checkStatus(data.patient_condition?.complaints, "Palpitation")}</td>
                <td class="font-normal">Breathlessness = ${checkStatus(data.patient_condition?.complaints, "Breathlessness")}</td>
              </tr>
              <tr>
                <td class="font-normal">Cough = ${checkStatus(data.patient_condition?.complaints, "Cough")}</td>
                <td class="font-normal">Dyspnea on Exertion = ${checkStatus(data.patient_condition?.complaints, "Exertion")}</td>
                <td class="font-normal">Angina on Exertion = ${checkStatus(data.patient_condition?.complaints, "Angina")}</td>
              </tr>
              <tr>
                <td class="font-normal">Prolonged Fever = ${checkStatus(data.patient_condition?.complaints, "Fever")}</td>
                <td></td>
                <td></td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">PAST HISTORY OF :</td>
                <td class="font-normal">HTN = ${checkStatus(data.patient_condition?.past_history, "HTN")}</td>
                <td class="font-normal">DM = ${checkStatus(data.patient_condition?.past_history, "DM")}</td>
                <td class="font-normal">CAD/CVA = ${checkStatus(data.patient_condition?.past_history, "CAD")}</td>
              </tr>
              <tr>
                <td class="font-normal">KOCH = ${checkStatus(data.patient_condition?.past_history, "KOCH")}</td>
                <td class="font-normal">CKD = ${checkStatus(data.patient_condition?.past_history, "CKD")}</td>
                <td class="font-normal">Asthma/COPD = ${checkStatus(data.patient_condition?.past_history, "Asthma")}</td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">PERSONAL H/O:</td>
                <td class="font-normal">Tobacco = ${checkStatus(data.patient_condition?.personal_H_O, "Tobacco")}</td>
                <td class="font-normal">Bidi/Cigarette = ${checkStatus(data.patient_condition?.personal_H_O, "Bidi")}</td>
                <td class="font-normal">Alcohol = ${checkStatus(data.patient_condition?.personal_H_O, "Alcohol")}</td>
              </tr>
              <tr>
                <td class="font-normal">H/O Hospitalization = ${checkStatus(data.patient_condition?.personal_H_O, "Hospitalization")}</td>
                <td class="font-normal">Any Drug Reaction = ${checkStatus(data.patient_condition?.personal_H_O, "Reaction")}</td>
                <td></td>
              </tr>
              
              <tr>
                <td rowspan="5" class="font-bold">GENERAL EXAMINATION:</td>
                <td class="font-normal">BP = ${data.patient_condition?.blood_pressure || ""}</td>
                <td class="font-normal">Blood Sugar = ${data.patient_condition?.blood_sugar || ""}</td>
                <td class="font-normal">Pulse = ${data.patient_condition?.pulse || ""}</td>
              </tr>
              <tr>
                <td class="font-normal">ECG = ${data.patient_condition?.ECG || ""}</td>
                <td></td>
                <td></td>
              </tr>
              <tr>
                <td class="font-normal">Temp = ${data.patient_condition?.temperature || ""}</td>
                <td class="font-normal">Pallor = ${formatBool(data.patient_condition?.poller)}</td>
                <td class="font-normal">Icterus = ${formatBool(data.patient_condition?.icterus)}</td>
              </tr>
              <tr>
                <td class="font-normal">EdemaFeet = ${formatBool(data.patient_condition?.edema_feet)}</td>
                <td class="font-normal">LAP = ${formatBool(data.patient_condition?.LAP)}</td>
                <td class="font-normal">Clubbing = ${formatBool(data.patient_condition?.clubbing)}</td>
              </tr>
              <tr>
                <td class="font-normal">Cyanosis = ${formatBool(data.patient_condition?.cyanosis)}</td>
                <td></td>
                <td></td>
              </tr>
              
              <tr>
                <td rowspan="2" class="font-bold">SYSTEMIC EXAMINATION:</td>
                <td class="font-normal">RS = ${data.patient_condition?.RS?.toUpperCase() || ""}</td>
                <td class="font-normal">CVS = ${data.patient_condition?.CVS?.toUpperCase() || ""}</td>
                <td class="font-normal">P/A = ${data.patient_condition?.PA?.toUpperCase() || ""}</td>
              </tr>
              <tr>
                <td class="font-normal">CNS = ${data.patient_condition?.CNS?.toUpperCase() || ""}</td>
                <td></td>
                <td></td>
              </tr>
              
              <tr>
                <td colspan="4" class="font-bold">OPINION : <span class="font-bold">${data.Opinion || data.opinion || ""}</span></td>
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
