// components/opd/ServiceSection.jsx
import React, { useState, useEffect, useRef } from "react";
import { getServices, createService } from "../../services/service.services";

const ServiceSection = ({
  selectedServices = [],
  onChange,
  initialData = null,
  paymentMode = "Cash",
  onPaymentModeChange,
}) => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newService, setNewService] = useState({
    name: "",
    charge: "",
  });
  const [serviceSuggestions, setServiceSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeServiceSuggestionIndex, setActiveServiceSuggestionIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  /* ---------------- FETCH SERVICES ---------------- */
  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await getServices();
      const list = res?.data || res || [];
      setServices(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Services fetch error:", err);
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- PREFILL FROM INITIAL DATA (IF EDIT) ---------------- */
  useEffect(() => {
    if (initialData?.service_id && Array.isArray(initialData.service_id) && initialData.service_id.length > 0) {
      // If service_id already has full objects:
      if (typeof initialData.service_id[0] === "object" && initialData.service_id[0] !== null) {
        const formatted = initialData.service_id.map((s) => ({
          id: s.id,
          service_name: s.service_name || s.name || "",
          service_price: parseFloat(s.service_price || s.price || 0),
          total: parseFloat(s.total || s.service_price || s.price || 0),
        }));
        onChange?.(formatted);
      } else if (services.length > 0) {
        // If service_id has IDs: match with services list
        const matched = initialData.service_id
          .map((id) => services.find((s) => Number(s.id) === Number(id)))
          .filter(Boolean)
          .map((s) => ({
            ...s,
            total: parseFloat(s.service_price || 0),
          }));
        if (matched.length > 0) {
          onChange?.(matched);
        }
      }
    }
  }, [initialData, services]);

  /* ---------------- CLOSE ON OUTSIDE CLICK ---------------- */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        inputRef.current &&
        !inputRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- SERVICE HANDLERS ---------------- */
  const handleServiceNameChange = (e) => {
    const value = e.target.value;
    setNewService((prev) => ({ ...prev, name: value }));
    setActiveServiceSuggestionIndex(-1);

    if (value.trim() === "") {
      setServiceSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const filtered = services.filter((service) =>
      (service.service_name || "").toLowerCase().includes(value.toLowerCase())
    );
    setServiceSuggestions(filtered);
    setShowSuggestions(true);
  };

  const handleServiceNameKeyDown = (e) => {
    if (!showSuggestions || serviceSuggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveServiceSuggestionIndex((prev) =>
        prev < serviceSuggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveServiceSuggestionIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      if (
        activeServiceSuggestionIndex >= 0 &&
        activeServiceSuggestionIndex < serviceSuggestions.length
      ) {
        e.preventDefault();
        handleServiceSelect(serviceSuggestions[activeServiceSuggestionIndex]);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const handleServiceChargeChange = (e) => {
    const value = e.target.value;
    setNewService((prev) => ({ ...prev, charge: value }));
  };

  const handleServiceSelect = (service) => {
    setNewService({
      name: service.service_name,
      charge: (service.service_price ?? "").toString(),
    });
    setActiveServiceSuggestionIndex(-1);
    setShowSuggestions(false);
  };

  const handleAddService = async () => {
    if (!newService.name.trim()) {
      alert("Please enter service name");
      return;
    }

    const charge = parseFloat(newService.charge) || 0;

    try {
      // Check if service already exists
      const existingService = services.find(
        (s) =>
          (s.service_name || "").toLowerCase().trim() ===
          newService.name.toLowerCase().trim()
      );

      let serviceToAdd;

      if (existingService) {
        serviceToAdd = existingService;
      } else {
        // Create new service
        const serviceData = {
          service_name: newService.name.trim(),
          service_price: charge,
        };

        const createdServiceRes = await createService(serviceData);
        const createdService = createdServiceRes?.data || createdServiceRes;
        serviceToAdd = createdService;
        setServices((prev) => [...prev, createdService]);
      }

      // Add to selected services if not already added
      if (!selectedServices.find((s) => Number(s.id) === Number(serviceToAdd.id))) {
        const serviceWithAmount = {
          ...serviceToAdd,
          service_price: charge || serviceToAdd.service_price || 0,
          total: charge || serviceToAdd.service_price || 0,
        };
        const updated = [...selectedServices, serviceWithAmount];
        onChange?.(updated);

        // Reset form
        setNewService({
          name: "",
          charge: "",
        });

        if (!existingService) {
          alert("New service created and added!");
        }
      } else {
        alert("Service already added");
      }

      setShowSuggestions(false);
    } catch (err) {
      console.error("Failed to add service", err);
      alert("Failed to add service");
    }
  };

  const handleRemoveService = (serviceId) => {
    const updated = selectedServices.filter((s) => s.id !== serviceId);
    onChange?.(updated);
  };

  const calculateTotalAmount = () => {
    return selectedServices.reduce((total, service) => {
      return total + (service.total || service.service_price || 0);
    }, 0);
  };

  return (
    <div className="pt-2 border-t border-gray-200">
      {/* Services Input */}
      <div className="relative">
        <label className="block text-xs font-bold text-gray-700 mb-1.5">
          Services
        </label>
        <div className="flex gap-2 items-start">
          {/* Service Name Input with Suggestions */}
          <div className="flex-1 relative">
            <label className="text-[11px] font-medium text-gray-600 block mb-0.5">
              Service Name
            </label>
            <input
              ref={inputRef}
              type="text"
              value={newService.name}
              onChange={handleServiceNameChange}
              onKeyDown={handleServiceNameKeyDown}
              placeholder="Service name..."
              className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:border-gray-400"
            />
            {showSuggestions && serviceSuggestions.length > 0 && (
              <div
                ref={dropdownRef}
                className="absolute z-30 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
              >
                {serviceSuggestions.map((service, index) => (
                  <div
                    key={service.id || index}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleServiceSelect(service);
                    }}
                    onMouseEnter={() => setActiveServiceSuggestionIndex(index)}
                    className={`px-3 py-2 cursor-pointer border-b border-gray-100 last:border-b-0 ${
                      index === activeServiceSuggestionIndex
                        ? "bg-indigo-50 text-indigo-900 font-semibold"
                        : "hover:bg-gray-100"
                    }`}
                  >
                    <div className="font-medium text-xs">{service.service_name}</div>
                    <div className="text-[11px] text-gray-500">
                      Price: ₹{service.service_price}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Service Price Input */}
          <div className="w-36">
            <label className="text-[11px] font-medium text-gray-600 block mb-0.5">
              Service Price
            </label>
            <input
              type="number"
              value={newService.charge}
              onChange={handleServiceChargeChange}
              placeholder="Charge ₹"
              className="w-full px-2.5 py-1.5 border border-gray-300 rounded text-xs bg-gray-50 focus:outline-none focus:border-gray-400"
            />
          </div>

          {/* Add Service Button */}
          <div className="pt-[18px]">
            <button
              type="button"
              onClick={handleAddService}
              className="px-4 py-1.5 bg-blue-600 text-white rounded text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shadow-sm"
            >
              Add Service
            </button>
          </div>
        </div>
        <p className="text-[11px] text-gray-500 mt-1">
          Type service name (suggestions will appear) and enter charge
        </p>
      </div>

      {/* Selected Services Table */}
      {selectedServices.length > 0 && (
        <div className="pt-3 mt-2 border-t border-gray-200">
          <h3 className="text-xs font-bold text-gray-700 mb-2">
            Selected Services ({selectedServices.length})
          </h3>

          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">
                    Service Name
                  </th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-600">
                    Charge (₹)
                  </th>
                  <th className="px-4 py-2 text-right font-semibold text-gray-600">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {selectedServices.map((service) => (
                  <tr key={service.id}>
                    <td className="px-4 py-2 whitespace-nowrap font-medium text-gray-800">
                      {service.service_name}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-gray-700">
                      ₹{service.service_price}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveService(service.id)}
                        className="px-2.5 py-1 bg-red-100 text-red-700 rounded font-medium hover:bg-red-200 transition-colors text-[11px]"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total Amount & Payment Mode Display */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 bg-gray-50 border border-gray-200 px-3 py-2 rounded-lg">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-700">
                Payment Mode:
              </label>
              <select
                value={paymentMode}
                onChange={(e) => onPaymentModeChange?.(e.target.value)}
                className="px-2.5 py-1 text-xs border border-gray-300 rounded bg-white font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
              </select>
            </div>

            <div className="text-right">
              <span className="text-xs text-gray-600 mr-2 font-medium">Service Total:</span>
              <span className="text-sm font-bold text-blue-700">
                ₹{calculateTotalAmount().toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceSection;
