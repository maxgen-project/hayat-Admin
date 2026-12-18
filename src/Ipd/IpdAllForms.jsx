import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Bed,
  CreditCard,
  Eye,
  FileCheck,
  FileText,
  Pencil,
  Receipt,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { checkDischargeExists, getIpdById } from "../services/ipd.services";
import IpdUpdate from "./IpdUpdate";
import InvestigationChartTable from "./IpdInvestigation";
import BedSwitchSection from "./IpdSwitchBed";
import TreatmentChartTable from "./IpdTreatmentChart";
import DailyRoundManagement from "./IpdDailyRound/DailyRound";
import BPSugarChartTable from "./IpdSugarChart";
import HospitalServiceBilling from "./IpdBill/HospitalServiceBilling";
import PaymentManagement from "./IpdPayment/PaymentManagement";
import DischargeForm from "../Pages/DischargeCertificate/DischargeForm";
import DischargePatient from "./IpdDischarge";

const SECTIONS = [
  { id: "section-update", label: "Update", icon: Pencil },
  { id: "section-investigation", label: "Investigation", icon: Activity },
  { id: "section-switch-bed", label: "Switch Bed", icon: Bed },
  { id: "section-treatment", label: "Treatment", icon: Stethoscope },
  { id: "section-daily-round", label: "Daily Round", icon: Activity },
  { id: "section-bp-sugar", label: "BP / Sugar Chart", icon: TrendingUp },
  { id: "section-bill", label: "Bill", icon: Receipt },
  { id: "section-payment", label: "Payment", icon: CreditCard },
  { id: "section-d-certificate", label: "D Certificate", icon: FileCheck },
  { id: "section-discharge", label: "Discharge", icon: FileText },
];

export default function IpdAllForms() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ipd, setIpd] = useState(null);
  const [dischargeId, setDischargeId] = useState(null);
  const [dischargeCheckDone, setDischargeCheckDone] = useState(false);

  const userRole = String(localStorage.getItem("role") || "").toLowerCase().trim();
  const isPaymentRestricted = ["accountant", "lab"].includes(userRole);

  const fetchHeaderInfo = useCallback(async () => {
    if (!id) return;
    try {
      const res = await getIpdById(id);
      const record = res?.data || res || null;
      setIpd(record);

      const existing = await checkDischargeExists(id, record?.patient_name || "");
      setDischargeId(existing?.id || null);
    } catch (err) {
      console.error("Failed to fetch IPD overview:", err);
    } finally {
      setDischargeCheckDone(true);
    }
  }, [id]);

  useEffect(() => {
    setDischargeCheckDone(false);
    fetchHeaderInfo();
  }, [fetchHeaderInfo]);

  useEffect(() => {
    const handleInfoUpdated = () => {
      fetchHeaderInfo();
    };
    window.addEventListener("ipd_info_updated", handleInfoUpdated);
    return () => window.removeEventListener("ipd_info_updated", handleInfoUpdated);
  }, [fetchHeaderInfo]);

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const isDischarged = Boolean(ipd?.is_discharge);

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Sticky Top Header & Section Quick-Jump Bar */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => navigate("/ipd")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors shrink-0"
              >
                <ArrowLeft size={14} /> Back to IPD
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {ipd?.patient_name || `IPD #${id}`}
                  </h1>
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                    ID #{id}
                    {ipd?.sr_no ? ` • SR ${ipd.sr_no}` : ""}
                  </span>
                  {ipd && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        isDischarged
                          ? "bg-rose-100 text-rose-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {isDischarged ? "Discharged" : "Active"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/view-ipd/${id}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors shrink-0"
            >
              <Eye size={14} /> View Summary
            </button>
          </div>

          {/* Quick-Jump Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Icon size={12} />
                  {sec.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vertically Stacked IPD Form Sections */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 pt-4 space-y-6">
        {/* 1. IPD Update */}
        <section
          id="section-update"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-white flex items-center gap-2">
            <Pencil size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              1. Update IPD Record
            </h2>
          </div>
          <IpdUpdate embedded />
        </section>

        {/* 2. Investigation */}
        <section
          id="section-investigation"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-indigo-700 to-purple-700 px-4 py-2.5 text-white flex items-center gap-2">
            <Activity size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              2. Investigation Chart
            </h2>
          </div>
          <InvestigationChartTable embedded />
        </section>

        {/* 3. Switch Bed */}
        <section
          id="section-switch-bed"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-500 to-cyan-600 px-4 py-2.5 text-white flex items-center gap-2">
            <Bed size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              3. Switch Bed
            </h2>
          </div>
          {isDischarged ? (
            <div className="p-6 text-sm text-amber-800 bg-amber-50/70">
              This patient has already been discharged. Bed switching is not available.
            </div>
          ) : (
            <BedSwitchSection embedded />
          )}
        </section>

        {/* 4. Treatment Chart */}
        <section
          id="section-treatment"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-green-700 to-emerald-600 px-4 py-2.5 text-white flex items-center gap-2">
            <Stethoscope size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              4. Treatment Chart
            </h2>
          </div>
          <TreatmentChartTable embedded />
        </section>

        {/* 5. Daily Round */}
        <section
          id="section-daily-round"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-2.5 text-white flex items-center gap-2">
            <Activity size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              5. Daily Rounds
            </h2>
          </div>
          <div className="p-3 sm:p-4">
            <DailyRoundManagement embedded />
          </div>
        </section>

        {/* 6. BP / Sugar Chart */}
        <section
          id="section-bp-sugar"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-lime-600 to-emerald-600 px-4 py-2.5 text-white flex items-center gap-2">
            <TrendingUp size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              6. BP / Sugar Chart
            </h2>
          </div>
          <BPSugarChartTable embedded />
        </section>

        {/* 7. Hospital Service Billing (Bill) */}
        <section
          id="section-bill"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-yellow-600 to-amber-600 px-4 py-2.5 text-white flex items-center gap-2">
            <Receipt size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              7. Hospital Service Billing (Bill)
            </h2>
          </div>
          <HospitalServiceBilling embedded />
        </section>

        {/* 8. Payment Management */}
        <section
          id="section-payment"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-orange-700 to-amber-700 px-4 py-2.5 text-white flex items-center gap-2">
            <CreditCard size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              8. Payment Management
            </h2>
          </div>
          {isPaymentRestricted ? (
            <div className="p-6 text-sm text-rose-800 bg-rose-50/70">
              Access restricted: Accountant and Lab roles do not have permission to manage IPD payments.
            </div>
          ) : (
            <PaymentManagement embedded />
          )}
        </section>

        {/* 9. Discharge Certificate (D Certificate) */}
        <section
          id="section-d-certificate"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-rose-600 to-pink-600 px-4 py-2.5 text-white flex items-center gap-2">
            <FileCheck size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              9. Discharge Certificate {dischargeId ? `(Edit #${dischargeId})` : "(Create New)"}
            </h2>
          </div>
          {dischargeCheckDone ? (
            <DischargeForm
              key={`${id}_${dischargeId || "new"}`}
              ipdId={id}
              dischargeId={dischargeId}
              embedded
              onSaved={(savedId) => {
                if (savedId) setDischargeId(savedId);
                fetchHeaderInfo();
              }}
            />
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              Checking existing discharge certificate...
            </div>
          )}
        </section>

        {/* 10. Discharge Patient */}
        <section
          id="section-discharge"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-orange-600 to-rose-600 px-4 py-2.5 text-white flex items-center gap-2">
            <FileText size={16} />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              10. Patient Discharge
            </h2>
          </div>
          <DischargePatient embedded onDischarged={fetchHeaderInfo} />
        </section>
      </div>
    </div>
  );
}
