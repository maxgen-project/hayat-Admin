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
    <div className="border-b pb-4 px-[24px]">
      <div className="flex items-start gap-4">
        <h3 className="text-lg font-bold text-gray-800 whitespace-nowrap pt-2 min-w-[140px]">
          Vitals
        </h3>

        <div className="flex-1 grid grid-cols-3 gap-x-6 gap-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              BP (mmHg)
            </label>
            <input
              ref={bpRef}
              type="text"
              placeholder="120/80"
              value={vitals.BP}
              onChange={(e) => handleInputChange("BP", e.target.value)}
              onKeyDown={handleBPKeyDown}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              PR (bpm)
            </label>
            <input
              ref={prRef}
              type="text"
              placeholder="80"
              value={vitals.PR}
              onChange={(e) => handleInputChange("PR", e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, "spo")}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              SPO₂ (%)
            </label>
            <input
              ref={spoRef}
              type="text"
              placeholder="98"
              value={vitals.SPO}
              onChange={(e) => handleInputChange("SPO", e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, "sugar")}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              Blood Sugar
            </label>
            <input
              ref={sugarRef}
              type="text"
              placeholder="R:110"
              value={vitals.Sugar}
              onChange={(e) => handleInputChange("Sugar", e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, "temp")}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              Temperature
            </label>
            <input
              ref={tempRef}
              type="text"
              placeholder="98"
              value={vitals.Temp}
              onChange={(e) => handleInputChange("Temp", e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, "weight")}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              Weight
            </label>
            <input
              ref={weightRef}
              type="text"
              placeholder="72"
              value={vitals.Weight}
              onChange={(e) => handleInputChange("Weight", e.target.value)}
              className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-base font-bold text-blue-700 bg-blue-50/30"
            />
          </div>
        </div>
      </div>
    </div>
  );
}