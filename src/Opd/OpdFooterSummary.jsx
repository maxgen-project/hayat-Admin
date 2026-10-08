import { useState, useEffect, useMemo, useRef } from "react";
import { formatDateTime } from "../utils/dateUtils";
import { X, Check, Trash2, Printer, Plus } from "lucide-react";
import { getOpdById, updateOpd } from "../services/opd.services";
import { getServices, createService } from "../services/service.services";
import { useNavigate } from "react-router-dom";

export default function OpdFooterSummary({ id, localOpd }) {
  const [loading, setLoading] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [opd, setOpd] = useState(null);
  const [services, setServices] = useState([]);
  const navigate = useNavigate();

  // Form state (Matching Logic from Image 1)
  const [form, setForm] = useState({
    service_ids: [],
    total_amount: "0",
    payment_mode: "",
    is_received: 0,
    prescription: "",
    newServiceName: "",
    newServiceCharge: "",
  });

  const [showSuggestions, setShowSuggestions] = useState(false);

  // PAYMENT MODE OPTIONS
  const paymentModeOptions = [
    { value: "cash", label: "Cash" },
    { value: "upi", label: "UPI" },
    { value: "card", label: "Card" },
    { value: "cheque", label: "Cheque" },
    { value: "insurance", label: "Insurance" },
    { value: "other", label: "Other" },
  ];

  // RECEIVED STATUS OPTIONS
  const receivedOptions = [
    { value: 0, label: "Not Received" },
    { value: 1, label: "Received" },
  ];

  useEffect(() => {
    fetchOpd();
    fetchServices();

    // Listen for updates from other components
    window.addEventListener('opd_info_updated', fetchOpd);
    return () => window.removeEventListener('opd_info_updated', fetchOpd);
  }, [id]);

  const fetchOpd = async () => {
    try {
      const res = await getOpdById(id);
      const data = Array.isArray(res.data) ? res.data[0] : res.data;
      setOpd(data);

      // Sync form with data
      setForm(prev => ({
        ...prev,
        service_ids: (data.service_id || []).map(s => s.id),
        total_amount: (data.total_amount || "0").toString(),
        payment_mode: data.payment_mode || "",
        is_received: data.is_received || 0,
        prescription: data.prescription || "",
      }));
    } catch (error) {
      console.error("Error fetching OPD for summary:", error);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await getServices();
      setServices(res.data || res.results || res || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    }
  };

  const filteredServices = useMemo(() => {
    return services.filter(s =>
      s.service_name?.toLowerCase().includes(form.newServiceName.toLowerCase())
    );
  }, [services, form.newServiceName]);

  const selectedServicesData = useMemo(() => {
    const selectedIds = form.service_ids.map(id => String(id));
    return services.filter(s => selectedIds.includes(String(s.id)));
  }, [form.service_ids, services]);

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleAddService = async () => {
    const serviceName = form.newServiceName.trim();
    const servicePriceStr = form.newServiceCharge;

    if (!serviceName || servicePriceStr === "") {
      alert("Please enter both service name and price");
      return;
    }

    try {
      let serviceId;
      const servicePrice = parseFloat(servicePriceStr);

      const existing = services.find(s => s.service_name.toLowerCase() === serviceName.toLowerCase());

      if (existing) {
        serviceId = existing.id;
      } else {
        const res = await createService({ service_name: serviceName, service_price: servicePrice });
        const newS = res.data || res;
        serviceId = newS.id;
        setServices(prev => [newS, ...prev]);
      }

      const isAlreadyAdded = form.service_ids.some(id => String(id) === String(serviceId));
      if (isAlreadyAdded) {
        alert("This service is already in the list");
        return;
      }

      setForm(prev => {
        const currentTotal = parseFloat(prev.total_amount || 0);
        const newTotal = currentTotal + servicePrice;
        return {
          ...prev,
          service_ids: [...prev.service_ids, serviceId],
          total_amount: newTotal.toString(),
          newServiceName: "",
          newServiceCharge: ""
        };
      });
      setShowSuggestions(false);
    } catch (error) {
      console.error("Error adding service:", error);
      alert("Failed to add service. Please check your connection or if the service name is valid.");
    }
  };

  const removeService = (serviceId) => {
    const service = services.find(s => String(s.id) === String(serviceId));
    if (!service) return;
    setForm(prev => {
      const updatedIds = prev.service_ids.filter(id => String(id) !== String(serviceId));
      const currentTotal = parseFloat(prev.total_amount || 0);
      const servicePrice = parseFloat(service.service_price || 0);
      return {
        ...prev,
        service_ids: updatedIds,
        total_amount: Math.max(0, currentTotal - servicePrice).toString()
      };
    });
  };

  // 🔹 Extracted the payload-building + API call into a reusable function.
  // Returns true on success, false on failure — so callers can decide what to do next.
  const saveOpdData = async () => {
    const chiefComplaints = (localOpd.chief_complaints || []).map(c => ({
      duration: c.duration,
      optional: c.optional,
      complaints_data: c.complaints_data?.id || c.complaints_data
    }));

    const pastHistory = (localOpd.past_history || []).map(h => ({
      duration: h.duration,
      past_history_data: h.past_history_data?.id || h.past_history_data
    }));

    const diagnosisDetail = (localOpd.diagnosis_detail || []).map(d => ({
      diagnosis_data: d.diagnosis_data?.id || d.diagnosis_data || d.diagnosis_id
    }));

    const givenMedicine = (localOpd.given_medicine || []).map(m => {
      const medId = m.medicine_id || (typeof m.medicine_data === "object" && m.medicine_data !== null ? m.medicine_data.id : m.medicine_data);
      return {
        medicine_data: Number(medId) || medId,
        quantity: m.quantity,
        doses: m.doses,
        intake_type: m.intake_type
      };
    });

    const nextVisit = (localOpd.nextVisit || []).map(nv => ({
      visit: nv.visit,
      datetime: nv.datetime
    }));

    const adviced = (localOpd.adviced || []).map(a => ({
      datetime: a.datetime || "",
      opinion_details_data: a.opinion_details_data?.id || a.opinion_details_data || a.opinion_id
    }));

    const Note = (localOpd.Note || []).map(n => ({
      datetime: n.datetime || "",
      opinion_details_data: n.opinion_details_data?.id || n.opinion_details_data || n.opinion_id
    }));

    const suggestedDiet = (localOpd.suggested_diet || []).map(dt =>
      typeof dt === "object" && dt !== null ? dt.id || dt.diet_id : dt
    );

    const payload = {
      service_id: form.service_ids.map(id => Number(id)),
      total_amount: parseFloat(form.total_amount),
      payment_mode: form.payment_mode,
      is_received: form.is_received,
      prescription: form.prescription,

      chief_complaints: chiefComplaints,
      past_history: pastHistory,
      vitals: localOpd.vitals,
      examination: localOpd.examination,
      diagnosis_detail: diagnosisDetail,
      given_medicine: givenMedicine,
      nextVisit: nextVisit,
      Note: Note,
      suggested_diet: suggestedDiet,
      adviced: adviced
    };

    console.log("Saving full OPD payload:", payload);
    const res = await updateOpd(id, payload);
    return res;
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      await saveOpdData();
      alert("Changes saved successfully!");
      navigate("/opd");
    } catch (error) {
      console.error("Error saving OPD summary:", error);
      alert("Failed to save changes. Please verify all fields.");
    } finally {
      setLoading(false);
    }
  };

  // 🔹 Save first, then go to the print page with preloaded data so prescription opens instantly
  const handleSaveAndPrint = async () => {
    if (printLoading || loading) return;
    try {
      setPrintLoading(true);
      const res = await saveOpdData();
      const updatedOpd = res?.data || res;
      const mergedOpd = {
        ...localOpd,
        ...(typeof updatedOpd === "object" && updatedOpd !== null ? updatedOpd : {}),
        // Preserve populated child arrays from localOpd so all names, medicines, etc. remain available immediately
        chief_complaints: localOpd.chief_complaints || [],
        vitals: localOpd.vitals || {},
        examination: localOpd.examination || {},
        past_history: localOpd.past_history || [],
        diagnosis_detail: localOpd.diagnosis_detail || [],
        given_medicine: localOpd.given_medicine || [],
        adviced: localOpd.adviced || localOpd.advice || [],
        Note: localOpd.Note || localOpd.note || [],
        suggested_diet: localOpd.suggested_diet || localOpd.diet || [],
        nextVisit: localOpd.nextVisit || localOpd.next_visit || [],
      };
      navigate(`/opd-prescription/${id}?print=true`, {
        state: { preloadedOpd: mergedOpd }
      });
    } catch (error) {
      console.error("Error saving before print:", error);
      alert("Failed to save changes before printing. Please try again.");
    } finally {
      setPrintLoading(false);
    }
  };

  const handleSaveAndPrintRef = useRef(handleSaveAndPrint);
  useEffect(() => {
    handleSaveAndPrintRef.current = handleSaveAndPrint;
  });

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Intercept Ctrl+P or Cmd+P to trigger Save & Print directly
      if ((e.ctrlKey || e.metaKey) && (e.key === "p" || e.key === "P")) {
        e.preventDefault();
        e.stopPropagation();
        if (handleSaveAndPrintRef.current) {
          handleSaveAndPrintRef.current();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return formatDateTime(dateString);
  };

  if (!opd) return null;

  return (
    <>
      {/* BILLING INFORMATION */}
      <div className="pb-0.5 pt-1 border-t border-gray-100">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">
            Billing Information
          </h3>

          <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-2">
            {/* SERVICE NAME */}
            <div className="relative flex-[2] min-w-[140px]">
              <input
                type="text"
                placeholder="Service name"
                value={form.newServiceName}
                onChange={(e) => {
                  handleChange("newServiceName", e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => form.newServiceName && setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddService();
                  }
                }}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />

              {/* Suggestions */}
              {showSuggestions && filteredServices.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg">
                  {filteredServices.map((s) => (
                    <div
                      key={s.id}
                      onMouseDown={() => {
                        handleChange("newServiceName", s.service_name);
                        handleChange("newServiceCharge", s.service_price.toString());
                        setShowSuggestions(false);
                      }}
                      className="flex cursor-pointer items-center justify-between border-b border-gray-100 px-2.5 py-1.5 text-xs last:border-0 hover:bg-blue-50"
                    >
                      <span className="font-semibold text-gray-800">{s.service_name}</span>
                      <span className="font-bold text-blue-600">₹{s.service_price}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PRICE */}
            <div className="w-20 min-w-[70px]">
              <input
                type="text"
                placeholder="Price (₹)"
                value={form.newServiceCharge}
                onChange={(e) => handleChange("newServiceCharge", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddService();
                  }
                }}
                className="w-full px-2.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs transition-colors"
              />
            </div>

            {/* PAYMENT MODE */}
            <div className="w-24 min-w-[85px]">
              <select
                value={form.payment_mode}
                onChange={(e) => handleChange("payment_mode", e.target.value)}
                className="w-full px-1.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs bg-white transition-colors"
              >
                <option value="">Mode</option>
                {paymentModeOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* PAYMENT STATUS */}
            <div className="w-28 min-w-[95px]">
              <select
                value={form.is_received}
                onChange={(e) => handleChange("is_received", parseInt(e.target.value))}
                className="w-full px-1.5 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-xs bg-white transition-colors"
              >
                {receivedOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* TOTAL */}
            <div className="flex items-center h-7 px-2.5 rounded-md border border-green-200 bg-green-50 text-xs font-bold text-green-700 whitespace-nowrap">
              Total: ₹{Number(form.total_amount || 0).toLocaleString("en-IN")}
            </div>

            {/* ADD SERVICE BUTTON */}
            <button
              type="button"
              onClick={handleAddService}
              style={{ backgroundColor: "rgb(1, 65, 162)" }}
              className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
              title="Add Service"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        {/* SELECTED SERVICES */}
        {selectedServicesData.length > 0 && (
          <div className="ml-0 sm:ml-[142px] mt-1.5 flex flex-wrap gap-1.5">
            {selectedServicesData.map((service) => (
              <div
                key={service.id}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-blue-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px]">{service.service_name}</span>
                <span className="font-bold text-blue-700 text-[11px]">₹{service.service_price}</span>
                <button
                  type="button"
                  onClick={() => removeService(service.id)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors shrink-0 ml-0.5"
                  title="Remove Service"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER ACTIONS - Fixed at bottom, respecting sidebar */}
      <div className="fixed bottom-0 left-0 right-0 z-[9999] py-2 px-4 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] md:ml-40">
        <div className="max-w-7xl mx-auto flex justify-end gap-3 px-4">
          <button
            onClick={handleSaveAndPrint}
            disabled={printLoading}
            data-print-btn="true"
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[13px] transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 active:scale-[0.98] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            {printLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div> : <Printer size={16} />}
            Save & Print
          </button>
          <button onClick={() => navigate("/opd")} className="px-6 py-2 rounded-xl border border-black bg-white hover:bg-gray-50 text-gray-600 font-bold text-[13px] transition-all flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-gray-500/10">
            <X size={16} /> Cancel
          </button>
          <button onClick={handleSave} disabled={loading} className="px-8 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[13px] transition-all flex items-center gap-2 shadow-lg shadow-blue-100 disabled:opacity-50 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div> : <Check size={16} />}
            Save Changes
          </button>
        </div>
      </div>
    </>
  );
}