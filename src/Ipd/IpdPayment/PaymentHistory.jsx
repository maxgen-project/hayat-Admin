import React, { useState } from 'react';
import { CreditCard, Trash2 } from 'lucide-react';
import { formatCurrency, formatDateTime, getPaymentActions } from './paymentUtils';
import AccessRestrictedModal from '../../components/AccessRestrictedModal';

const PaymentHistory = ({ 
  payments = [], 
  staffList = [], 
  onUpdatePayment,
  onDeletePayment,
  loading = false,
  currentUpdatingIndex = null,
  embedded = false
}) => {
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState(null);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  
  const getStaffNameById = (staffData) => {
    if (!staffData) return 'Unknown Staff';
    
    // Check if staffData is an object with staff_name
    if (typeof staffData === 'object' && staffData.staff_name) {
      return staffData.staff_name;
    }
    
    // If staffData is just an ID, find in staffList
    if (typeof staffData === 'number' || !isNaN(staffData)) {
      const staffId = parseInt(staffData);
      const staff = staffList.find(s => s.id === staffId);
      return staff ? `${staff.first_name} ${staff.last_name}` : `Staff ID: ${staffId}`;
    }
    
    return 'Unknown Staff';
  };

  const handleUpdateReceived = (index, payment) => {
    const userRole = localStorage.getItem("role");
    if (["accountant", "lab", "subadmin"].includes(userRole)) {
      setIsAccessModalOpen(true);
      return;
    }
    const currentStatus = payment.is_received === 'Yes';
    const newStatus = currentStatus ? 'No' : 'Yes';
    
    if (window.confirm(`Are you sure you want to mark this payment as ${newStatus === 'Yes' ? 'RECEIVED' : 'NOT RECEIVED'}?`)) {
      onUpdatePayment(index, { is_received: newStatus });
    }
  };

  const handleDeletePayment = (index, paymentId) => {
    const userRole = localStorage.getItem("role");
    if (["accountant", "lab", "subadmin"].includes(userRole)) {
      setIsAccessModalOpen(true);
      return;
    }
    if (window.confirm(`Are you sure you want to delete Payment #${paymentId}? This action cannot be undone.`)) {
      onDeletePayment(index);
    }
  };

  if (payments.length === 0) {
    return (
      <div className={embedded ? "bg-white rounded-xl p-8 text-center border-2 border-dashed border-gray-200" : "p-12 text-center border-2 border-dashed border-slate-300 m-6 rounded-lg"}>
        <div className={embedded ? "text-4xl mb-2 opacity-40" : "text-6xl mb-4 opacity-50"}>💰</div>
        <h3 className={embedded ? "text-sm font-bold text-gray-700 mb-1" : "text-xl font-semibold text-slate-800 mb-2"}>No Payment Records</h3>
        <p className={embedded ? "text-xs text-gray-500" : "text-slate-600"}>
          {embedded ? 'Click "+ Add Payment" in the header to add a payment' : 'Add your first payment using the "Add Payment" button'}
        </p>
      </div>
    );
  }

  return (
    <div className={embedded ? "bg-white rounded-xl overflow-hidden shadow-xs border border-gray-200/80" : "bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200"}>
      <div className={embedded ? "px-4 py-2.5 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white border-b border-gray-200 flex items-center justify-between" : "px-6 py-5 border-b border-slate-200 bg-slate-50"}>
        {embedded ? (
          <div className="flex items-center gap-2">
            <CreditCard size={15} className="text-indigo-600" />
            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wide">
              Payment History
            </h3>
            <span className="px-2 py-0.5 text-[11px] font-bold bg-indigo-100 text-indigo-700 rounded-full">
              {payments.length}
            </span>
          </div>
        ) : (
          <h3 className="text-lg font-semibold text-slate-800">
            Payment History ({payments.length})
          </h3>
        )}
      </div>
      
      <div className="overflow-x-auto">
        <table className={embedded ? "w-full text-xs" : "w-full text-sm"}>
          <thead>
            <tr className={embedded ? "bg-gradient-to-r from-gray-50 to-indigo-50/30 border-b border-gray-200" : "bg-slate-50 border-b-2 border-slate-200"}>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Date & Time
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Staff
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Amount
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Payment Mode
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Remarks
              </th>
              <th className={embedded ? "px-3 py-2 text-left font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-left font-semibold text-slate-700 uppercase tracking-wide text-xs"}>
                Received
              </th>
              <th className={embedded ? "px-3 py-2 text-center font-bold text-gray-600 uppercase tracking-wider text-[11px] whitespace-nowrap" : "px-4 py-3 text-center font-semibold text-slate-700 uppercase tracking-wide text-xs w-48"}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className={embedded ? "divide-y divide-gray-100" : "divide-y divide-slate-200"}>
            {payments.map((payment, index) => {
              const actions = getPaymentActions(payment);
              const isUpdating = currentUpdatingIndex === index;
              
              return (
                <tr key={payment.payment_id} className={embedded ? "hover:bg-indigo-50/20 transition-colors" : "hover:bg-slate-50 transition-colors"}>
                  <td className={embedded ? "px-3 py-1.5 text-xs font-semibold text-gray-800 whitespace-nowrap" : "px-4 py-4 text-slate-700"}>
                    {formatDateTime(payment.payment_date_time)}
                  </td>
                  <td className={embedded ? "px-3 py-1.5 text-xs text-gray-700 whitespace-nowrap" : "px-4 py-4 text-slate-700"}>
                    {getStaffNameById(payment.staff_data)}
                  </td>
                  <td className={embedded ? "px-3 py-1.5 text-xs text-gray-800 font-semibold whitespace-nowrap" : "px-4 py-4 text-slate-800 font-medium"}>
                    {formatCurrency(payment.amount)}
                  </td>
                  <td className={embedded ? "px-3 py-1.5 whitespace-nowrap" : "px-4 py-4"}>
                    <span className={embedded ? "px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold rounded-full" : "px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full"}>
                      {payment.payment_mode?.toUpperCase()}
                    </span>
                  </td>
                  <td className={embedded ? "px-3 py-1.5 text-xs text-gray-700" : "px-4 py-4 text-slate-700"}>
                    {payment.remarks}
                  </td>
                  <td className={embedded ? "px-3 py-1.5 whitespace-nowrap" : "px-4 py-4"}>
                    <span className={
                      embedded
                        ? `px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                            payment.is_received === 'Yes'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-rose-50 text-rose-700 border border-rose-100'
                          }`
                        : `px-2 py-1 text-xs font-medium rounded-full ${
                            payment.is_received === 'Yes' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`
                    }>
                      {payment.is_received || 'No'}
                    </span>
                  </td>
                  <td className={embedded ? "px-3 py-1.5 whitespace-nowrap" : "px-4 py-4"}>
                    <div className={embedded ? "flex gap-1.5 justify-center whitespace-nowrap" : "flex gap-2 justify-center"}>
                      <button
                        onClick={() => handleUpdateReceived(index, payment)}
                        disabled={loading || isUpdating}
                        title={actions.actionText}
                        className={
                          embedded
                            ? `px-2.5 py-0.5 text-xs font-semibold text-white rounded shadow-2xs transition-colors ${actions.buttonClass} disabled:opacity-50 disabled:cursor-not-allowed`
                            : `px-3 py-1 text-xs font-medium text-white rounded-md transition-colors ${actions.buttonClass} disabled:opacity-50 disabled:cursor-not-allowed`
                        }
                      >
                        {isUpdating ? 'Updating...' : actions.actionText}
                      </button>
                      
                      <button
                        onClick={() => handleDeletePayment(index, payment.payment_id)}
                        disabled={loading}
                        title="Delete Payment"
                        className={
                          embedded
                            ? "inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/80 rounded transition shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                            : "px-3 py-1 text-xs font-medium bg-red-500 hover:bg-red-600 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        }
                      >
                        {embedded && <Trash2 size={11} />}
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Subadmin, Accountant, and Lab roles do not have permission to modify or delete payments."
      />
    </div>
  );
};

export default PaymentHistory;