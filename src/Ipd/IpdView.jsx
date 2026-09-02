import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getIpdById } from "../services/ipd.services";
import { ArrowLeft, Printer } from "lucide-react";

export default function ViewIpd() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [ipd, setIpd] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ---------------- Fetch IPD ---------------- */
  useEffect(() => {
    if (id) fetchIpdDetails();
  }, [id]);

  useEffect(() => {
    if (ipd && new URLSearchParams(window.location.search).get("print") === "true") {
      const timer = setTimeout(() => {
        window.print();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [ipd]);

  const fetchIpdDetails = async () => {
    try {
      setLoading(true);
      const data = await getIpdById(id);
      setIpd(data?.data || data);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to fetch IPD");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- Date Helpers ---------------- */
  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return isNaN(date)
      ? dateString
      : date.toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  };

  /* ---------------- UI States ---------------- */
  if (loading)
    return <div className="p-6 text-center text-sm">Loading...</div>;

  if (error)
    return <div className="p-6 text-center text-red-600 text-sm">{error}</div>;

  if (!ipd)
    return <div className="p-6 text-center text-sm">IPD Not Found</div>;

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* CONSOLIDATED HEADER - Single Bar Design */}
      <div className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center p-3 justify-between gap-4">
          
          {/* 1. Left: Patient Details Block */}
          <div className="flex items-center flex-shrink-0">
            <div>
              <h1 className="text-[16px] font-bold text-gray-800 leading-tight uppercase">
                {ipd.patient_name || 'Unknown'} ({ipd.age || '-'} Y, {ipd.gender || '-'})
              </h1>
              <div className="text-[12px] font-semibold text-gray-500 mt-0.5">
                {ipd.id || ipd.sr_no} <span className="mx-1 text-gray-300">|</span> {ipd.bed_data?.bed_number || '-'} <span className="mx-1 text-gray-300">|</span> {ipd.mobile || '-'}
              </div>
            </div>
          </div>

          {/* 2. Middle: Visit Information Block */}
          <div className="flex items-center flex-grow justify-center border-l border-r border-gray-100 px-6 h-12 hidden md:flex">
            <div className="flex flex-col items-center">
              <div>
                <h2 className="text-[15px] font-bold text-gray-800 leading-tight">
                  Admission Date
                </h2>
                <div className="text-[12px] font-semibold text-gray-500 mt-0.5">
                  {formatDate(ipd.date)} {formatDateTime(ipd.datetime_admission)} <span className="mx-1 text-gray-300">|</span> {ipd.admitted_by || ipd.referred_by || '-'}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Right: Doctor & Actions */}
          <div className="flex items-center gap-6 flex-shrink-0">
            {/* Doctor Info */}
            {ipd.doctor_data?.doctor_name && (
              <div className="hidden lg:flex flex-col items-end">
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider leading-none mb-1">Assigned Doctor</span>
                <span className="text-blue-600 font-bold text-[13px] leading-none">
                  {ipd.doctor_data.doctor_name.toLowerCase().startsWith('dr') ? ipd.doctor_data.doctor_name : `Dr ${ipd.doctor_data.doctor_name}`}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => window.print()}
                data-print-btn="true"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all uppercase shadow-sm active:scale-95 flex items-center gap-1.5"
              >
                <Printer size={13} />
                Print
              </button>
              <button
                onClick={() => navigate(`/ipd-update/${ipd.id || ipd._id}`)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-1.5 rounded-lg font-bold text-[11px] transition-all uppercase shadow-sm active:scale-95"
              >
                Edit
              </button>
              <button
                onClick={() => navigate("/ipd")}
                className="bg-white hover:bg-gray-50 border border-gray-300 px-4 py-1.5 rounded-lg text-gray-600 font-bold text-[11px] transition-all uppercase shadow-sm active:scale-95 flex items-center gap-1.5"
              >
                <ArrowLeft size={13} />
                Back
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 divide-y divide-gray-100">
          
          {/* Complaints */}
          {ipd.daily_chief_complaints?.length > 0 && (
            <HorizontalRow label="Chief Complaints">
              {ipd.daily_chief_complaints.map((c, i) => (
                <DataPill key={i} value={`${c.complaints_data?.name}${c.duration ? ` - ${c.duration}` : ''}`} />
              ))}
            </HorizontalRow>
          )}

          {/* Vitals */}
          {ipd.general_examination?.length > 0 && (
            <HorizontalRow label="Vitals">
              {ipd.general_examination.map((c, i) => (
                <div key={i} className="flex flex-wrap gap-2">
                  {c.BP && <DataPill label="BP" value={c.BP} />}
                  {c.RR && <DataPill label="RR" value={c.RR} />}
                  {c.SPO2 && <DataPill label="SpO2" value={c.SPO2} />}
                  {c.pulse && <DataPill label="PR" value={c.pulse} />}
                  {c.sugar && <DataPill label="Sugar" value={c.sugar} />}
                  {c.temperature && <DataPill label="Temp" value={c.temperature} />}
                </div>
              ))}
            </HorizontalRow>
          )}

          {/* Examination */}
          {/* Note: IPD data model doesn't explicitly have RS, CVS, CNS mapped out like OPD but if there are other systemic exams, they'd go here. Skipping Examination section if data isn't directly available or using an empty array for now since they didn't specify where 'examination' comes from in IPD. */}

          {/* Past History */}
          {ipd.past_historys?.length > 0 && (
            <HorizontalRow label="Past History">
              {ipd.past_historys.map((h, i) => (
                <DataPill key={i} value={`${h.past_history_data?.name}${h.duration ? ` (${h.duration})` : ''}`} />
              ))}
            </HorizontalRow>
          )}

          {/* Daily Treatment */}
          {ipd.daily_given_treatment?.length > 0 && (
            <HorizontalRow label="Treatment">
              {ipd.daily_given_treatment.map((d, i) => (
                <div key={i} className="flex flex-col gap-2 p-3 bg-gray-50 rounded-lg border border-gray-100">
                  <span className="text-[11px] font-bold text-gray-500">{formatDateTime(d.datetime)}</span>
                  <div className="flex flex-wrap gap-2">
                    {d.given_treatment.map((m, idx) => (
                      <DataPill key={idx} label={m.medicine_data?.medicine_name} value={m.dosage} />
                    ))}
                  </div>
                </div>
              ))}
            </HorizontalRow>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Reusable Components ---------------- */

const HorizontalRow = ({ label, children }) => (
  <div className="flex flex-col md:flex-row items-start md:items-center py-4 gap-4 first:pt-0 last:pb-0">
    <div className="w-48 flex-shrink-0">
      <h3 className="text-[15px] font-bold text-gray-800">{label}</h3>
    </div>
    <div className="flex-1 flex flex-wrap gap-2">
      {children}
    </div>
  </div>
);

const DataPill = ({ label, value }) => (
  <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-full shadow-sm text-sm">
    {label && <span className="font-bold text-gray-500">{label}</span>}
    {value && <span className="font-bold text-blue-600">{value}</span>}
  </div>
);
