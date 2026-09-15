import { useState, useEffect, useMemo } from "react";
import { X, Check, Trash2, Printer } from "lucide-react";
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
    await updateOpd(id, payload);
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

  // 🔹 NEW: Save first, then go to the print page — so newly added
  // data (medicines, vitals, etc.) is included in the printed prescription.
  const handleSaveAndPrint = async () => {
    try {
      setPrintLoading(true);
      await saveOpdData();
      navigate(`/opd-prescription/${id}`);
    } catch (error) {
      console.error("Error saving before print:", error);
      alert("Failed to save changes before printing. Please try again.");
    } finally {
      setPrintLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  if (!opd) return null;

  return (
    <div className="w-full px-4 py-1 pb-24">
      <div className="">
        {/* BILLING INFORMATION */}
        <div className="border-b border-gray-100 py-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">

            {/* Section Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-800">
                  Billing Information
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Services & payment details
                </p>
              </div>

              <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {form.service_ids.length} Service
                {form.service_ids.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* MAIN BILLING ROW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">

              {/* SERVICE NAME */}
              <div className="relative lg:col-span-3">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Service Name
                </label>

                <div className="relative">
                  <input
                    type="text"
                    value={form.newServiceName}
                    onChange={(e) => {
                      handleChange("newServiceName", e.target.value);
                      setShowSuggestions(true);
                    }}
                    className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                  />

                  {/* Suggestions */}
                  {showSuggestions && filteredServices.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl">
                      <div className="max-h-48 overflow-y-auto">
                        {filteredServices.map((s) => (
                          <div
                            key={s.id}
                            onClick={() => {
                              handleChange("newServiceName", s.service_name);
                              handleChange(
                                "newServiceCharge",
                                s.service_price.toString()
                              );
                              setShowSuggestions(false);
                            }}
                            className="flex cursor-pointer items-center justify-between border-b border-gray-100 px-3 py-2.5 last:border-0 hover:bg-blue-50"
                          >
                            <span className="text-sm font-semibold text-gray-800">
                              {s.service_name}
                            </span>

                            <span className="text-xs font-bold text-blue-600">
                              ₹{s.service_price}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* PRICE */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Price (₹)
                </label>

                <input
                  type="text"
                  value={form.newServiceCharge}
                  onChange={(e) =>
                    handleChange("newServiceCharge", e.target.value)
                  }
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>



              {/* PAYMENT MODE */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Payment Mode
                </label>

                <select
                  value={form.payment_mode}
                  onChange={(e) =>
                    handleChange("payment_mode", e.target.value)
                  }
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                >
                  <option value="">Select</option>

                  {paymentModeOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* STATUS */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Payment Status
                </label>

                <select
                  value={form.is_received}
                  onChange={(e) =>
                    handleChange("is_received", parseInt(e.target.value))
                  }
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-800 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                >
                  {receivedOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* TOTAL */}
              <div className="lg:col-span-2 ">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Total
                </label>

                <div className="flex h-10 items-center justify-center rounded-lg border border-green-200 bg-green-50 px-2">
                  <span className="text-sm font-bold text-green-700">
                    ₹{Number(form.total_amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
              {/* ADD SERVICE */}
              <div className="lg:col-span-1">
                <button
                  onClick={handleAddService}
                  className="flex h-10 w-full items-center justify-center rounded-lg bg-blue-600 px-3 text-xl font-semibold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-[0.98]  focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  +
                </button>
              </div>
            </div>

            {/* SELECTED SERVICES */}
            {selectedServicesData.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-gray-500">
                  Selected Services
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedServicesData.map((service) => (
                    <div
                      key={service.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 transition-colors hover:bg-blue-100"
                    >
                      <span className="text-xs font-semibold text-blue-800">
                        {service.service_name}
                      </span>

                      <span className="text-xs font-bold text-blue-600">
                        ₹{service.service_price}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeService(service.id)}
                        className="ml-0.5 rounded-full p-0.5 text-red-500 transition-colors hover:bg-red-100 hover:text-red-700"
                        title="Remove Service"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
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
      </div>
    </div>
  );
}