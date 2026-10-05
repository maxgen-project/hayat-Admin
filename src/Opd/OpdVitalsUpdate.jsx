import { useState, useEffect, useRef } from "react";
import { Activity } from "lucide-react";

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
        case "pr": prRef.current?.focus(); break;
        case "spo": spoRef.current?.focus(); break;
        case "sugar": sugarRef.current?.focus(); break;
        case "weight": weightRef.current?.focus(); break;
        case "temp": tempRef.current?.focus(); break;
        default: bpRef.current?.focus();
      }
    }
  };

  const handleBPKeyDown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      const bpVal = vitals.BP ? String(vitals.BP) : "";
      if (bpVal.trim() && !bpVal.includes("/")) {
        e.preventDefault();
        const updated = bpVal + "/";
        setVitals({ ...vitals, BP: updated });
        onUpdate({ ...vitals, BP: updated });
        requestAnimationFrame(() => {
          if (bpRef.current) {
            bpRef.current.focus();
            bpRef.current.setSelectionRange(updated.length, updated.length);
          }
        });
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      prRef.current?.focus();
    }
  };

  const vitalFields = [
    { label: "BP", unit: "mmHg", ref: bpRef, field: "BP", placeholder: "120/80", onKeyDown: handleBPKeyDown },
    { label: "PR", unit: "bpm", ref: prRef, field: "PR", placeholder: "80", onKeyDown: (e) => handleKeyDown(e, "spo") },
    { label: "SPO₂", unit: "%", ref: spoRef, field: "SPO", placeholder: "98", onKeyDown: (e) => handleKeyDown(e, "sugar") },
    { label: "Sugar", unit: "", ref: sugarRef, field: "Sugar", placeholder: "R:110", onKeyDown: (e) => handleKeyDown(e, "temp") },
    { label: "Temp", unit: "", ref: tempRef, field: "Temp", placeholder: "98", onKeyDown: (e) => handleKeyDown(e, "weight") },
    { label: "Weight", unit: "kg", ref: weightRef, field: "Weight", placeholder: "72", onKeyDown: undefined },
  ];

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Vitals</h3>

        <div className="flex-1 grid grid-cols-6 gap-2">
          {vitalFields.map(({ label, unit, ref: fieldRef, field, placeholder, onKeyDown: kd }) => (
            <div key={field}>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-tight mb-0.5">
                {label}{unit ? ` (${unit})` : ''}
              </label>
              <input
                ref={fieldRef}
                type="text"
                placeholder={placeholder}
                value={vitals[field]}
                onChange={(e) => handleInputChange(field, e.target.value)}
                onKeyDown={kd}
                className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs font-bold text-blue-700 bg-blue-50/30 transition-colors"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}