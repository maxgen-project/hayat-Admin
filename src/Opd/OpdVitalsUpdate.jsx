import { useState, useEffect, useRef } from "react";

export default function OpdVitalsUpdate({ id, data, onUpdate }) {
  const [vitals, setVitals] = useState({
    BP: "",
    PR: "",
    SPO: "",
    Sugar: "",
    Weight: "",
    Temp: "",
  });

  // Sync local state with prop data
  useEffect(() => {
    if (data) {
      setVitals({
        BP: data.BP || "",
        PR: data.PR || "",
        SPO: data.SPO || "",
        Sugar: data.Sugar || "",
        Weight: data.Weight || "",
        Temp: data.Temp || "",
      });
    }
  }, [data]);

  // Refs for input fields
  const bpRef = useRef(null);
  const prRef = useRef(null);
  const spoRef = useRef(null);
  const sugarRef = useRef(null);
  const weightRef = useRef(null);
  const tempRef = useRef(null);

  const handleInputChange = (field, value) => {
    const updatedVitals = { ...vitals, [field]: value };
    setVitals(updatedVitals);
    onUpdate(updatedVitals);
  };

  const handleKeyDown = (e, nextField) => {
    if (e.key === "Enter") {
      e.preventDefault();
      switch (nextField) {
        case "pr":
          prRef.current?.focus();
          break;
        case "spo":
          spoRef.current?.focus();
          break;
        case "sugar":
          sugarRef.current?.focus();
          break;
        case "weight":
          weightRef.current?.focus();
          break;
        case "temp":
          tempRef.current?.focus();
          break;
        default:
          bpRef.current?.focus();
      }
    }
  };

  const handleBPKeyDown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      if (!vitals.BP.includes("/")) {
        e.preventDefault();
        const updated = vitals.BP + "/";
        setVitals({ ...vitals, BP: updated });
        onUpdate({ ...vitals, BP: updated });
        // stay in the BP field so user can type the diastolic value
        bpRef.current?.focus();
      }
      // if '/' already present, let Tab move focus normally
    } else if (e.key === "Enter") {
      e.preventDefault();
      prRef.current?.focus();
    }
  };

  return (
    <div className="w-full px-6">
      {/* Vitals Header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-gray-800">
          Vitals
        </h2>
      </div>

      {/* All Vitals - Single Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">

        {/* BP */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            BP <span className="font-normal text-gray-400">(mmHg)</span>
          </label>

          <input
            ref={bpRef}
            type="text"
            placeholder="120/80"
            value={vitals.BP}
            onChange={(e) => handleInputChange("BP", e.target.value)}
            onKeyDown={handleBPKeyDown}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        {/* PR */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            PR <span className="font-normal text-gray-400">(bpm)</span>
          </label>

          <input
            ref={prRef}
            type="text"
            placeholder="80"
            value={vitals.PR}
            onChange={(e) => handleInputChange("PR", e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, "spo")}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        {/* SPO2 */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            SPO₂ <span className="font-normal text-gray-400">(%)</span>
          </label>

          <input
            ref={spoRef}
            type="text"
            placeholder="98"
            value={vitals.SPO}
            onChange={(e) => handleInputChange("SPO", e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, "sugar")}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        {/* Blood Sugar */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Blood Sugar
          </label>

          <input
            ref={sugarRef}
            type="text"
            placeholder="R:110"
            value={vitals.Sugar}
            onChange={(e) => handleInputChange("Sugar", e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, "temp")}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        {/* Temperature */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Temperature
          </label>

          <input
            ref={tempRef}
            type="text"
            placeholder="98"
            value={vitals.Temp}
            onChange={(e) => handleInputChange("Temp", e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, "weight")}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

        {/* Weight */}
        <div className="min-w-0">
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Weight <span className="font-normal text-gray-400">(kg)</span>
          </label>

          <input
            ref={weightRef}
            type="text"
            placeholder="72"
            value={vitals.Weight}
            onChange={(e) => handleInputChange("Weight", e.target.value)}
            className="w-full h-10 px-3 border border-gray-300 rounded-lg text-sm font-bold text-blue-700 bg-blue-50/30 outline-none transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
          />
        </div>

      </div>
    </div>
  );
}