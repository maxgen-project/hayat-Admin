import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { 
  updateIpd,
  getIpdById,
  hospitalServices,
  createHospitalServices
} from '../../services/ipd.services';
import IpdPatientInfo from '../IpdCommonInfo';
import ServiceList from './ServiceList';
import AddServiceModal from './AddServiceModal';
import BillingSummary from './BillingSummary';
import PDFGenerator, { printBillDocument } from './BillPdfGenerate';
import { calculateTotals, calculateServiceTotal, formatCurrency } from './serviceUtils';

const HospitalServiceBilling = ({
  embedded = false,
  showAddForm = false,
  onToggleAddForm,
  printTrigger = 0,
} = {}) => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [billingData, setBillingData] = useState(null);
  const [patientData, setPatientData] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [hospitalServicesList, setHospitalServicesList] = useState([]);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [editServiceIndex, setEditServiceIndex] = useState(null);
  const [editServiceData, setEditServiceData] = useState(null);
  const [inlineServiceForm, setInlineServiceForm] = useState({
    hospital_service_data: '',
    service_name: '',
    fees: '',
    quantity: '1'
  });
  const [showInlineServiceDropdown, setShowInlineServiceDropdown] = useState(false);

  useEffect(() => {
    if (id) {
      fetchBillingData();
      fetchHospitalServices();
    }
  }, [id]);

  useEffect(() => {
    if (embedded && printTrigger > 0) {
      printBillDocument({
        billingData,
        patientInfo: patientData,
        services: billingData?.services || [],
      });
    }
  }, [printTrigger]);

  useEffect(()=>{
    console.log("Billing Data Updated:", billingData);
  },[billingData])

  const fetchBillingData = async () => {
    setFetchLoading(true);
    try {
      const response = await getIpdById(id);
      console.log('Billing data from API:', response.data);
      
      // Extract patient data from response
      if (response.data) {
        setPatientData({
          sr_no: response.data.sr_no || 'N/A',
          patient_name: response.data.patient_name || 'Not Available',
          mobile: response.data.mobile || 'Not Available',
          address: response.data.address || 'Not Available',
          admission_date: response.data.datetime_admission || 'Not Available',
          bed_number: `${response.data.bed_data.name}-${response.data.bed_data.bed_number}` || 'Not Available',
          discharge_date: response.data.datetime_discharge || 'Pending'
        });
        
        if (response.data.hospital_service_data) {
          setBillingData(response.data.hospital_service_data);
        } else {
          // Initialize empty billing data
          setBillingData({
            gross_total: 0,
            advanced_paid: 0,
            discount_total: 0,
            net_total: 0,
            balance: 0,
            bill_type: 'Provisional Bill',
            total_paid: 0,
            total_due: 0,
            is_settled: false,
            is_receive: 0,
            services: []
          });
        }
      }
    } catch (error) {
      console.error('Error fetching billing data:', error);
      alert('Failed to fetch billing data');
    } finally {
      setFetchLoading(false);
    }
  };

  const fetchHospitalServices = async () => {
    try {
      const response = await hospitalServices();
      const servicesList = Array.isArray(response) ? response : [];
      setHospitalServicesList(servicesList);
    } catch (error) {
      console.error('Error fetching hospital services:', error);
      alert('Failed to fetch hospital services');
    }
  };

  const createNewService = async (serviceData) => {
    try {
      const payload = {
        name: serviceData.name
      };
      
      const response = await createHospitalServices(payload);
      console.log('New service created:', response);
      
      // Add new service to the list
      const newService = response;
      setHospitalServicesList(prev => [...prev, newService]);
      
      return newService;
    } catch (error) {
      console.error('Error creating service:', error);
      alert('Failed to create new service');
      throw error;
    }
  };

  const updateBillingData = async (updatedData) => {
    setLoading(true);
    try {
      // Calculate totals based on current services and updated discounts/advance
      const currentServices = billingData.services || [];
      const { netTotal, totalDue } = calculateTotals(
        currentServices,
        updatedData.discount_total || billingData.discount_total,
        updatedData.advanced_paid || billingData.advanced_paid
      );
      
      const grossTotal = currentServices.reduce((sum, service) => 
        sum + (parseFloat(service.total) || 0), 0
      );
      
      const finalBillingData = {
        ...billingData,
        ...updatedData,
        gross_total: grossTotal,
        net_total: netTotal,
        total_due: totalDue,
        balance: totalDue,
        total_paid: updatedData.advanced_paid || billingData.advanced_paid,
        is_settled: false,
        is_receive: 0
      };
      
      console.log('Updating billing data:', finalBillingData);
      
      const payload = {
        hospital_service_data: finalBillingData
      };
      
      const response = await updateIpd(id, payload);
      console.log('Update response:', response);
      
      setBillingData(finalBillingData);
      alert('Billing data updated successfully!');
      
    } catch (error) {
      console.error('Error updating billing data:', error);
      alert('Failed to update billing data');
    } finally {
      setLoading(false);
    }
  };

const handleAddService = async (serviceData) => {
  setLoading(true);
  try {
    let serviceToAdd = serviceData;

    // If it's a new service (no ID), create it first
    if (!serviceData.hospital_service_data && serviceData.service_name) {
      const newService = await createNewService({
        name: serviceData.service_name
      });

      serviceToAdd = {
        ...serviceData,
        hospital_service_data: { id: newService.id, name: newService.name } // display ke liye poora object
      };
      delete serviceToAdd.service_name;
    }
    // Existing/selected service ka case yahan hi handle ho jayega —
    // uska hospital_service_data already {id, name} object hota hai, use waisa hi rehne do

    const updatedServices = editServiceIndex !== null
      ? billingData.services.map((service, index) =>
          index === editServiceIndex ? serviceToAdd : service
        )
      : [...(billingData.services || []), serviceToAdd];

    // ---- pura array normalize karo (id-only) sirf payload ke liye ----
    const normalizedServices = updatedServices.map((service) => ({
      ...service,
      hospital_service_data:
        service.hospital_service_data && typeof service.hospital_service_data === "object"
          ? service.hospital_service_data.id
          : service.hospital_service_data
    }));

    // Calculate new totals
    const { grossTotal, netTotal, totalDue } = calculateTotals(
      normalizedServices,
      billingData.discount_total,
      billingData.advanced_paid
    );

    const updatedBillingData = {
      ...billingData,
      gross_total: grossTotal,
      net_total: netTotal,
      total_due: totalDue,
      balance: totalDue,
      services: updatedServices // display ke liye poora object wala array
    };

    // Update via API — payload me normalized (id-only) services jayenge
    const payload = {
      hospital_service_data: {
        ...updatedBillingData,
        services: normalizedServices // payload ke liye id-only array
      }
    };

    const response = await updateIpd(id, payload);
    console.log('Service update response:', response);

    setBillingData(updatedBillingData); // poora object wala data set (name ke saath)
    setShowAddServiceModal(false);
    setEditServiceIndex(null);
    setEditServiceData(null);
    if (embedded) {
      setInlineServiceForm({
        hospital_service_data: '',
        service_name: '',
        fees: '',
        quantity: '1'
      });
      setShowInlineServiceDropdown(false);
      if (onToggleAddForm) onToggleAddForm(false);
    }

    alert(editServiceIndex !== null ? 'Service updated successfully!' : 'Service added successfully!');

  } catch (error) {
    console.error('Error adding/updating service:', error);
    alert('Failed to add/update service');
  } finally {
    setLoading(false);
  }
};

  const handleEditService = (index, service) => {
    setEditServiceIndex(index);
    setEditServiceData(service);
    setShowAddServiceModal(true);
  };

  const handleDeleteService = async (index) => {
    if (!window.confirm('Are you sure you want to delete this service?')) {
      return;
    }

    setLoading(true);
    try {
      const updatedServices = billingData.services.filter((_, i) => i !== index);
      
      // Calculate new totals
      const { grossTotal, netTotal, totalDue } = calculateTotals(
        updatedServices,
        billingData.discount_total,
        billingData.advanced_paid
      );
      
      const updatedBillingData = {
        ...billingData,
        gross_total: grossTotal,
        net_total: netTotal,
        total_due: totalDue,
        balance: totalDue,
        services: updatedServices
      };
      
      // Update via API
      const payload = {
        hospital_service_data: updatedBillingData
      };
      
      const response = await updateIpd(id, payload);
      console.log('Delete service response:', response);
      
      setBillingData(updatedBillingData);
      alert('Service deleted successfully!');
      
    } catch (error) {
      console.error('Error deleting service:', error);
      alert('Failed to delete service');
    } finally {
      setLoading(false);
    }
  };

  const filteredInlineServices = inlineServiceForm.service_name
    ? (() => {
        const matched = hospitalServicesList.filter((s) =>
          s.name?.toLowerCase().includes(inlineServiceForm.service_name.toLowerCase())
        );
        const seen = new Set();
        return matched.filter((s) => {
          const key = s.name.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      })()
    : [];

  const handleInlineServiceSubmit = () => {
    if (!inlineServiceForm.service_name) {
      alert('Service name is required');
      return;
    }
    if (!inlineServiceForm.fees || parseFloat(inlineServiceForm.fees) <= 0) {
      alert('Valid fees amount is required');
      return;
    }
    if (!inlineServiceForm.quantity || parseFloat(inlineServiceForm.quantity) <= 0) {
      alert('Valid quantity is required');
      return;
    }
    const total = calculateServiceTotal(inlineServiceForm.fees, inlineServiceForm.quantity);
    const serviceData = {
      fees: parseFloat(inlineServiceForm.fees),
      quantity: inlineServiceForm.quantity.toString(),
      total,
    };
    if (inlineServiceForm.hospital_service_data) {
      serviceData.hospital_service_data = {
        id: inlineServiceForm.hospital_service_data,
        name: inlineServiceForm.service_name,
      };
    } else {
      serviceData.service_name = inlineServiceForm.service_name;
    }
    handleAddService(serviceData);
  };

  if (fetchLoading) {
    return (
      <div className={embedded ? "flex flex-col items-center justify-center py-10 text-slate-500" : "flex flex-col items-center justify-center min-h-[400px] text-slate-500"}>
        <div className={embedded ? "w-7 h-7 border-3 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-2" : "w-10 h-10 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"}></div>
        <p className={embedded ? "text-xs" : "text-lg"}>Loading billing data...</p>
      </div>
    );
  }

  return (
    <div className={embedded ? "bg-gradient-to-br from-slate-50 via-purple-50/20 to-indigo-50/30 p-3 md:p-4" : "max-w-7xl mx-auto p-5 bg-slate-50 min-h-screen"}>
      <div className={embedded ? "max-w-7xl mx-auto space-y-3" : ""}>
      {/* Standalone Header with PDF Generator */}
      {!embedded && (
        <>
          <div className="mb-8 text-center flex justify-between items-center">
            <h2 className="text-3xl font-bold text-slate-800">Hospital Service Billing</h2>
            <div className="flex gap-3">
              {billingData && (
                <PDFGenerator
                  billingData={billingData}
                  patientInfo={patientData}
                  ipdId={id}
                  services={billingData?.services || []}
                />
              )}
              <button 
                className="border rounded-3xl px-4 py-1 hover:bg-slate-100 transition"
                onClick={() => navigate(-1)}
              >
                Back
              </button>
            </div>
          </div>
          
          <IpdPatientInfo ipdId={id} />
        </>
      )}

      {/* Embedded Inline Add Service Form (toggleable from header) */}
      {embedded && showAddForm && (
        <div className="bg-white rounded-xl p-3.5 shadow-xs border border-gray-200/80">
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-gray-100">
            <h3 className="text-xs font-bold text-gray-800 flex items-center gap-1.5 uppercase tracking-wide">
              <Plus size={14} className="text-indigo-600" /> Add New Service
            </h3>
            {inlineServiceForm.fees && inlineServiceForm.quantity && (
              <span className="text-[11px] font-semibold text-gray-500">
                Total:{" "}
                <strong className="text-indigo-700">
                  {formatCurrency(
                    calculateServiceTotal(inlineServiceForm.fees, inlineServiceForm.quantity)
                  )}
                </strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 mb-3">
            <div className="flex flex-col gap-0.5 sm:col-span-2 relative">
              <label className="text-[11px] font-semibold text-gray-600">
                Service Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={inlineServiceForm.service_name}
                onChange={(e) => {
                  setInlineServiceForm((p) => ({
                    ...p,
                    service_name: e.target.value,
                    hospital_service_data: '',
                  }));
                  setShowInlineServiceDropdown(true);
                }}
                onFocus={() => setShowInlineServiceDropdown(true)}
                onBlur={() => setTimeout(() => setShowInlineServiceDropdown(false), 180)}
                placeholder="Type service name or select..."
                autoComplete="off"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
              {showInlineServiceDropdown && filteredInlineServices.length > 0 && (
                <div className="absolute z-30 top-full left-0 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-44 overflow-y-auto">
                  {filteredInlineServices.map((service) => (
                    <div
                      key={service.id}
                      onMouseDown={() => {
                        setInlineServiceForm((p) => ({
                          ...p,
                          hospital_service_data: service.id,
                          service_name: service.name,
                        }));
                        setShowInlineServiceDropdown(false);
                      }}
                      className="px-3 py-1.5 text-xs hover:bg-indigo-50 cursor-pointer border-b border-gray-100 last:border-b-0 font-medium text-gray-800"
                    >
                      {service.name}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">
                Fees (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={inlineServiceForm.fees}
                onChange={(e) => setInlineServiceForm((p) => ({ ...p, fees: e.target.value }))}
                placeholder="Enter fees"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>

            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={inlineServiceForm.quantity}
                onChange={(e) => setInlineServiceForm((p) => ({ ...p, quantity: e.target.value }))}
                placeholder="Qty"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || !inlineServiceForm.service_name || !inlineServiceForm.fees || parseFloat(inlineServiceForm.fees) <= 0}
              onClick={handleInlineServiceSubmit}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200 inline-flex items-center gap-1.5 ${
                loading || !inlineServiceForm.service_name || !inlineServiceForm.fees || parseFloat(inlineServiceForm.fees) <= 0
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white cursor-pointer shadow-sm hover:shadow'
              }`}
            >
              <Plus size={14} />
              {loading ? 'Adding...' : 'Add Service'}
            </button>
            {onToggleAddForm && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onToggleAddForm(false)}
                className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Service Management */}
      {!embedded ? (
        <div className="bg-white rounded-xl p-6 mb-6 shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold text-slate-800">Service Management</h3>
            <button
              onClick={() => {
                setEditServiceIndex(null);
                setEditServiceData(null);
                setShowAddServiceModal(true);
              }}
              className="px-4 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors text-sm font-medium"
            >
              + Add Service
            </button>
          </div>
          
          <ServiceList
            services={billingData?.services || []}
            onEditService={handleEditService}
            onDeleteService={handleDeleteService}
            loading={loading}
          />
        </div>
      ) : (
        <ServiceList
          services={billingData?.services || []}
          onEditService={handleEditService}
          onDeleteService={handleDeleteService}
          loading={loading}
          embedded
        />
      )}
            
      {/* Billing Summary */}
      {billingData && (
        <BillingSummary
          billingData={billingData}
          onUpdate={updateBillingData}
          loading={loading}
          embedded={embedded}
        />
      )}

      {/* Add/Edit Service Modal (standalone only) */}
      {!embedded && (
        <AddServiceModal
          isOpen={showAddServiceModal}
          onClose={() => {
            setShowAddServiceModal(false);
            setEditServiceIndex(null);
            setEditServiceData(null);
          }}
          onSubmit={handleAddService}
          loading={loading}
          hospitalServices={hospitalServicesList}
          editMode={editServiceIndex !== null}
          editData={editServiceData}
          onCreateNewService={createNewService}
        />
      )}
      </div>
    </div>
  );
};

export default HospitalServiceBilling;