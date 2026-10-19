import React from 'react';
import AutocompleteInput from "../AutocompleteInput";
import { Plus, Trash2 } from "lucide-react";

const ClinicalNotesSection = ({
  clinicalNoteInput,
  setClinicalNoteInput,
  opinions,
  formData,
  handleAddClinicalNote,
  handleRemoveItem
}) => {
  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Clinical Notes</h4>
        <div className="flex-1 flex gap-2 items-center">
          <div className="flex-1">
            <AutocompleteInput
              value={clinicalNoteInput}
              onChange={(value) => {
                if (value && typeof value === "object") {
                  setClinicalNoteInput(value);
                } else {
                  setClinicalNoteInput({ id: "", name: value || "" });
                }
              }}
              onEnter={handleAddClinicalNote}
              onCreateNew={(newVal) => {
                setClinicalNoteInput({ id: "", name: newVal });
                handleAddClinicalNote();
              }}
              suggestions={opinions}
              label=""
              placeholder="Type clinical note or select from list"
            />
          </div>
          <button
            type="button"
            onClick={handleAddClinicalNote}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Clinical Note"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {formData.clinical_notes && formData.clinical_notes.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {formData.clinical_notes.map((item, index) => {
            const opId = item.opinion_data?.id || item.opinion_data;
            const note = opinions.find(o => Number(o.id) === Number(opId));
            const name = item.name || note?.name || note?.opinion_name || `Clinical Note ID: ${opId}`;

            return (
              <div
                key={index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px]">{name}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveItem('clinical_notes', index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                  title="Remove clinical note"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ClinicalNotesSection;