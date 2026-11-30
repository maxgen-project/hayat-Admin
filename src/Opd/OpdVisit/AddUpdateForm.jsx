import React, { useEffect, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Save, Printer } from 'lucide-react';

import ChiefComplaintsForm from './ChiefComplaint';
import VitalsForm from './Vital';
import ExaminationForm from './Examination';
import DiagnosisForm from './Diagnosis';
import MedicationsForm from './Medicine';

import HistoryForm from './History';
import AdviceForm from './AdviceNote';
import DietForm from './DietNextVisit';
import ServiceSection from './ServiceSection';

/* =========================
   HELPERS
========================= */

const normalizeId = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value.id ?? value.opinion_id ?? value.opinion_details_data?.id ?? value.opinion_details_data ?? null;
  const num = Number(value);
  return isNaN(num) ? null : num;
};

const normalizeInitialData = (data) => {
  if (!data) return {};

  return {
    opd_data: data.opd_data,

    chief_complaints: (data.chief_complaints || []).map(c => ({
      complaints_data: normalizeId(c.complaints_data),
      complaint_name: c.complaint_name || c.complaints_data?.name || '',
    })),

    // 🔹 Only include vitals if it actually exists — otherwise let VitalsForm's
    // own per-field defaultValue apply instead of forcing empty strings here.
    ...(data.vitals ? { vitals: data.vitals } : {}),

    // 🔹 Same for examination — don't force empty strings, let ExaminationForm's
    // per-field defaultValue ("BL CLEAR", "S1 S2+", etc.) apply.
    ...(data.examination ? { examination: data.examination } : {}),

    given_medicine: (data.given_medicine || []).map(m => ({
      medicine_data: normalizeId(m.medicine_data),
      name: m.name || m.medicine_name || m.medicine_data?.medicine_name || m.medicine_data?.name || '',
      quantity: m.quantity || 1,
      doses: m.doses || '',
      intake_type: m.intake_type || 'After Meal',
    })),

    diagnosis_detail: (data.diagnosis_detail || []).map(d => ({
      diagnosis_data: normalizeId(d.diagnosis_data),
      name: d.name || d.diagnosis_name || d.diagnosis_data?.diagnosis_name || d.diagnosis_data?.name || '',
    })),

    adviced: (data.adviced || []).map(a => ({
      opinion_details_data: normalizeId(a.opinion_details_data),
      opinion_name: a.opinion_name || a.opinion_details_data?.opinion_name || a.name || '',
    })),

    Note: (data.Note || []).map(n => ({
      opinion_details_data: normalizeId(n.opinion_details_data),
      opinion_name: n.opinion_name || n.opinion_details_data?.opinion_name || n.name || '',
    })),

    past_history: (data.past_history || []).map(p => ({
      past_history_data: normalizeId(p.past_history_data),
      name: p.name || p.past_history_data?.name || '',
    })),

    suggested_diet: (data.suggested_diet || [])
      .map(d => normalizeId(d))
      .filter(Boolean),

    nextVisit: data.nextVisit || [],
  };
};

/* =========================
   COMPONENT
========================= */

const OpdVisitForm = ({
  initialData = null,
  opdId = null,
  patientName = null,
  isEdit = false,
  onSubmit,
  loading = false,
}) => {
  const dietRef = useRef(null);
  const adviceRef = useRef(null);
  const [selectedServices, setSelectedServices] = useState([]);
  const [paymentMode, setPaymentMode] = useState(initialData?.payment_mode || "Cash");

  const normalizedData = normalizeInitialData(initialData);

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    watch,
    formState: { errors }
  } = useForm({
    defaultValues: normalizedData,
  });

  // 🔹 Update form when initialData changes (for async loading in AddVisit)
  useEffect(() => {
    if (initialData) {
      reset(normalizeInitialData(initialData));
      if (initialData.payment_mode) {
        setPaymentMode(initialData.payment_mode);
      }
      if (initialData.service_id && Array.isArray(initialData.service_id)) {
        setSelectedServices(
          initialData.service_id
            .filter((s) => typeof s === "object" && s !== null)
            .map((s) => ({
              id: s.id,
              service_name: s.service_name || s.name || "",
              service_price: parseFloat(s.service_price || s.price || 0),
              total: parseFloat(s.total || s.service_price || s.price || 0),
            }))
        );
      }
    }
  }, [initialData, reset]);

  useEffect(() => {
    if (opdId) {
      setValue('opd_data', opdId);
    }
  }, [opdId, setValue]);

  /* =========================
     SUBMIT
  ========================= */

  const onSubmitForm = async (data) => {
    if (adviceRef.current?.flushPending) {
      try {
        await adviceRef.current.flushPending();
      } catch (e) {
        console.error("Error flushing pending advice/notes:", e);
      }
    }
    if (dietRef.current?.flushPending) {
      try {
        await dietRef.current.flushPending();
      } catch (e) {
        console.error("Error flushing pending diet/advice:", e);
      }
    }

    const currentAdviced = getValues('adviced') || data.adviced || [];
    const currentNotes = getValues('Note') || data.Note || [];
    const currentDiet = getValues('suggested_diet') || data.suggested_diet || [];
    const currentNextVisit = getValues('nextVisit') || data.nextVisit || [];

    const payload = {
      opd_data: Number(data.opd_data),

      chief_complaints: (data.chief_complaints || []).map(cc => ({
        complaints_data: Number(cc.complaints_data),
      })),

      vitals: {
        BP: data.vitals?.BP || '',
        PR: Number(data.vitals?.PR) || null,
        SPO: Number(data.vitals?.SPO) || null,
        Sugar: data.vitals?.Sugar || '',
        Weight: data.vitals?.Weight || '',
        Temp: data.vitals?.Temp || '',
      },

      examination: data.examination,

      given_medicine: (data.given_medicine || []).map(m => ({
        medicine_data: Number(m.medicine_data),
        quantity: Number(m.quantity),
        doses: m.doses,
        intake_type: m.intake_type,
      })),

      diagnosis_detail: (data.diagnosis_detail || []).map(d => ({
        diagnosis_data: Number(d.diagnosis_data),
      })),

      adviced: (currentAdviced || []).map(a => ({
        opinion_details_data: normalizeId(a.opinion_details_data) || normalizeId(a),
      })).filter(a => a.opinion_details_data),

      Note: (currentNotes || []).map(n => ({
        opinion_details_data: normalizeId(n.opinion_details_data) || normalizeId(n),
      })).filter(n => n.opinion_details_data),

      past_history: (data.past_history || []).map(p => ({
        past_history_data: Number(p.past_history_data),
      })),

      suggested_diet: (currentDiet || []).map(id => Number(id)).filter(Boolean),

      nextVisit: currentNextVisit,

      payment_mode: paymentMode,
      service_id: selectedServices.map((s) => Number(s.id)),
      amount_paid:
        selectedServices.reduce((acc, s) => acc + (s.total || s.service_price || 0), 0) || null,
      total_amount:
        selectedServices.reduce((acc, s) => acc + (s.total || s.service_price || 0), 0) || null,
    };

    onSubmit(payload);
  };

  /* =========================
     UI
  ========================= */

  return (
    <div className="max-w-5xl">
      <div className="bg-white rounded-lg shadow-sm border border-gray-300">


        <div className="p-2.5">
          <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-1.5">


            <Controller
              name="opd_data"
              control={control}
              rules={{ required: true }}
              render={({ field }) => <input type="hidden" {...field} />}
            />

            {/* SECTIONS */}
            <ChiefComplaintsForm control={control} watch={watch} setValue={setValue} />
            <VitalsForm control={control} />
            <ExaminationForm control={control} />
            <HistoryForm control={control} watch={watch} setValue={setValue} />
            <DiagnosisForm control={control} watch={watch} setValue={setValue} />

            <MedicationsForm control={control} watch={watch} setValue={setValue} />
            <AdviceForm ref={adviceRef} control={control} watch={watch} setValue={setValue} />
            <DietForm ref={dietRef} control={control} watch={watch} setValue={setValue} />

            {/* SERVICES */}
            <ServiceSection
              selectedServices={selectedServices}
              onChange={setSelectedServices}
              initialData={initialData}
              paymentMode={paymentMode}
              onPaymentModeChange={setPaymentMode}
            />

            {/* ERRORS */}
            {Object.keys(errors).length > 0 && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                <p className="font-bold mb-1">Please fix the following errors:</p>
                <ul className="list-disc pl-5">
                  {Object.entries(errors).map(([key, error]) => (
                    <li key={key}>{key}: {error.message || 'Required'}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* ACTIONS */}
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => window.history.back()}
                className="px-4 py-2 border rounded-md"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                data-print-btn="true"
                style={{ backgroundColor: "rgb(1, 65, 162)" }}
                className="px-4 py-2 text-white rounded-md flex items-center shadow-lg hover:opacity-90 transition-all active:scale-95"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full mr-2"></div>
                ) : (
                  <Printer className="w-4 h-4 mr-2" />
                )}
                {loading ? 'Saving...' : 'Save and Print'}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default OpdVisitForm;