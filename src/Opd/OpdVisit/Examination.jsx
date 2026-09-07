// components/opd/ExaminationForm.jsx
import React, { useRef } from 'react';
import { Controller } from 'react-hook-form';

const ExaminationForm = ({ control }) => {
  const inputRefs = useRef([]);

  const fields = [
    { name: 'examination.RS', label: 'RS', placeholder: 'BL CLEAR', defaultValue: 'BL CLEAR' },
    { name: 'examination.CVS', label: 'CVS', placeholder: 'S1 S2+', defaultValue: 'S1 S2+' },
    { name: 'examination.CNS', label: 'CNS', placeholder: 'CONSCIOUS', defaultValue: 'CONSCIOUS' },
    { name: 'examination.PA', label: 'PA', placeholder: 'SOFT NON TENDER', defaultValue: 'SOFT NON TENDER' },
    { name: 'examination.Others', label: 'Others', placeholder: 'Additional notes', defaultValue: '' },
  ];

  // Handle Enter key press - move to next field
  const handleKeyPress = (e, currentIndex) => {
    if (e.key === 'Enter') {
      e.preventDefault();

      // Find next input field
      const nextIndex = currentIndex + 1;
      if (nextIndex < inputRefs.current.length) {
        inputRefs.current[nextIndex]?.focus();
      } else {
        // If it's the last field, blur to exit
        e.target.blur();
      }
    }
  };

  return (
    <div className="border-b pb-4">
      {/* All fields in one row - Inline title + fields */}
      <div className="flex items-start gap-4">
        <h3 className="text-sm font-semibold text-gray-700 whitespace-nowrap pt-2 min-w-[140px]">Examination</h3>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-3">
        {fields.map((field, index) => (
          <div key={field.name}>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-tight mb-1">
              {field.label}
            </label>
            <Controller
              name={field.name}
              control={control}
              defaultValue={field.defaultValue}
              render={({ field: controllerField }) => (
                <input
                  {...controllerField}
                  ref={el => inputRefs.current[index] = el}
                  type="text"
                  className="w-full px-3 py-1.5 border border-gray-300 focus:border-gray-400 focus:outline-none rounded-md text-sm font-semibold transition-colors"
                  placeholder={field.placeholder}
                  onKeyDown={(e) => handleKeyPress(e, index)}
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

export default ExaminationForm;