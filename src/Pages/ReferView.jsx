import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getReferById, getRefer } from "../services/certificates.services";
import { getDoctors } from "../services/doctor.services";
import { Printer, ArrowLeft } from "lucide-react";

export default function ReferCertificateView() {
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
          const res = await getReferById(id);
          record = res?.data || res;
        } catch (err) {
          console.warn("getReferById error, falling back to list:", err);
        }

        if (!record || !record.id) {
          const listRes = await getRefer(1, "");
          const list = Array.isArray(listRes)
            ? listRes
            : Array.isArray(listRes?.data)
            ? listRes.data
            : [];
          record = list.find((ii) => (ii.id || ii._id) == id) || null;
        }

        if (record) {
          if (
            record.doctor_data &&
            (typeof record.doctor_data !== "object" || !record.doctor_data.doctor_name)
          ) {
            try {
              const docRes = await getDoctors();
              const docList = Array.isArray(docRes?.data)
                ? docRes.data
                : Array.isArray(docRes)
                ? docRes
                : [];
              const doc = docList.find(
                (d) => (d.id || d._id) == (record.doctor_data?.id || record.doctor_data)
              );
              if (doc) {
                record = { ...record, doctor_data: doc };
              }
            } catch (docErr) {
              console.error("Error fetching doctor details:", docErr);
            }
          }
        }

        setData(record || null);
      } catch (err) {
        console.error("Error fetching refer record:", err);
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

  // ---- Shared text styles - same theme as Medical/Death/Birth Certificate (matched to APK PDF) ----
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

      {/* Fixed true A4 width so wrapping/spacing matches the print output exactly, scaled to fit small screens */}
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
            paddingBottom: "53.33px",
            fontFamily: "'Noto Sans', sans-serif",
            boxSizing: "border-box",
          }}
        >
          {/* Top blank space reserved for letterhead */}
          <div style={{ height: "150pt" }} />

          {/* Date Row */}
          <div className="flex justify-end" style={text}>
            <span>Date: </span>
            <span style={{ marginLeft: "4pt" }}>{data.date}</span>
          </div>

          <div style={{ height: "12pt" }} />

          {/* Title */}
          <div className="text-center" style={title}>
            REFER CERTIFICATE
          </div>

          <div style={{ height: "20pt" }} />

          {/* Patient Details - stacked, no heading */}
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

          <p style={text}>DIAGNOSIS</p>
          <div style={{ height: "3pt" }} />
          <p style={body}>{data.diagnosis}</p>

          <div style={{ height: "10pt" }} />

          <p style={body}>The above-named patient is being referred to:</p>
          <div style={{ height: "8pt" }} />

          <p style={body}>{data.refer_to}</p>
          <div style={{ height: "8pt" }} />

          <p style={body}>for further evaluation and management.</p>

          <div style={{ height: "45pt" }} />

          {/* Doctor Signature Block */}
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
