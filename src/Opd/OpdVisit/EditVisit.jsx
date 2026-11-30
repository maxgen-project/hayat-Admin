// pages/EditOpdVisit.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import OpdVisitForm from './AddUpdateForm';
import { opdVisitByVisitId, updateOpdVisit, deleteOpdVisit, getOpdById, updateOpd } from '../../services/opd.services';

const EditOpdVisit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchVisitData();
  }, [id]);

  const fetchVisitData = async () => {
    try {
      setFetching(true);
      const response = await opdVisitByVisitId(id);
      console.log('Fetched visit data:', response);
      if (response.status === 'success' && response.data) {
        setInitialData(response.data);
      } else {
        alert('Visit not found');
        navigate('/opd/visits');
      }
    } catch (error) {
      console.error('Error fetching visit:', error);
      alert('Error loading visit data');
      navigate('/opd/visits');
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      setLoading(true);
      const response = await updateOpdVisit(id, formData);
      console.log('Update response:', response);
      
      const opdId = initialData?.opd_data;

      // Adjust parent OPD if amount or services changed
      const oldAmount = parseFloat(initialData?.amount_paid || 0);
      const newAmount = parseFloat(formData?.amount_paid || 0);
      const diff = newAmount - oldAmount;
      const visitServiceIds = (formData.service_id || []).map((id) => Number(id)).filter(Boolean);

      if (opdId && (diff !== 0 || visitServiceIds.length > 0)) {
        try {
          const opdRes = await getOpdById(opdId);
          const parentOpd = Array.isArray(opdRes.data) ? opdRes.data[0] : (opdRes.data || opdRes);

          const existingServiceIds = (parentOpd?.service_id || [])
            .map((s) => (typeof s === "object" && s !== null ? s.id : s))
            .filter(Boolean);

          const mergedServiceIds = Array.from(new Set([...existingServiceIds, ...visitServiceIds]));
          const currentTotal = parseFloat(parentOpd?.total_amount || 0);
          const updatedTotal = Math.max(0, currentTotal + diff);

          await updateOpd(opdId, {
            total_amount: updatedTotal,
            service_id: mergedServiceIds,
            payment_mode: formData.payment_mode || parentOpd?.payment_mode || "Cash",
            is_received: 1,
          });

          queryClient.invalidateQueries({ queryKey: ["opd", opdId] });
          queryClient.invalidateQueries({ queryKey: ["opd", String(opdId)] });
          queryClient.invalidateQueries({ queryKey: ["opd", Number(opdId)] });
          queryClient.invalidateQueries({ queryKey: ["opds"] });
          window.dispatchEvent(new Event("opd_info_updated"));
        } catch (syncErr) {
          console.error("Failed to sync parent OPD on visit edit:", syncErr);
        }
      }

      if (opdId) {
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", opdId] });
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", String(opdId)] });
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", Number(opdId)] });
        queryClient.invalidateQueries({ queryKey: ["opdVisit", id] });
      }

      alert('Visit updated successfully!');
      navigate(`/opd-prescription/${initialData.opd_data}?visit_id=${id}&print=true`);
    } catch (error) {
      console.error('Error updating visit:', error);
      alert(error.message || 'Failed to update visit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (visitId) => {
    try {
      setDeleteLoading(true);
      const opdId = initialData?.opd_data;
      const visitAmount = parseFloat(initialData?.amount_paid || 0);

      const response = await deleteOpdVisit(visitId);

      if (opdId && visitAmount > 0) {
        try {
          const opdRes = await getOpdById(opdId);
          const parentOpd = Array.isArray(opdRes.data) ? opdRes.data[0] : (opdRes.data || opdRes);
          const updatedTotal = Math.max(0, parseFloat(parentOpd?.total_amount || 0) - visitAmount);
          await updateOpd(opdId, { total_amount: updatedTotal });

          queryClient.invalidateQueries({ queryKey: ["opd", opdId] });
          queryClient.invalidateQueries({ queryKey: ["opds"] });
          window.dispatchEvent(new Event("opd_info_updated"));
        } catch (syncErr) {
          console.error("Failed to sync parent OPD on visit delete:", syncErr);
        }
      }

      if (opdId) {
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", opdId] });
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", String(opdId)] });
        queryClient.invalidateQueries({ queryKey: ["opdVisitsList", Number(opdId)] });
        queryClient.invalidateQueries({ queryKey: ["opdVisit", visitId] });
      }
      alert('Visit deleted successfully!');
      navigate(`/opd-visit/${opdId}`); // Navigate back to OPD visit page
    } catch (error) {
      console.error('Error deleting visit:', error);
      alert(error.message || 'Failed to delete visit. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!initialData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900">Visit not found</h3>
          <button
            onClick={() => navigate('/opd/visits')}
            style={{ backgroundColor: "rgb(1, 65, 162)" }}
            className="mt-4 px-4 py-2 text-white rounded-md hover:opacity-90"
          >
            Back to Visits
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <OpdVisitForm
        initialData={initialData}
        isEdit={true}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        loading={loading}
        deleteLoading={deleteLoading}
      />
    </div>
  );
};

export default EditOpdVisit;