// components/opd/VitalsForm.jsx
import React, { useRef } from 'react';
import { Controller } from 'react-hook-form';

const VitalsForm = ({ control, onSubmit }) => {
  const inputRefs = useRef([]);

  const vitalFields = [
    { name: 'vitals.BP', label: 'BP (mmHg)', placeholder: '120/80' },
    { name: 'vitals.PR', label: 'PR (bpm)', placeholder: '89'},
    { name: 'vitals.SPO', label: 'SPO₂ (%)', placeholder: '98' },
    { name: 'vitals.Sugar', label: 'Blood Sugar', placeholder: 'F: 98' },
    { name: 'vitals.Temp', label: 'Temperature', placeholder: '98.6F' },
    { name: 'vitals.Weight', label: 'Weight', placeholder: '57kg' },
  ];

  // Handle key press (Tab for BP slash auto-append, Enter for navigation)
  const handleKeyPress = (e, currentIndex, controllerField, fieldName) => {
    if (fieldName === 'vitals.BP') {
      if (e.key === 'Tab' && !e.shiftKey) {
        const val = e.target.value || (controllerField.value != null ? String(controllerField.value) : '');
        if (val.trim() && !val.includes('/')) {
          e.preventDefault();
          const newVal = val + '/';
          controllerField.onChange(newVal);
          requestAnimationFrame(() => {
            const inputEl = inputRefs.current[currentIndex];
            if (inputEl) {
              inputEl.focus();
              inputEl.setSelectionRange(newVal.length, newVal.length);
            }
          });
          return;
        }
      }
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (currentIndex === vitalFields.length - 1) {
        // If it's the last field, trigger form submission
        if (onSubmit) {
          onSubmit();
        }
      } else {
        // Move to next field
        const nextIndex = currentIndex + 1;
        inputRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Vitals</h3>
      
        <div className="flex-1 grid grid-cols-6 gap-2">
        {vitalFields.map((field, index) => (
          <div key={field.name}>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-tight mb-0.5">
              {field.label}
            </label>
            <Controller
              name={field.name}
              control={control}
              render={({ field: controllerField }) => (
                <input
                  {...controllerField}
                  ref={el => {
                    controllerField.ref(el);
                    inputRefs.current[index] = el;
                  }}
                  type={field.type || 'text'}
                  className="w-full px-2 py-1 border border-gray-300 focus:border-gray-400 focus:outline-none rounded text-xs font-bold text-blue-700 bg-blue-50/30 transition-colors"
                  placeholder={field.placeholder}
                  onKeyDown={(e) => handleKeyPress(e, index, controllerField, field.name)}
                />
              )}
            />
          </div>
        ))}
      </div>
      </div>
    </div>
  );
};

export default VitalsForm;