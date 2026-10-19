import React from 'react';
import AutocompleteInput from "../AutocompleteInput";
import { Plus, Trash2 } from "lucide-react";

const InvestigationSection = ({
  investigationInput,
  setInvestigationInput,
  opinions,
  formData,
  handleAddInvestigation,
  handleRemoveItem
}) => {
  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Investigation</h4>
        <div className="flex-1 flex gap-2 items-center">
          <div className="flex-1">
            <AutocompleteInput
              value={investigationInput}
              onChange={(value) => {
                if (value && typeof value === "object") {
                  setInvestigationInput(value);
                } else {
                  setInvestigationInput({ id: "", name: value || "" });
                }
              }}
              onEnter={handleAddInvestigation}
              onCreateNew={(newVal) => {
                setInvestigationInput({ id: "", name: newVal });
                handleAddInvestigation();
              }}
              suggestions={opinions}
              label=""
              placeholder="Type investigation or select from list"
            />
          </div>
          <button
            type="button"
            onClick={handleAddInvestigation}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Investigation"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {formData.investigations && formData.investigations.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {formData.investigations.map((item, index) => (
            <div
              key={index}
              className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
            >
              <span className="font-bold text-blue-950 text-[11px]">{item}</span>
              <button
                type="button"
                onClick={() => handleRemoveItem('investigations', index)}
                className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                title="Remove investigation"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default InvestigationSection;
