// src/utils/medicalPrint.js
import { formatDate } from "./dateUtils";
// Design matched 1:1 to the APK-generated PDF (buildMedicalCertificatePdf).
// Plain black text, no teal/color highlights, no "Patient Details" heading,
// NAME/AGE-GENDER stacked, doctor block plain - same as the certificate view page.

const PRINT_STYLES = `
  @page {
    size: A4;
    margin: 0;
  }
  html, body {
    margin: 0;
    padding: 0;
  }
  body {
    font-family: 'Noto Sans', 'Helvetica', 'Arial', sans-serif;
    color: #000;
    background: #fff;
  }
  .page-container {
    /* Matches APK margins exactly: left 2cm, right 1cm, top/bottom 40pt (~1.41cm) */
    padding: 40pt 28.346pt 40pt 56.692pt;
    width: 100%;
    box-sizing: border-box;
  }
  .certificate-card {
    width: 100%;
  }
  .text-right { text-align: right; }
  .text-center { text-align: center; }

  .top-spacer { height: 150pt; }

  .date-row {
    display: flex;
    justify-content: flex-end;
    font-size: 14pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
  }
  .gap-12 { height: 12pt; }

  .title {
    font-size: 24pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
  }
  .gap-20 { height: 20pt; }

  .label {
    font-size: 14pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .value {
    font-size: 13pt;
    font-weight: 400;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .gap-3 { height: 3pt; }
  .gap-10 { height: 10pt; }
  .gap-22 { height: 22pt; }

  .section-heading {
    font-size: 15pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .gap-10b { height: 10pt; }

  .body-text {
    font-size: 13pt;
    font-weight: 400;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .body-bold {
    font-size: 13pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .gap-8 { height: 8pt; }
  .gap-6 { height: 6pt; }
  .gap-45 { height: 45pt; }
  .gap-25 { height: 25pt; }

  .doctor-block {
    display: flex;
    justify-content: flex-end;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .doctor-name {
    font-size: 14pt;
    font-weight: 700;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }
  .doctor-detail {
    font-size: 13pt;
    font-weight: 400;
    line-height: 1.36;
    color: #000;
    margin: 0;
  }

  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
`;

const generatePrintContent = (data) => {
  const ageGender = `${data.age ?? ""}/${data.gender ?? ""}`.trim();
  const note = data.note || "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Medical Certificate – ${data.name || ""}</title>
        <style>${PRINT_STYLES}</style>
      </head>
      <body>
        <div class="page-container">
          <div class="certificate-card">

            <div class="top-spacer"></div>

            <!-- Date Row -->
            <div class="date-row">
              <span>Date: </span>
              <span style="margin-left:4pt;">${formatDate(data.date)}</span>
            </div>

            <div class="gap-12"></div>

            <!-- Title -->
            <div class="text-center title">MEDICAL CERTIFICATE</div>

            <div class="gap-20"></div>

            <!-- Patient Details - stacked, no heading (matches APK) -->
            <div>
              <p class="label">NAME</p>
              <div class="gap-3"></div>
              <p class="value">${data.name || ""}</p>

              <div class="gap-10"></div>

              <p class="label">AGE/GENDER</p>
              <div class="gap-3"></div>
              <p class="value">${ageGender}</p>
            </div>

            <div class="gap-22"></div>

            <p class="section-heading">Medical Details</p>
            <div class="gap-10b"></div>

            <p class="body-text">
              This is to certify that the above-named patient was examined and treated at our hospital.
            </p>
            <div class="gap-8"></div>

            <p class="body-text">
              Based on the medical assessment, the patient is diagnosed with ${data.diagnosis || ""}.
            </p>
            <div class="gap-8"></div>

            <p class="body-text">
              He/She was treated on ${data.treatment_basis || ""} at our hospital from ${formatDate(data.treatment_from)} to ${formatDate(data.treatment_to)}.
            </p>
            <div class="gap-8"></div>

            <p class="body-text">
              The patient has been advised to take medical rest for ${data.rest_for || ""}, from ${formatDate(data.rest_from)} to ${formatDate(data.rest_to)}, for proper recovery.
            </p>
            <div class="gap-8"></div>

            <p class="body-text">
              This certificate is issued at the patient's request for the purpose of submitting to his/her department or employer.
            </p>
            <div class="gap-6"></div>

            <p class="body-bold">Hence certified.</p>

            ${note ? `<div class="gap-8"></div><p class="body-text">${note}</p>` : ""}

            <div class="gap-45"></div>

            <!-- Doctor Signature Block - plain, right aligned, no color/border -->
            <div class="doctor-block">
              <div class="text-right">
                <div class="gap-25"></div>
                <p class="doctor-name">${data.doctor_data?.doctor_name || ""}</p>
                <p class="doctor-detail">${data.doctor_data?.specialization_id?.specialization_name || ""}</p>
                <p class="doctor-detail">${data.doctor_data?.address || ""}</p>
              </div>
            </div>

          </div>
        </div>
      </body>
    </html>
  `;
};

export const handleMedicalPrint = (data) => {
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
