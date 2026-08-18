// pages/AddOpdVisit.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import OpdVisitForm from './AddUpdateForm';
import { createOpdVisit, getOpdById, opdVisitById } from '../../services/opd.services';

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
        // Prefill with latest visit data
        setPrefillData({
          opd_data: parseInt(opdId),
          chief_complaints: latestVisit.chief_complaints || [],
          vitals: latestVisit.vitals || {},
          examination: latestVisit.examination || {},
          past_history: latestVisit.past_history || [],
          diagnosis_detail: latestVisit.diagnosis_detail || [],
          given_medicine: latestVisit.given_medicine || [],
          adviced: latestVisit.adviced || [],
          Note: latestVisit.Note || [],
          suggested_diet: latestVisit.suggested_diet || [],
          nextVisit: latestVisit.nextVisit || [],
        });
      } else {
        // Prefill with baseline OPD registration data or empty
        setPrefillData({
          opd_data: parseInt(opdId),
          chief_complaints: opdData.chief_complaints || [],
          vitals: opdData.vitals || {},
          examination: opdData.examination || {},
          past_history: opdData.past_history || [],
          diagnosis_detail: opdData.diagnosis_detail || [],
          given_medicine: opdData.given_medicine || [],
          adviced: opdData.adviced || [],
          Note: opdData.Note || [],
          suggested_diet: opdData.suggested_diet || [],
          nextVisit: opdData.nextVisit || [],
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