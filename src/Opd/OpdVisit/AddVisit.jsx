// pages/AddOpdVisit.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import OpdVisitForm from './AddUpdateForm';
import { createOpdVisit, getOpdById, updateOpd, opdVisitById } from '../../services/opd.services';

const AddOpdVisit = ({ opdId: opdIdProp, patientName: patientNameProp, prefillData: prefillDataProp }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [fetchingPatient, setFetchingPatient] = useState(true);
  const [patientName, setPatientName] = useState("");
  const [prefillData, setPrefillData] = useState(null);

  let { id } = useParams();
  const opdId = opdIdProp ?? id;

  const isEmbedded = opdIdProp != null;

  useEffect(() => {
    if (opdId) {
      fetchPatientInfo();
    } else {
      setFetchingPatient(false);
    }
  }, [opdId, location.state, isEmbedded, prefillDataProp, patientNameProp]);

  const fetchPatientInfo = async () => {
    try {
      setFetchingPatient(true);
      // 1. Fetch OPD record for patient name and baseline data
      const opdRes = await getOpdById(opdId);
      const opdData = Array.isArray(opdRes.data) ? opdRes.data[0] : (opdRes.data || opdRes);
      setPatientName(opdData?.patient_name || patientNameProp || "");

      // 2. Try to fetch existing visits to get the LATEST visit for prefilling
      let latestVisit = null;
      try {
        const visitRes = await opdVisitById(opdId);
        const visitsList = Array.isArray(visitRes.data) ? visitRes.data : (Array.isArray(visitRes) ? visitRes : []);
        if (visitsList.length > 0) {
          const sorted = [...visitsList].sort(
            (a, b) => new Date(b.datetime || b.created_at) - new Date(a.datetime || a.created_at)
          );
          latestVisit = sorted[0];
        }
      } catch (visitError) {
        console.warn('Could not fetch visit list for prefilling, using baseline OPD data:', visitError);
      }

      if (latestVisit) {
        // Prefill ONLY past history, diagnosis, and rx (given_medicine) from latest visit; keep rest blank for new visit
        setPrefillData({
          opd_data: parseInt(opdId),
          payment_mode: opdData?.payment_mode || "Cash",
          chief_complaints: [],
          vitals: {},
          examination: {},
          past_history: latestVisit.past_history || [],
          diagnosis_detail: latestVisit.diagnosis_detail || [],
          given_medicine: latestVisit.given_medicine || [],
          adviced: [],
          Note: [],
          suggested_diet: [],
          nextVisit: [],
        });
      } else {
        // Prefill ONLY past history, diagnosis, and rx (given_medicine) from baseline OPD data or empty; keep rest blank for new visit
        setPrefillData({
          opd_data: parseInt(opdId),
          payment_mode: opdData?.payment_mode || "Cash",
          chief_complaints: [],
          vitals: {},
          examination: {},
          past_history: opdData?.past_history || [],
          diagnosis_detail: opdData?.diagnosis_detail || [],
          given_medicine: opdData?.given_medicine || [],
          adviced: [],
          Note: [],
          suggested_diet: [],
          nextVisit: [],
        });
      }
    } catch (error) {
      console.error('Error fetching patient info:', error);
    } finally {
      setFetchingPatient(false);
    }
  };

  if (fetchingPatient) {
    return (
      <div className="flex items-center justify-center min-h-[200px] bg-gray-50 rounded-lg border">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const handleSubmit = async (formData) => {
    try {
      setLoading(true);
      if (opdId) {
        formData.opd_data = parseInt(opdId);
      }

      console.log('Submitting OPD Visit:', formData);
      const res = await createOpdVisit(formData);
      console.log('Server response:', res);
      
      const createdObj = res?.data || res;
      const visitId = createdObj?.id || createdObj?.visit_id || res?.id || '';

      // If services were added in this visit, sync parent OPD record (total_amount, service_id, payment_mode, is_received, date)
      const visitServiceIds = (formData.service_id || []).map((id) => Number(id)).filter(Boolean);
      const visitAmount = parseFloat(formData.amount_paid || 0);

      if (opdId && (visitServiceIds.length > 0 || visitAmount > 0)) {
        try {
          const opdRes = await getOpdById(opdId);
          const parentOpd = Array.isArray(opdRes.data) ? opdRes.data[0] : (opdRes.data || opdRes);

          const existingServiceIds = (parentOpd?.service_id || [])
            .map((s) => (typeof s === "object" && s !== null ? s.id : s))
            .filter(Boolean);

          const mergedServiceIds = Array.from(new Set([...existingServiceIds, ...visitServiceIds]));
          const currentTotal = parseFloat(parentOpd?.total_amount || 0);
          const updatedTotal = currentTotal + visitAmount;

          const now = new Date();
          const pad = (n) => String(n).padStart(2, "0");
          const currentDateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

          const opdUpdatePayload = {
            total_amount: updatedTotal,
            service_id: mergedServiceIds,
            payment_mode: formData.payment_mode || parentOpd?.payment_mode || "Cash",
            is_received: 1,
            date: currentDateStr,
          };

          console.log("Syncing parent OPD with visit service data:", opdUpdatePayload);
          await updateOpd(opdId, opdUpdatePayload);

          queryClient.invalidateQueries({ queryKey: ["opd", opdId] });
          queryClient.invalidateQueries({ queryKey: ["opd", String(opdId)] });
          queryClient.invalidateQueries({ queryKey: ["opd", Number(opdId)] });
          queryClient.invalidateQueries({ queryKey: ["opds"] });
          window.dispatchEvent(new Event("opd_info_updated"));
        } catch (syncErr) {
          console.error("Failed to sync parent OPD data:", syncErr);
        }
      }

      // Invalidate React Query cache so VisitPad immediately shows new visit
      queryClient.invalidateQueries({ queryKey: ["opdVisitsList", opdId] });
      queryClient.invalidateQueries({ queryKey: ["opdVisitsList", String(opdId)] });
      queryClient.invalidateQueries({ queryKey: ["opdVisitsList", Number(opdId)] });

      alert('Visit created successfully!');
      navigate(`/opd-prescription/${opdId}?visit_id=${visitId}&print=true`);
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to create visit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-2">
      <OpdVisitForm
        opdId={opdId}
        patientName={patientName}
        initialData={prefillData}
        isEdit={false}
        onSubmit={handleSubmit}
        loading={loading}
      />
    </div>
  );
};

export default AddOpdVisit;