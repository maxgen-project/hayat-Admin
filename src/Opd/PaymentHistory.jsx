import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Printer, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getOpds, updateOpd } from "../services/opd.services";

/* ------------------ Helpers ------------------ */
const extractId = (item) => item?.id || item?._id;

const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const toBackendDate = (isoDate) => {
  if (!isoDate) return "";
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}-${mm}-${yyyy}`;
};

export default function PaymentHistory() {
  const navigate = useNavigate();

  /* ------------------ State ------------------ */
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [paymentModeFilter, setPaymentModeFilter] = useState("all"); // all | cash | upi
  const [statusFilter, setStatusFilter] = useState("all"); // all | received | pending
  const [fromDate, setFromDate] = useState(getTodayDateString());
  const [toDate, setToDate] = useState(getTodayDateString());

  const itemsPerPage = 10;
const [summary, setSummary] = useState({ grandTotal: 0, cash: 0, upi: 0, todayTotal: 0, monthlyTotal: 0 });

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState({ open: false, opd: null });
  const [toggleLoading, setToggleLoading] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const buildParams = useCallback((page) => {
    const params = { page, page_size: itemsPerPage };

    if (debouncedSearch.trim()) {
      params.patient_name = debouncedSearch.trim();
    } else if (fromDate && toDate) {
      params.start_date = toBackendDate(fromDate);
      params.end_date = toBackendDate(toDate);
    }

    return params;
  }, [debouncedSearch, fromDate, toDate]);

  const fetchPage = useCallback(async (page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getOpds(buildParams(page));
      const data = res.data;
      let recordsData = (data.data || []).filter((o) => !o.is_delete);

      // Client-side filters for payment mode / status (backend doesn't support these yet)
      if (paymentModeFilter !== "all") {
        recordsData = recordsData.filter((o) => o.payment_mode?.toLowerCase() === paymentModeFilter);
      }
      if (statusFilter !== "all") {
        recordsData = recordsData.filter((o) =>
          statusFilter === "received" ? o.is_received === 1 : (!o.is_received || o.is_received === 0)
        );
      }

      const count = data.count || 0;
      const summaryData = data.summary || {};

      setRecords(recordsData);
      setTotalCount(count);
      setTotalPages(Math.max(1, Math.ceil(count / itemsPerPage)));

      setSummary({
        grandTotal: summaryData.grand_total ?? 0,
        cash: summaryData.cash_total ?? 0,
        upi: summaryData.upi_total ?? 0,
        todayTotal: summaryData.today_total ?? 0,
        monthlyTotal: summaryData.monthly_total ?? 0,
      });
    } catch (err) {
      console.error(err);
      setError("Failed to fetch payment history");
      setRecords([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [buildParams, paymentModeFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
    fetchPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, fromDate, toDate, paymentModeFilter, statusFilter]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      fetchPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  /* ------------------ Toggle Received ------------------ */
  const openConfirmModal = (opd) => {
    setConfirmModal({ open: true, opd });
  };

  const closeConfirmModal = () => {
    if (toggleLoading) return; // prevent closing mid-request
    setConfirmModal({ open: false, opd: null });
  };

  const confirmToggleReceived = async () => {
    const opd = confirmModal.opd;
    if (!opd) return;
    const id = extractId(opd);
    const newValue = opd.is_received === 1 ? 0 : 1;

    setToggleLoading(true);
    try {
      await updateOpd(id, { is_received: newValue });
      setConfirmModal({ open: false, opd: null });
      fetchPage(currentPage);
    } catch (err) {
      console.error("Failed to update received status", err);
      alert("Failed to update payment status");
    } finally {
      setToggleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-2 bg-white px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all"
        >
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>

        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold text-gray-800">Payment History</h1>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-4">
          <div className="flex flex-wrap gap-3 items-center">
            <input
              type="text"
              placeholder="Search by patient name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[220px] rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <select
              value={paymentModeFilter}
              onChange={(e) => setPaymentModeFilter(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="all">All Payment Modes</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="all">All Status</option>
              <option value="received">Received</option>
              <option value="pending">Pending</option>
            </select>

            <div className="flex gap-2">
              <div className="flex items-center gap-1">
                <span className="text-sm text-gray-600">From:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-sm text-gray-600">To:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-2xl">
              <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Grand Total</p>
              <h3 className="text-blue-700 text-xl font-bold leading-none mt-1">₹{summary.grandTotal.toLocaleString('en-IN')}</h3>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Cash</p>
              <h3 className="text-green-700 text-xl font-bold leading-none mt-1">₹{summary.cash.toLocaleString('en-IN')}</h3>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">UPI</p>
              <h3 className="text-purple-700 text-xl font-bold leading-none mt-1">₹{summary.upi.toLocaleString('en-IN')}</h3>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Today</p>
              <h3 className="text-indigo-700 text-xl font-bold leading-none mt-1">₹{summary.todayTotal.toLocaleString('en-IN')}</h3>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Monthly</p>
              <h3 className="text-slate-700 text-xl font-bold leading-none mt-1">₹{summary.monthlyTotal.toLocaleString('en-IN')}</h3>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 to-indigo-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">UHID</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">SR</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Patient</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Mode</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-sm text-gray-500 italic">
                      <div className="flex justify-center items-center">
                        <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mr-2"></div>
                        Loading data...
                      </div>
                    </td>
                  </tr>
                ) : records.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-sm text-gray-500">
                      No payment records found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  records.map((opd) => (
                    <tr key={extractId(opd)} className="hover:bg-purple-50/50 transition-colors">
                      <td className="px-4 py-3 text-xs text-gray-500 font-medium">{extractId(opd)}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 font-medium">{opd.sr_no}</td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-800">{opd.patient_name || "-"}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{opd.date || "-"}</td>
                      <td className="px-4 py-3 text-sm font-bold text-blue-700">₹{parseFloat(opd.total_amount || 0).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-xs">
                        <span className={`px-2 py-1 rounded-full font-medium ${
                          opd.payment_mode?.toLowerCase() === "cash"
                            ? "bg-green-100 text-green-700"
                            : "bg-purple-100 text-purple-700"
                        }`}>
                          {opd.payment_mode?.toUpperCase() || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openConfirmModal(opd)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                            opd.is_received === 1
                              ? "bg-green-100 text-green-700 hover:bg-green-200"
                              : "bg-red-100 text-red-700 hover:bg-red-200"
                          }`}
                          title="Click to toggle status"
                        >
                          {opd.is_received === 1 ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                          {opd.is_received === 1 ? "Received" : "Pending"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {!error && totalCount > 0 && totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="flex justify-center items-center gap-4">
              <button
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className="p-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={20} />
              </button>

              <div className="flex items-center gap-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;

                  return (
                    <button
                      key={i}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === pageNum
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
                className="p-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <div className="text-sm text-gray-600">
              Page {currentPage} of {totalPages} • {totalCount} total records
            </div>
          </div>
        )}

        {!error && totalCount > 0 && totalPages <= 1 && (
          <div className="text-center text-sm text-gray-600 py-2">
            Showing all {totalCount} records
          </div>
        )}

        {/* Confirmation Modal */}
        {confirmModal.open && confirmModal.opd && (
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-[fadeIn_0.2s_ease-out]"
            onClick={closeConfirmModal}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 animate-[popIn_0.25s_cubic-bezier(0.34,1.56,0.64,1)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 ${
                    confirmModal.opd.is_received === 1
                      ? "bg-red-100"
                      : "bg-green-100"
                  }`}
                >
                  <AlertTriangle
                    size={28}
                    className={confirmModal.opd.is_received === 1 ? "text-red-600" : "text-green-600"}
                  />
                </div>

                <h3 className="text-lg font-bold text-gray-800 mb-1">
                  {confirmModal.opd.is_received === 1 ? "Mark as Pending?" : "Mark as Received?"}
                </h3>
                <p className="text-sm text-gray-500 mb-6">
                  Payment status for{" "}
                  <span className="font-semibold text-gray-700">{confirmModal.opd.patient_name}</span>{" "}
                  will be changed to{" "}
                  <span className={confirmModal.opd.is_received === 1 ? "font-semibold text-red-600" : "font-semibold text-green-600"}>
                    {confirmModal.opd.is_received === 1 ? "Pending" : "Received"}
                  </span>.
                </p>

                <div className="flex gap-3 w-full">
                  <button
                    onClick={closeConfirmModal}
                    disabled={toggleLoading}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmToggleReceived}
                    disabled={toggleLoading}
                    className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-60 flex items-center justify-center gap-2 ${
                      confirmModal.opd.is_received === 1
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-green-600 hover:bg-green-700"
                    }`}
                  >
                    {toggleLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Updating...
                      </>
                    ) : (
                      "Confirm"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}