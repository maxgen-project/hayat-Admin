import { useEffect, useState, useRef } from "react";
import { Stethoscope } from "lucide-react";
import { getOpdById, updateOpd } from "../services/opd.services";

export default function OpdExaminationUpdate({ id, data, onUpdate }) {
  const [examination, setExamination] = useState({
    RS: "BL Clear",
    CVS: "S1 S2+",
    CNS: "Conscious",
    PA: "Soft non tender",
    opinion: "",
  });

  useEffect(() => {
    if (data && typeof data === "object") {
      setExamination(prev => ({
        RS: data.RS || prev.RS,
        CVS: data.CVS || prev.CVS,
        CNS: data.CNS || prev.CNS,
        PA: data.PA || prev.PA,
        opinion: data.opinion || prev.opinion,
      }));
    }
  }, [data]);

  const rsRef = useRef(null);
  const cvsRef = useRef(null);
  const paRef = useRef(null);
  const cnsRef = useRef(null);
  const opinionRef = useRef(null);

  const handleInputChange = (key, value) => {
    const updated = { ...examination, [key]: value };
    setExamination(updated);
    if (onUpdate) {
      onUpdate(updated);
    }
  };

  const handleKeyDown = (e, nextField) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      switch (nextField) {
        case 'cvs': cvsRef.current?.focus(); break;
        case 'pa': paRef.current?.focus(); break;
        case 'cns': cnsRef.current?.focus(); break;
        case 'opinion': opinionRef.current?.focus(); break;
        default: rsRef.current?.focus();
      }
    }
  };

  const placeholders = {
    RS: "e.g. BL CLEAR",
    CVS: "e.g. S1 S2+",
    PA: "e.g. Soft, Non-tender",
    CNS: "e.g. Conscious",
    opinion: "Clinical Opinion"
  };

  const fields = [
    { key: "RS", ref: rsRef, next: "cvs" },
    { key: "CVS", ref: cvsRef, next: "cns" },
    { key: "CNS", ref: cnsRef, next: "pa" },
    { key: "PA", ref: paRef, next: "opinion" },
    { key: "opinion", label: "Opinion", ref: opinionRef, next: "rs" },
  ];

  return (
    <div className="pb-0.5">
      {/* All fields in one row - Inline title + fields */}
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Examination</h3>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-2">
          {fields.map(({ key, label, ref: fieldRef, next }, idx) => (
            <div key={key}>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-tight mb-0.5">
                {label || key}
              </label>
              <input
                ref={fieldRef}
                type="text"
                value={examination[key] || ""}
                onChange={(e) => handleInputChange(key, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, next)}
                placeholder={placeholders[key]}
                autoFocus={idx === 0}
                className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-[11px] font-semibold transition-colors"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}