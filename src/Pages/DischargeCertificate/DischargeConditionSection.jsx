import React from 'react';

const DischargeConditionSection = ({ formData, setFormData }) => {
  const fields = ['GC', 'BP', 'PR', 'RSB/L', 'CVS', 'CNS'];

  return (
    <div className="bg-gray-50/70 rounded-md p-2.5 border border-gray-200 mb-1">
      <h4 className="text-xs font-bold text-gray-700 mb-2">Discharge Condition</h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {fields.map((field) => (
          <div key={field}>
            <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">
              {field}
            </label>
            <input
              type="text"
              value={formData.discharge_condition[field] || ''}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                discharge_condition: { ...prev.discharge_condition, [field]: e.target.value }
              }))}
              className="w-full px-2 py-1 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
              placeholder={`Enter ${field}`}
            />
          </div>
        ))}
        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-0.5">
            Date
          </label>
          <input
            type="date"
            value={formData.discharge_condition.date_time || ''}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              discharge_condition: { ...prev.discharge_condition, date_time: e.target.value }
            }))}
            className="w-full px-2 py-1 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-gray-400 bg-white transition-colors"
          />
        </div>
      </div>
    </div>
  );
};

export default DischargeConditionSection;