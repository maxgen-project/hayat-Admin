import React, { useState } from 'react';
import { Receipt, Trash2 } from 'lucide-react';
import { formatCurrency } from './serviceUtils';
import AccessRestrictedModal from '../../components/AccessRestrictedModal';

const ServiceList = ({ 
  services = [], 
  onDeleteService,
  loading = false,
  embedded = false
}) => {
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  const handleDelete = (index, serviceName) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm(`Are you sure you want to delete "${serviceName}" service?`)) {
      onDeleteService(index);
    }
  };

  if (services.length === 0) {
    return (
      <div className={embedded ? "bg-white rounded-xl p-8 text-center border-2 border-dashed border-gray-200" : "p-12 text-center border-2 border-dashed border-slate-300 m-6 rounded-lg"}>
        <div className={embedded ? "text-4xl mb-2 opacity-40" : "text-6xl mb-4 opacity-50"}>🏥</div>
        <h3 className={embedded ? "text-sm font-bold text-gray-700 mb-1" : "text-xl font-semibold text-slate-800 mb-2"}>No Services Added</h3>
        <p className={embedded ? "text-xs text-gray-500" : "text-slate-600"}>
          {embedded ? 'Click "+ Add Service" in the header to add hospital services' : 'Add hospital services using the "Add Service" button'}
        </p>
      </div>
    );
  }
  return (
    <div className={embedded ? "bg-white rounded-xl overflow-hidden shadow-xs border border-gray-200/80" : "bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200"}>
      <div className={embedded ? "px-4 py-2.5 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white border-b border-gray-200 flex items-center justify-between" : "px-6 py-5 border-b border-slate-200 bg-slate-50"}>
        {embedded ? (
          <div className="flex items-center gap-2">
            <Receipt size={15} className="text-indigo-600" />
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">
              Service List
            </h3>
            <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-100 text-indigo-700 rounded-full">
              {services.length}
            </span>
          </div>
        ) : (
          <h3 className="text-lg font-semibold text-slate-800">
            Service List ({services.length})
          </h3>
        )}
      </div>
      
      <div className="overflow-x-auto">
        <table className={embedded ? "w-full text-xs" : "w-full text-sm"}>
          <thead>
            <tr className={embedded ? "bg-gradient-to-r from-gray-50 to-indigo-50/30 border-b border-gray-200" : "bg-slate-50 border-b-2 border-slate-200"}>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Service Name
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Fees (₹)
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Quantity
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Total (₹)
              </th>
              <th className={embedded ? "px-3 py-2 text-center font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-center font-semibold text-slate-700 uppercase tracking-wide text-xs w-32"}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className={embedded ? "divide-y divide-gray-100" : "divide-y divide-slate-200"}>
            {services.map((service, index) => (
              <tr key={index} className={embedded ? "hover:bg-indigo-50/20 transition-colors" : "hover:bg-slate-50 transition-colors"}>
                <td className={embedded ? "px-3 py-1.5 text-xs font-semibold text-gray-800 whitespace-nowrap" : "px-4 py-4 text-slate-800 font-medium"}>
                  {service.hospital_service_data?.name || 'Unknown Service'}
                </td>
                <td className={embedded ? "px-3 py-1.5 text-xs text-gray-700 whitespace-nowrap" : "px-4 py-4 text-slate-700"}>
                  {formatCurrency(service.fees)}
                </td>
                <td className={embedded ? "px-3 py-1.5 text-xs text-gray-700 whitespace-nowrap" : "px-4 py-4 text-slate-700"}>
                  {service.quantity}
                </td>
                <td className={embedded ? "px-3 py-1.5 text-xs font-semibold text-gray-800 whitespace-nowrap" : "px-4 py-4 text-slate-800 font-medium"}>
                  {formatCurrency(service.total)}
                </td>
                <td className={embedded ? "px-3 py-1.5 whitespace-nowrap" : "px-4 py-4"}>
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={() => handleDelete(index, service.hospital_service_data?.name)}
                      disabled={loading}
                      title="Delete service"
                      className={
                        embedded
                          ? "inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/80 rounded transition shadow-2xs disabled:opacity-50"
                          : "px-3 py-1 text-xs font-medium bg-red-500 hover:bg-red-600 text-white rounded-md transition-colors disabled:opacity-50"
                      }
                    >
                      {embedded && <Trash2 size={11} />}
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete services."
      />
    </div>
  );
};

export default ServiceList;