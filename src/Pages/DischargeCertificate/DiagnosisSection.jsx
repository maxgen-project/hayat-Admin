import React from 'react';
import AutocompleteInput from "../AutocompleteInput";
import { Plus, Trash2 } from "lucide-react";

const DiagnosisSection = ({
  diagnosisInput,
  setDiagnosisInput,
  diagnoses,
  formData,
  handleAddDiagnosis,
  handleRemoveItem,
  handleCreateNewDiagnosis,
  handleDeleteDiagnosisSuggestion
}) => {
  return (
    <div className="pb-0.5">
      <div className="flex items-center gap-3">
        <h4 className="text-xs font-bold text-gray-700 whitespace-nowrap min-w-[130px]">Diagnosis</h4>
        <div className="flex-1 flex gap-2 items-center">
          <div className="flex-1">
            <AutocompleteInput
              value={diagnosisInput?.name || diagnosisInput?.diagnosis_name || ''}
              onChange={(value) => {
                if (value && typeof value === 'object') {
                  setDiagnosisInput(value);
                } else {
                  setDiagnosisInput({ id: '', name: value || '' });
                }
              }}
              onEnter={() => handleAddDiagnosis()}
              onCreateNew={async (newVal) => {
                if (handleCreateNewDiagnosis) {
                  try {
                    const created = await handleCreateNewDiagnosis(newVal);
                    const item = (typeof created === 'object' && created !== null)
                      ? created
                      : { id: created, name: newVal, diagnosis_name: newVal, label: newVal };
                    setDiagnosisInput(item);
                    return item;
                  } catch (e) {
                    console.error("Failed to create diagnosis:", e);
                  }
                } else {
                  setDiagnosisInput({ id: '', name: newVal });
                  handleAddDiagnosis(newVal);
                }
              }}
              onDeleteSuggestion={handleDeleteDiagnosisSuggestion}
              suggestions={diagnoses}
              label=""
              placeholder="Type diagnosis or select from list"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAddDiagnosis()}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="text-white rounded-md w-7 h-7 hover:opacity-90 font-medium flex items-center justify-center flex-shrink-0 transition-colors"
            title="Add Diagnosis"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {formData.diagnosis && formData.diagnosis.length > 0 && (
        <div className="ml-[142px] mt-1 flex flex-wrap gap-2">
          {formData.diagnosis.map((item, index) => {
            const diagId = item.diagnosis_data?.id || item.diagnosis_data;
            const diagnosis = diagnoses.find(d => Number(d.id) === Number(diagId));
            const name = item.name || diagnosis?.name || diagnosis?.diagnosis_name || `Diagnosis ID: ${diagId}`;

            return (
              <div
                key={index}
                className="inline-flex items-center gap-1.5 bg-blue-100 border border-gray-200 rounded-md px-2 py-0.5 shadow-2xs"
              >
                <span className="font-bold text-blue-950 text-[11px]">{name}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveItem('diagnosis', index)}
                  className="text-red-600 hover:text-red-800 hover:bg-red-200/80 rounded p-0.5 transition-colors ml-1 shrink-0"
                  title="Remove diagnosis"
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

export default DiagnosisSection;