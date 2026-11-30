import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getMedicalById, getMedical } from "../services/certificates.services";
import { Printer, ArrowLeft } from "lucide-react";

export default function MedicalCertificateView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        let record = null;
        try {
          const res = await getMedicalById(id);
          record = res?.data || res;
        } catch (err) {
          console.warn("getMedicalById error, falling back to list:", err);
        }

        if (!record || !record.id) {
          const listRes = await getMedical();
          const list = Array.isArray(listRes)
            ? listRes
            : Array.isArray(listRes?.data)
            ? listRes.data
            : [];
          record = list.find((ii) => (ii.id || ii._id) == id) || null;
        }

        setData(record || null);
      } catch (err) {
        console.error("Error fetching medical record:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetch();
    }
  }, [id]);

  if (loading) return <div className="h-screen flex items-center justify-center font-bold">Loading Certificate...</div>;
  if (!data) return <div className="h-screen flex items-center justify-center font-bold">Record not found.</div>;

  // ---- Shared text styles, matched to the real PDF (measured directly from the APK output) ----
  // PDF line-height (leading) measured at ~1.36x font-size for NotoSans in the pdf lib.
  const title = { fontSize: "24pt", fontWeight: 700, lineHeight: "1.36", color: "#000", margin: 0 };
  const text = { fontSize: "14pt", fontWeight: 700, lineHeight: "1.36", color: "#000", margin: 0 };
  const body = { fontSize: "13pt", fontWeight: 400, lineHeight: "1.36", color: "#000", margin: 0 };
  const section = { fontSize: "15pt", fontWeight: 700, lineHeight: "1.36", color: "#000", margin: 0 };

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-10 flex flex-col items-center">
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&display=swap');

        @media print {
          header, nav, aside, footer, .print-hidden, .print\\:hidden {
            display: none !important;
          }
          html, body, main, #root, .flex-1 {
            overflow: visible !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          @page { margin: 0; size: A4; }
          body { background: white; margin: 0; }
          .cert-scale-wrapper { transform: none !important; margin: 0 !important; }
          .certificate-card {
            box-shadow: none !important;
            margin: 0 !important;
          }
        }
      `}} />

      {/* Control Bar */}
      <div className="w-full max-w-[793px] mb-4 flex justify-between print:hidden">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-700 font-bold hover:text-black">
          <ArrowLeft size={18} /> Back
        </button>
        <button onClick={() => window.print()} data-print-btn="true" className="bg-[#008080] text-white px-5 py-2 rounded-full shadow-lg hover:opacity-90 flex items-center gap-2 font-bold transition-transform active:scale-95">
          <Printer size={18} /> Print
        </button>
      </div>

      {/*
        IMPORTANT: width is fixed at true A4 px width (793.7px = 210mm @96dpi) so that
        paragraph text wraps EXACTLY like the real PDF. Do not cap this with max-w-[480px] --
        that was the actual cause of the spacing mismatch, since narrower text wraps into
        more lines than the PDF does, throwing every gap below it off.
        On small screens it's scaled down visually via CSS transform (scale), which keeps
        the wrapping identical while just shrinking the rendered size.
      */}
      <div
        className="cert-scale-wrapper"
        style={{
          width: "793.7px",
          transform: "scale(min(1, calc((100vw - 32px) / 793.7)))",
          transformOrigin: "top center",
        }}
      >
        <div
          className="certificate-card bg-white shadow-2xl print:shadow-none relative"
          style={{
            width: "793.7px",
            minHeight: "1122.5px",
            paddingTop: "53.33px",
            paddingLeft: "75.59px",
            paddingRight: "37.79px",
            paddingBottom: "80px", // extra safety buffer so doctor block never clips near page edge
            fontFamily: "'Noto Sans', sans-serif",
            boxSizing: "border-box",
          }}
        >
          {/* Top blank space reserved for letterhead - matches SizedBox(height: 150) in APK */}
          <div style={{ height: "150pt" }} />

          {/* Date Row - right aligned, bold, single line */}
          <div className="flex justify-end" style={text}>
            <span>Date: </span>
            <span style={{ marginLeft: "4pt" }}>{data.date}</span>
          </div>

          <div style={{ height: "12pt" }} />

          {/* Title - centered, plain black, no underline/border */}
          <div className="text-center" style={title}>
            MEDICAL CERTIFICATE
          </div>

          <div style={{ height: "20pt" }} />

          {/* Patient Details - stacked column, NO heading (APK has none here) */}
          <div>
            <p style={text}>NAME</p>
            <div style={{ height: "3pt" }} />
            <p style={body}>{data.name}</p>

            <div style={{ height: "10pt" }} />

            <p style={text}>AGE/GENDER</p>
            <div style={{ height: "3pt" }} />
            <p style={body}>{data.age}/{data.gender}</p>
          </div>

          <div style={{ height: "22pt" }} />

          <p style={section}>Medical Details</p>

          <div style={{ height: "10pt" }} />

          <p style={body}>
            This is to certify that the above-named patient was examined and treated at our hospital.
          </p>
          <div style={{ height: "8pt" }} />

          <p style={body}>
            Based on the medical assessment, the patient is diagnosed with {data.diagnosis}.
          </p>
          <div style={{ height: "8pt" }} />

          <p style={body}>
            He/She was treated on {data.treatment_basis} at our hospital from {data.treatment_from} to {data.treatment_to}.
          </p>
          <div style={{ height: "8pt" }} />

          <p style={body}>
            The patient has been advised to take medical rest for {data.rest_for}, from {data.rest_from} to {data.rest_to}, for proper recovery.
          </p>
          <div style={{ height: "8pt" }} />

          <p style={body}>
            This certificate is issued at the patient's request for the purpose of submitting to his/her department or employer.
          </p>
          <div style={{ height: "6pt" }} />

          <p style={{ ...body, fontWeight: 700 }}>Hence certified.</p>

          {data.note ? (
            <>
              <div style={{ height: "8pt" }} />
              <p style={body}>{data.note}</p>
            </>
          ) : null}

          <div style={{ height: "45pt" }} />

          {/* Doctor signature block - right aligned, no border, no color */}
          <div className="flex justify-end" style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
            <div className="text-right">
              <div style={{ height: "25pt" }} />
              <p style={text}>{data.doctor_data?.doctor_name}</p>
              <p style={body}>{data.doctor_data?.specialization_id?.specialization_name}</p>
              <p style={body}>{data.doctor_data?.address}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
