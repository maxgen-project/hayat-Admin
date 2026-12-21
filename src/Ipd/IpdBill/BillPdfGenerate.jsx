import React from 'react';

export const printBillDocument = ({
  billingData = {},
  patientInfo = {},
  services = [],
} = {}) => {
  if (!billingData) {
    alert('No billing data available to print');
    return;
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print the bill');
    return;
  }
  printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Hospital Bill - ${patientInfo.patient_name || 'Patient'}</title>
        <style>
          @media print {
            @page { margin: 15mm; size: auto; }
            body { margin: 0; padding: 0; font-family: Arial, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            .print-button { display: none !important; }
          }
          
          @media screen {
            body { padding: 20px; background: #525659; font-family: Arial, sans-serif; }
            .print-content { 
              background: white; 
              padding: 40px; 
              max-width: 800px; 
              margin: 0 auto; 
              box-shadow: 0 0 10px rgba(0,0,0,0.5);
              min-height: 1000px;
              position: relative;
            }
            .print-button { 
              text-align: center; 
              margin: 20px 0;
            }
            button { 
              padding: 10px 20px; 
              background: #2980b9; 
              color: white; 
              border: none; 
              border-radius: 5px; 
              cursor: pointer;
            }
            button:hover { background: #1c6ea4; }
          }

          .text-center { text-align: center; }
          .text-right { text-align: right; }
          .font-bold { font-weight: bold; }
          .title { font-size: 18px; font-weight: bold; text-align: center; margin-bottom: 25px; color: #000; }
          
          .info-table { width: 100%; border-collapse: collapse; margin-bottom: 0px; border: 1.5px solid #000; }
          .info-table th, .info-table td { border: 1.5px solid #000; padding: 10px; font-size: 13px; color: #000; }
          .info-table th { background-color: #d1d5db !important; font-weight: bold; width: 15%; text-align: left; }
          .info-table td { width: 35%; font-weight: bold; text-transform: uppercase; }

          .services-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; }
          .services-table th, .services-table td { border: 1.5px solid #000; padding: 10px; font-size: 13px; color: #000; }
          .services-table thead th { background-color: #9ca3af !important; font-weight: bold; text-align: center; }
          
          .bg-light-gray { background-color: #d1d5db !important; }
          .bg-red { background-color: #fca5a5 !important; color: #b91c1c !important; }

          .signatures { 
            display: flex; 
            justify-content: space-between; 
            margin-top: 150px; 
            padding: 0 10px;
          }
          .signature-box { text-align: center; font-size: 13px; color: #000; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="print-content">
          <div class="title">${billingData.bill_type || 'Provisional Bill'}</div>
          
          <table class="info-table">
            <tr>
              <th>Patient Name</th>
              <td>${patientInfo.patient_name || 'Not Available'}${patientInfo.age ? ' (' + patientInfo.age + '/' + (patientInfo.gender || '') + ')' : ''}</td>
              <th>Date</th>
              <td>${new Date().toISOString().split('T')[0]}</td>
            </tr>
            <tr>
              <th>Mobile</th>
              <td>${patientInfo.mobile || 'Not Available'}</td>
              <th>Bill No</th>
              <td>${patientInfo.sr_no || ''}</td>
            </tr>
            <tr>
              <th>Address</th>
              <td>${patientInfo.address || 'Not Available'}</td>
              <th>Bed No</th>
              <td>${patientInfo.bed_number || 'Not Available'}</td>
            </tr>
            <tr>
              <th>DOA</th>
              <td>${patientInfo.admission_date || 'Not Available'}</td>
              <th>DOD</th>
              <td>${patientInfo.discharge_date || ''}</td>
            </tr>
          </table>
          
          <table class="services-table">
            <thead>
              <tr>
                <th style="width: 8%;">Sr</th>
                <th style="width: 47%; text-align: left;">Service Particulars</th>
                <th style="width: 15%;">Rate</th>
                <th style="width: 10%;">Qty</th>
                <th style="width: 20%;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${services && services.length > 0 ? 
                services.map((service, index) => `
                  <tr>
                    <td class="text-center">${index + 1}</td>
                    <td class="font-bold">${service.hospital_service_data?.name?.toUpperCase() || 'UNKNOWN SERVICE'}</td>
                    <td class="text-right">${Number(service.fees || 0).toFixed(2)}</td>
                    <td class="text-center">${service.quantity || '1'}</td>
                    <td class="text-right">${Number(service.total || 0).toFixed(2)}</td>
                  </tr>
                `).join('') : 
                '<tr><td colspan="5" class="text-center">No services added</td></tr>'
              }
              
              <tr class="bg-light-gray">
                <td colspan="4" class="font-bold text-left uppercase">NET TOTAL:</td>
                <td class="text-right font-bold">${Number(billingData.gross_total || 0).toFixed(2)}</td>
              </tr>
                ${Number(billingData.discount_total || 0) > 0 ? '<tr class="bg-light-gray"><td colspan="4" class="font-bold text-left uppercase">DISCOUNT:</td><td class="text-right font-bold">' + Number(billingData.discount_total || 0).toFixed(2) + '</td></tr>' : ''}
              <tr class="bg-light-gray">
                <td colspan="4" class="font-bold text-left uppercase">ADVANCED PAID:</td>
                <td class="text-right font-bold">${Number(billingData.advanced_paid || 0).toFixed(2)}</td>
              </tr>
              <tr class="bg-light-gray">
                <td colspan="4" class="font-bold text-left uppercase">TOTAL PAID:</td>
                <td class="text-right font-bold">${Number(billingData.total_paid || 0).toFixed(2)}</td>
              </tr>
              <tr class="bg-red">
                <td colspan="4" class="font-bold text-left uppercase">BALANCE DUE:</td>
                <td class="text-right font-bold">${Number(billingData.total_due || 0).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          
          <div class="signatures">
            <div class="signature-box">
              Doctor's Signature
            </div>
            <div class="signature-box">
              Cashier's Signature
            </div>
          </div>
          
          <div class="print-button">
            <button onclick="window.print()">Print Bill</button>
            <button onclick="window.close()">Close</button>
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
};

const PDFGenerator = ({ 
  billingData = {}, 
  patientInfo = {}, 
  ipdId = '',
  services = [] 
}) => {
  const printBill = () => printBillDocument({ billingData, patientInfo, services });

  return (
    <button
      onClick={printBill}
      data-print-btn="true"
      className="px-4 py-1 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors font-medium flex items-center gap-2"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
      </svg>
      Print Bill
    </button>
  );
};

export default PDFGenerator;