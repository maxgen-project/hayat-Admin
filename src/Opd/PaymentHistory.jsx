import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  FileText,
  TrendingDown,
  History,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { opdPaymentDetails, createOpdPaymentDetails, deleteOpdPaymentDetails } from "../services/opd.services";

const ITEMS_PER_PAGE = 10;

/* ------------------------------ helpers ------------------------------ */
const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

// matches the DD-MM-YYYY convention already used in Opd.jsx / PaymentHistory.jsx
const toBackendDate = (isoDate) => {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}-${mm}-${yyyy}`;
};

const formatAmount = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function OpdPaymentCollection() {
  const navigate = useNavigate();

  const [view, setView] = useState("list"); // "list" | "collect"

  // Total Collected / Remaining / Last updated come from the single latest
  // record overall (not date-scoped) — every row already carries the
  // running total_collected / remaining_amount at that point in time.
  const [summary, setSummary] = useState({ totalCollected: 0, remaining: 0, lastUpdated: null });
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Entries list below is scoped to today, same as the app screen.
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [remainingAmount, setRemainingAmount] = useState(0);

  /* --------------------------- fetch summary --------------------------- */
  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const res = await opdPaymentDetails({ page: 1, page_size: 1 });
      const latest = res.data?.data?.[0];
      setSummary({
        totalCollected: latest?.total_collected ?? 0,
        remaining: latest?.remaining_amount ?? 0,
        lastUpdated: latest?.collected_at ?? null,
      });
    } catch (err) {
      console.error("Failed to load payment summary", err);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  /* --------------------------- fetch entries --------------------------- */
  const fetchPage = useCallback(async (page) => {
    setLoading(true);
    setError(null);
    try {
      const today = toBackendDate(getTodayDateString());
      // NOTE: start_date/end_date follow the same convention as getOpds —
      // confirm /opd_payment_details/ actually supports these two params.
      const res = await opdPaymentDetails({
        page,
        page_size: ITEMS_PER_PAGE,
        start_date: today,
        end_date: today,
      });
      const data = res.data;

      setEntries(data.data || []);
      setTotalCount(data.count || 0);
      setTotalPages(Math.max(1, Math.ceil((data.count || 0) / ITEMS_PER_PAGE)));
    } catch (err) {
      console.error(err);
      setError("Failed to load payment entries");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    setCurrentPage(1);
    fetchPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
    fetchPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refreshAll = (page) => {
    fetchSummary();
    fetchPage(page);
  };

  /* --------------------------- collect cash --------------------------- */
  const openCollect = () => {
    setAmount("");
    setView("collect");
  };
  const handleSaveCash = async () => {
    const value = parseFloat(amount);

    if (!value || value <= 0) return;

    // Current values from latest payment summary
    const currentRemaining = parseFloat(summary.remaining || 0);
    const currentTotalCollected = parseFloat(summary.totalCollected || 0);

    // Calculate new values
    const newRemainingAmount = Math.max(
      0,
      currentRemaining - value
    );

    const newTotalCollected =
      currentTotalCollected + value;

    setSaving(true);
    console.log(value, "value");
    console.log(newRemainingAmount, "newRemainingAmount");
    console.log(newTotalCollected, "newTotalCollected");
    try {
      await createOpdPaymentDetails({
        amount_collected: value,
        remaining_amount: newRemainingAmount,
        total_collected: newTotalCollected,
      });

      setView("list");
      setCurrentPage(1);
      refreshAll(1);

    } catch (err) {
      console.error(err);
      alert("Failed to save cash payment");
    } finally {
      setSaving(false);
    }
  };
  /* ----------------------------- delete ----------------------------- */
  const confirmDelete = (entry) => setDeleteTarget(entry);
  const cancelDelete = () => {
    if (!deleting) setDeleteTarget(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteOpdPaymentDetails(deleteTarget.id);
      setDeleteTarget(null);
      refreshAll(currentPage);
    } catch (err) {
      console.error(err);
      alert("Failed to delete entry");
    } finally {
      setDeleting(false);
    }
  };

  /* ================================================================== *
   *  Sub-view: Cash Payment entry (mirrors the "CASH Payment" screen)  *
   * ================================================================== */
  if (view === "collect") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
        <div className="max-w-md mx-auto space-y-6">
          <button
            onClick={() => setView("list")}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 bg-white px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>

          <div className="bg-white rounded-2xl shadow-lg p-8 space-y-8">
            <h1 className="text-2xl font-bold text-gray-800 text-center">CASH Payment</h1>
            <p className="text-center text-sm font-medium text-gray-500">Enter Amount (CASH)</p>

            <div className="flex items-center gap-2 bg-gray-50 rounded-2xl border border-gray-200 px-5 py-6">
              <span className="text-2xl font-semibold text-gray-400">₹</span>
              <input
                type="number"
                inputMode="decimal"
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full text-4xl font-semibold text-gray-800 outline-none bg-transparent"
              />
            </div>

            <button
              onClick={handleSaveCash}
              disabled={saving || !amount || parseFloat(amount) <= 0}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-2xl shadow-sm transition-colors"
            >
              {saving ? "Saving..." : "Save CASH Payment"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================================================================== *
   *  List view (mirrors the "OPD Payments" screen)                     *
   * ================================================================== */
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header — same pattern as PaymentHistory.jsx */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-2 bg-white px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all"
        >
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>

        <h1 className="text-4xl font-bold text-gray-800">OPD Payments</h1>

        {/* Summary cards — same visual language as the Collection Summary Dashboard in Opd.jsx */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center border border-green-100">
              <Banknote className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Total Collected</p>
              <h3 className="text-green-700 text-xl font-bold leading-none mt-1">
                {summaryLoading ? "..." : formatAmount(summary.totalCollected)}
              </h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center border border-blue-100">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Entries</p>
              <h3 className="text-blue-700 text-xl font-bold leading-none mt-1">{totalCount}</h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">Remaining</p>
              <h3 className="text-red-700 text-xl font-bold leading-none mt-1">
                {summaryLoading ? "..." : formatAmount(summary.remaining)}
              </h3>
            </div>
          </div>
        </div>

        {/* Collect payment */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
          <h2 className="font-semibold text-gray-800">Collect Payment / Record Refund</h2>

          <button
            onClick={openCollect}
            className="w-full flex flex-col items-center gap-2 border border-green-200 bg-green-50 hover:bg-green-100 rounded-2xl py-6 transition-colors"
          >
            <Banknote className="text-green-600" size={26} />
            <span className="font-semibold text-green-700">Collected Cash</span>
          </button>

          {summary.lastUpdated && (
            <div className="flex items-center gap-2 justify-center text-xs text-gray-500 pt-2 border-t border-gray-100">
              <History size={13} />
              Last updated: {summary.lastUpdated}
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-md text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Entries list (today) */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center items-center py-8 text-sm text-gray-500">
              <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mr-2" />
              Loading data...
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-8 text-sm text-gray-500 bg-white rounded-2xl shadow-sm">
              No payment entries yet today.
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="bg-white rounded-2xl shadow-sm px-4 py-4 flex items-center justify-between hover:bg-purple-50/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-green-50 p-2.5 rounded-full">
                    <Banknote className="text-green-600" size={18} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-800">{formatAmount(entry.amount_collected)}</p>
                    <p className="text-xs text-gray-500">{entry.collected_at}</p>
                  </div>
                </div>
                <button
                  onClick={() => confirmDelete(entry)}
                  className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition-colors"
                  title="Delete entry"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pagination — same pattern as Opd.jsx / PaymentHistory.jsx */}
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
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === pageNum
                        ? "bg-indigo-600 text-white"
                        : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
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
          <div className="text-center text-sm text-gray-600 py-2">Showing all {totalCount} entries</div>
        )}
      </div>

      {/* Delete confirmation modal — same pattern as PaymentHistory.jsx */}
      {deleteTarget && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={cancelDelete}
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <AlertTriangle size={28} className="text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-1">Delete this entry?</h3>
              <p className="text-sm text-gray-500 mb-6">
                {formatAmount(deleteTarget.amount_collected)} collected at{" "}
                <span className="font-semibold text-gray-700">{deleteTarget.collected_at}</span> will be
                permanently removed.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={cancelDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {deleting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}