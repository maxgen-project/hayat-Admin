import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Bed,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Eye,
  FileCheck,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Stethoscope,
  TrendingUp,
  X,
} from "lucide-react";
import { checkDischargeExists, getIpdById } from "../services/ipd.services";
import ViewIpd from "./IpdView";
import IpdUpdate from "./IpdUpdate";
import BPSugarChartTable from "./IpdSugarChart";
import InvestigationChartTable from "./IpdInvestigation";
import TreatmentChartTable from "./IpdTreatmentChart";
import DailyRoundManagement from "./IpdDailyRound/DailyRound";
import PaymentManagement from "./IpdPayment/PaymentManagement";
import HospitalServiceBilling from "./IpdBill/HospitalServiceBilling";
import DischargeForm from "../Pages/DischargeCertificate/DischargeForm";

const SECTIONS = [
  {
    id: "section-view-details",
    label: "View Details",
    icon: Eye,
    activeClass: "bg-gradient-to-r from-blue-700 to-indigo-700 text-white border-transparent shadow-sm",
  },
  {
    id: "section-update",
    label: "Update",
    icon: Pencil,
    activeClass: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm",
  },
  {
    id: "section-bp-sugar",
    label: "BP / Sugar",
    icon: TrendingUp,
    activeClass: "bg-gradient-to-r from-lime-600 to-emerald-600 text-white border-transparent shadow-sm",
  },
  {
    id: "section-investigation",
    label: "Investigation",
    icon: Activity,
    activeClass: "bg-gradient-to-r from-indigo-700 to-purple-700 text-white border-transparent shadow-sm",
  },
  {
    id: "section-treatment",
    label: "Treatment",
    icon: Stethoscope,
    activeClass: "bg-gradient-to-r from-green-700 to-emerald-600 text-white border-transparent shadow-sm",
  },
  {
    id: "section-round",
    label: "Round",
    icon: Activity,
    activeClass: "bg-gradient-to-r from-cyan-600 to-teal-600 text-white border-transparent shadow-sm",
  },
  {
    id: "section-payment",
    label: "Payment",
    icon: CreditCard,
    activeClass: "bg-gradient-to-r from-orange-700 to-amber-700 text-white border-transparent shadow-sm",
  },
  {
    id: "section-bill",
    label: "Bill",
    icon: Receipt,
    activeClass: "bg-gradient-to-r from-yellow-600 to-amber-600 text-white border-transparent shadow-sm",
  },
  {
    id: "section-discharge-certificate",
    label: "Discharge Certificate",
    icon: FileCheck,
    activeClass: "bg-gradient-to-r from-rose-600 to-pink-600 text-white border-transparent shadow-sm",
  },
];

export default function IpdAllForms() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ipd, setIpd] = useState(null);
  const [dischargeId, setDischargeId] = useState(null);
  const [dischargeCheckDone, setDischargeCheckDone] = useState(false);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [hasOpenedUpdate, setHasOpenedUpdate] = useState(false);
  const [isDischargeOpen, setIsDischargeOpen] = useState(false);
  const [hasOpenedDischarge, setHasOpenedDischarge] = useState(false);
  const [showBpSugarAddForm, setShowBpSugarAddForm] = useState(false);
  const [showInvestigationAddForm, setShowInvestigationAddForm] = useState(false);
  const [showTreatmentAddForm, setShowTreatmentAddForm] = useState(false);
  const [showDailyRoundAddForm, setShowDailyRoundAddForm] = useState(false);
  const [showPaymentAddForm, setShowPaymentAddForm] = useState(false);
  const [showBillAddForm, setShowBillAddForm] = useState(false);
  const [billPrintTrigger, setBillPrintTrigger] = useState(0);
  const [activeSection, setActiveSection] = useState("section-view-details");
  const manualScrollLockRef = useRef(false);
  const scrollLockTimerRef = useRef(null);
  const pageRef = useRef(null);
  const stickyHeaderRef = useRef(null);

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

  const toggleUpdate = () => {
    setIsUpdateOpen((prev) => {
      const next = !prev;
      if (next) setHasOpenedUpdate(true);
      return next;
    });
  };

  const toggleDischarge = () => {
    setIsDischargeOpen((prev) => {
      const next = !prev;
      if (next) setHasOpenedDischarge(true);
      return next;
    });
  };

  const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    manualScrollLockRef.current = true;
    if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    scrollLockTimerRef.current = setTimeout(() => {
      manualScrollLockRef.current = false;
    }, 900);

    if (sectionId === "section-update") {
      setHasOpenedUpdate(true);
      setIsUpdateOpen(true);
    } else if (sectionId === "section-discharge-certificate") {
      setHasOpenedDischarge(true);
      setIsDischargeOpen(true);
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 30);
  };

  useEffect(() => {
    const scrollContainer = pageRef.current?.closest("main");

    const handleScroll = () => {
      if (manualScrollLockRef.current) return;

      const headerBottom = stickyHeaderRef.current
        ? stickyHeaderRef.current.getBoundingClientRect().bottom
        : 140;
      const threshold = headerBottom + 36;

      // If scrolled all the way to the bottom, activate the last section
      if (scrollContainer) {
        const atBottom =
          scrollContainer.scrollTop + scrollContainer.clientHeight >=
          scrollContainer.scrollHeight - 16;
        if (atBottom) {
          setActiveSection(SECTIONS[SECTIONS.length - 1].id);
          return;
        }
      } else if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 16
      ) {
        setActiveSection(SECTIONS[SECTIONS.length - 1].id);
        return;
      }

      let current = SECTIONS[0].id;
      for (const sec of SECTIONS) {
        const el = document.getElementById(sec.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= threshold) {
            current = sec.id;
          }
        }
      }
      setActiveSection(current);
    };

    const target = scrollContainer || window;
    target.addEventListener("scroll", handleScroll, { passive: true });
    // Release programmatic scroll lock immediately if user manually wheels or touches
    const releaseLock = () => {
      manualScrollLockRef.current = false;
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    };
    target.addEventListener("wheel", releaseLock, { passive: true });
    target.addEventListener("touchmove", releaseLock, { passive: true });

    return () => {
      target.removeEventListener("scroll", handleScroll);
      target.removeEventListener("wheel", releaseLock);
      target.removeEventListener("touchmove", releaseLock);
      if (scrollLockTimerRef.current) clearTimeout(scrollLockTimerRef.current);
    };
  }, []);

  const isDischarged = Boolean(ipd?.is_discharge);
  const bedLabel =
    ipd?.bed_data && typeof ipd.bed_data === "object"
      ? [ipd.bed_data.name, ipd.bed_data.bed_number ? `#${ipd.bed_data.bed_number}` : ""]
          .filter(Boolean)
          .join(" ")
      : ipd?.bed_no || "";

  return (
    <div ref={pageRef} className="min-h-screen bg-slate-100 pb-12">
      {/* Sticky Top Header & Section Quick-Jump Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs"
      >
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
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate uppercase">
                    {ipd?.patient_name || `IPD #${id}`}
                  </h1>
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700">
                    ID #{id}
                    {ipd?.sr_no ? ` • SR ${ipd.sr_no}` : ""}
                  </span>
                  {ipd && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[11px] font-bold text-blue-800">
                      <Bed size={12} />
                      Bed: {bedLabel || "N/A"}
                    </span>
                  )}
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
                {ipd && (
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>
                      <strong className="text-slate-500">Age:</strong> {ipd.age || "-"}
                    </span>
                    <span>
                      <strong className="text-slate-500">Gender:</strong> {ipd.gender || "-"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="text-slate-400 shrink-0" />
                      <strong className="text-slate-500">Address:</strong> {ipd.address || "-"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick-Jump Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? sec.activeClass
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  <Icon size={12} />
                  {sec.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vertically Stacked Sections in Exact Order */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 pt-4 space-y-6">
        {/* 1. View Details */}
        <section
          id="section-view-details"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                1. View Details
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.open(`/view-ipd/${id}?print=true`, "_blank")}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              <Printer size={14} /> Print
            </button>
          </div>
          <ViewIpd embedded />
        </section>

        {/* 2. Update (Default Closed, Toggleable) */}
        <section
          id="section-update"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <button
            type="button"
            onClick={toggleUpdate}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-white flex items-center justify-between gap-2 text-left hover:opacity-95 transition-opacity cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Pencil size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                2. Update
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
              {isUpdateOpen ? (
                <>
                  Hide <ChevronUp size={15} />
                </>
              ) : (
                <>
                  Open <ChevronDown size={15} />
                </>
              )}
            </span>
          </button>
          {hasOpenedUpdate && (
            <div className={isUpdateOpen ? "block" : "hidden"}>
              <IpdUpdate embedded />
            </div>
          )}
        </section>

        {/* 3. BP / Sugar */}
        <section
          id="section-bp-sugar"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-lime-600 to-emerald-600 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                3. BP / Sugar Chart
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowBpSugarAddForm((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              {showBpSugarAddForm ? (
                <>
                  <X size={14} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={14} /> Add Vital Record
                </>
              )}
            </button>
          </div>
          <BPSugarChartTable embedded showAddForm={showBpSugarAddForm} />
        </section>

        {/* 4. Investigation */}
        <section
          id="section-investigation"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-indigo-700 to-purple-700 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                4. Investigation
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowInvestigationAddForm((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              {showInvestigationAddForm ? (
                <>
                  <X size={14} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={14} /> Add Investigation
                </>
              )}
            </button>
          </div>
          <InvestigationChartTable embedded showAddForm={showInvestigationAddForm} />
        </section>

        {/* 5. Treatment */}
        <section
          id="section-treatment"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-green-700 to-emerald-600 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stethoscope size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                5. Treatment
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowTreatmentAddForm((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              {showTreatmentAddForm ? (
                <>
                  <X size={14} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={14} /> Add Treatment
                </>
              )}
            </button>
          </div>
          <TreatmentChartTable embedded showAddForm={showTreatmentAddForm} />
        </section>

        {/* 6. Round */}
        <section
          id="section-round"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-cyan-600 to-teal-600 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                6. Round
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowDailyRoundAddForm((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
            >
              {showDailyRoundAddForm ? (
                <>
                  <X size={14} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={14} /> Add Daily Round
                </>
              )}
            </button>
          </div>
          <DailyRoundManagement
            embedded
            showAddForm={showDailyRoundAddForm}
            onToggleAddForm={setShowDailyRoundAddForm}
          />
        </section>

        {/* 7. Payment */}
        <section
          id="section-payment"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-orange-700 to-amber-700 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CreditCard size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                7. Payment
              </h2>
            </div>
            {!isPaymentRestricted && (
              <button
                type="button"
                onClick={() => setShowPaymentAddForm((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
              >
                {showPaymentAddForm ? (
                  <>
                    <X size={14} /> Close Form
                  </>
                ) : (
                  <>
                    <Plus size={14} /> Add Payment
                  </>
                )}
              </button>
            )}
          </div>
          {isPaymentRestricted ? (
            <div className="p-6 text-sm text-rose-800 bg-rose-50/70">
              Access restricted: Accountant and Lab roles do not have permission to manage IPD payments.
            </div>
          ) : (
            <PaymentManagement
              embedded
              showAddForm={showPaymentAddForm}
              onToggleAddForm={setShowPaymentAddForm}
            />
          )}
        </section>

        {/* 8. Bill */}
        <section
          id="section-bill"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <div className="bg-gradient-to-r from-yellow-600 to-amber-600 px-4 py-2.5 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                8. Bill
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBillPrintTrigger((c) => c + 1)}
                className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
              >
                <Printer size={14} /> Print Bill
              </button>
              <button
                type="button"
                onClick={() => setShowBillAddForm((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-full transition-colors cursor-pointer"
              >
                {showBillAddForm ? (
                  <>
                    <X size={14} /> Close Form
                  </>
                ) : (
                  <>
                    <Plus size={14} /> Add Service
                  </>
                )}
              </button>
            </div>
          </div>
          <HospitalServiceBilling
            embedded
            showAddForm={showBillAddForm}
            onToggleAddForm={setShowBillAddForm}
            printTrigger={billPrintTrigger}
          />
        </section>

        {/* 9. Discharge Certificate (Default Closed, Toggleable) */}
        <section
          id="section-discharge-certificate"
          className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
        >
          <button
            type="button"
            onClick={toggleDischarge}
            className="w-full bg-gradient-to-r from-rose-600 to-pink-600 px-4 py-2.5 text-white flex items-center justify-between gap-2 text-left hover:opacity-95 transition-opacity cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileCheck size={16} />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                9. Discharge Certificate {dischargeId ? `(Edit #${dischargeId})` : "(Create New)"}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 px-2.5 py-0.5 rounded-full">
              {isDischargeOpen ? (
                <>
                  Hide <ChevronUp size={15} />
                </>
              ) : (
                <>
                  Open <ChevronDown size={15} />
                </>
              )}
            </span>
          </button>
          {hasOpenedDischarge && (
            <div className={isDischargeOpen ? "block" : "hidden"}>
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
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
