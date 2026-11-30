import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, X, ArrowLeft, Calendar, CreditCard, RotateCcw, Clock } from "lucide-react";
import { getExpenses, createExpenses, deleteExpenses } from "../services/certificates.services";
import AccessRestrictedModal from "../components/AccessRestrictedModal";

/* ------------------ Helpers ------------------ */
const extractId = (item) => item?.id || item?._id;

const formatExpenseDateTime = (item) => {
  let dateStr = "";
  let timeStr = "";

  if (item?.date && typeof item.date === "string") {
    const parts = item.date.trim().split(/\s+/);
    if (parts.length >= 3) {
      dateStr = parts[0];
      timeStr = parts.slice(1).join(" ");
    } else if (parts.length >= 1 && parts[0]) {
      dateStr = parts[0];
    }
  }

  const fallbackSource = item?.createdAt || item?.created_at || item?.date_time;
  if (fallbackSource && (!dateStr || !timeStr)) {
    const d = new Date(fallbackSource);
    if (!isNaN(d.getTime())) {
      if (!dateStr) {
        dateStr = d.toLocaleDateString("en-GB");
      }
      if (!timeStr) {
        timeStr = d.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
      }
    }
  }

  return {
    date: dateStr || "-",
    time: timeStr || "",
  };
};

const getCurrentMonthRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const firstDay = `${year}-${month}-01`;
  const lastDayNum = new Date(year, now.getMonth() + 1, 0).getDate();
  const lastDay = `${year}-${month}-${String(lastDayNum).padStart(2, "0")}`;
  return { fromDate: firstDay, toDate: lastDay };
};

export default function Expenses() {
  /* ------------------ State ------------------ */
  const defaultDates = useMemo(() => getCurrentMonthRange(), []);
  const [fromDate, setFromDate] = useState(defaultDates.fromDate);
  const [toDate, setToDate] = useState(defaultDates.toDate);

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  let navigate = useNavigate();

  // Access Restricted Modal state
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: "",
    category: "",
    details: "",
    price: "",
    byHand: "",
    notes: "",
  });
  const [summary, setSummary] = useState({
    cash_in_total: 0,
    cash_out_total: 0,
    balance: 0
  });

  // search & filter
  const [search, setSearch] = useState("");

  const userRole = (localStorage.getItem("role") || "").toLowerCase().trim();
  const isSuperAdmin = ["superadmin", "super_admin", "super admin", "admin"].includes(userRole);

  const isCurrentMonthActive = fromDate === defaultDates.fromDate && toDate === defaultDates.toDate;

  // Reset form function
  const resetForm = () => {
    setFormData({
      type: "",
      category: "",
      details: "",
      price: "",
      byHand: "",
      notes: "",
    });
  };

  /* ------------------ Fetch data ------------------ */
  const fetchExpenses = useCallback(async (start = fromDate, end = toDate) => {
    try {
      setLoading(true);
      const params = {};
      if (start) params.from_date = start;
      if (end) params.to_date = end;

      const data = await getExpenses(params);
      let expensesData = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
          ? data
          : [];
      setExpenses(expensesData);
      setSummary(
        {
          cash_in_total: data?.total_cash_in,
          cash_out_total: data?.total_cash_out,
          balance: data?.balance
        }
      );
      setError("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to fetch expenses");
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    if (fromDate && toDate) {
      fetchExpenses(fromDate, toDate);
    }
  }, [fromDate, toDate, fetchExpenses]);

  // Reset filter to current month
  const handleResetFilter = () => {
    const { fromDate: defaultFrom, toDate: defaultTo } = getCurrentMonthRange();
    setSearch("");
    setFromDate(defaultFrom);
    setToDate(defaultTo);
    if (fromDate === defaultFrom && toDate === defaultTo) {
      fetchExpenses(defaultFrom, defaultTo);
    }
  };

  /* ------------------ Form Handlers ------------------ */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "price" ? parseFloat(value) || 0 : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      const payload = {
        type: formData.type,
        category: formData.category,
        details: formData.details,
        price: parseInt(formData.price) || 0,
        byHand: formData.byHand,
        notes: formData.notes
      };

      await createExpenses(payload);
      resetForm();
      setIsModalOpen(false);
      fetchExpenses(fromDate, toDate);

    } catch (error) {
      console.error("Failed to save Expense:", error);
      alert("Failed to save. Please check all fields and try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ------------------ Filter ------------------ */
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expenseItem) => {
      const searchText = search.toLowerCase();
      const { date, time } = formatExpenseDateTime(expenseItem);
      return (
        expenseItem?.details?.toLowerCase().includes(searchText) ||
        expenseItem?.byHand?.toLowerCase().includes(searchText) ||
        expenseItem?.category?.toLowerCase().includes(searchText) ||
        expenseItem?.type?.toLowerCase().includes(searchText) ||
        expenseItem?.notes?.toLowerCase().includes(searchText) ||
        expenseItem?.date?.toLowerCase().includes(searchText) ||
        date?.toLowerCase().includes(searchText) ||
        time?.toLowerCase().includes(searchText)
      );
    });
  }, [expenses, search]);

  async function handleDelete(id) {
    if (!isSuperAdmin) {
      setIsAccessModalOpen(true);
      return;
    }
    try {
      if (window.confirm("Are you sure you want to undo this expense?")) {
        await deleteExpenses(id);
        fetchExpenses(fromDate, toDate);
      }
    } catch (err) {
      console.error("Failed to delete expense:", err);
      alert("Failed to delete. Please try again.");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 bg-white px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition-all"
        >
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>

        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold text-gray-800">Expense Management</h1>
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg"
          >
            + Add Expense
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {/* Cash In Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Cash In</span>
              <CreditCard size={18} className="text-green-400" />
            </div>
            <div className="text-2xl font-bold text-green-600 mb-1">
              ₹{summary.cash_in_total?.toLocaleString() ?? 0}
            </div>
            <div className="text-xs text-gray-500">
              Total Cash In ({isCurrentMonthActive ? "Current Month" : "Selected Period"})
            </div>
          </div>

          {/* Cash Out Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Cash Out</span>
              <CreditCard size={18} className="text-red-500" />
            </div>
            <div className="text-2xl font-bold text-red-600 mb-1">
              ₹{summary.cash_out_total?.toLocaleString() ?? 0}
            </div>
            <div className="text-xs text-gray-500">
              Total Cash Out ({isCurrentMonthActive ? "Current Month" : "Selected Period"})
            </div>
          </div>

          {/* Remaining Card */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-500">Remaining</span>
              <CreditCard size={18} className="text-gray-400" />
            </div>
            <div className="text-2xl font-bold text-orange-600 mb-1">
              ₹{summary.balance?.toLocaleString() ?? 0}
            </div>
            <div className="text-xs text-gray-500">
              Balance ({isCurrentMonthActive ? "Current Month" : "Selected Period"})
            </div>
          </div>
        </div>

        {/* Add Expense Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-3 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Add New Expense</h2>
                <button
                  onClick={() => {
                    resetForm();
                    setIsModalOpen(false);
                  }}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Type */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Type *</label>
                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="" disabled>Select Type</option>
                      <option value="CASH_OUT">CASH OUT</option>
                      <option value="CASH_IN">CASH IN</option>
                    </select>
                  </div>

                  {/* Category */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Category *</label>
                    <input
                      type="text"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="e.g. Medicines, Equipment, etc."
                    />
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Details *</label>
                    <input
                      type="text"
                      name="details"
                      value={formData.details}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Enter expense details"
                    />
                  </div>

                  {/* Price */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Price *</label>
                    <input
                      type="text"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="0.00"
                    />
                  </div>

                  {/* By Hand */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">By Hand</label>
                    <input
                      type="text"
                      name="byHand"
                      value={formData.byHand}
                      required
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Person handling expense"
                    />
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-xs font-medium text-gray-700">Notes</label>
                    <textarea
                      name="notes"
                      value={formData.notes}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Additional notes..."
                    />
                  </div>
                </div>

                {/* Form Actions */}
                <div className="sticky bottom-0 bg-white pt-3 border-t border-gray-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setIsModalOpen(false);
                    }}
                    className="px-4 py-1.5 border border-gray-300 rounded-lg text-xs text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg text-xs hover:from-purple-700 hover:to-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Saving..." : "Add Expense"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-md p-4 border border-gray-100">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search by details, byHand, category or type..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-300 pl-4 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                  title="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Date Picker Filters and Reset Button */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-200 shadow-sm">
                <Calendar size={16} className="text-indigo-600" />
                <span className="text-xs font-semibold text-gray-600">From:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="bg-transparent text-sm text-gray-800 font-medium focus:outline-none cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-200 shadow-sm">
                <Calendar size={16} className="text-indigo-600" />
                <span className="text-xs font-semibold text-gray-600">To:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="bg-transparent text-sm text-gray-800 font-medium focus:outline-none cursor-pointer"
                />
              </div>

              {/* Reset Filter Button */}
              <button
                type="button"
                onClick={handleResetFilter}
                className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-sm hover:shadow"
                title="Reset filters to current month"
              >
                <RotateCcw size={16} className="text-gray-600" />
                <span>Reset Filter</span>
              </button>
            </div>
          </div>


        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-gray-200">
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">By Hand</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Details</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Price</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Category</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Notes</th>
                  <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Date & Time</th>
                  {isSuperAdmin && (
                    <th className="px-3 py-3 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 8 : 7} className="py-8 text-center text-sm text-gray-500">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        <span>Loading expenses...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={isSuperAdmin ? 8 : 7} className="py-8 text-center text-sm text-gray-500">
                      No expenses found for the selected period
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((expenseItem) => {
                    const { date, time } = formatExpenseDateTime(expenseItem);
                    return (
                      <tr key={extractId(expenseItem)} className="hover:bg-purple-50 transition-colors">
                        <td className="px-3 py-3 text-xs text-gray-800 font-medium">{expenseItem.byHand || "-"}</td>
                        <td className="px-3 py-3 text-xs text-gray-600">{expenseItem.details || "-"}</td>
                        <td className="px-3 py-3 text-xs text-gray-600 font-medium">
                          {expenseItem.type === "CASH_OUT" ? (
                            <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-red-800">
                              -{expenseItem.price?.toLocaleString() || "0"}
                            </span>
                          ) : expenseItem.type === "CASH_IN" ? (
                            <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-green-800">
                              +{expenseItem.price?.toLocaleString() || "0"}
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600">
                          {expenseItem.type === "CASH_OUT" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              CASH OUT
                            </span>
                          ) : expenseItem.type === "CASH_IN" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              CASH IN
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-600">{expenseItem.category || "-"}</td>
                        <td className="px-3 py-3 text-xs text-gray-600 max-w-xs truncate">{expenseItem.notes || "-"}</td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-800">{date}</span>
                            {time && (
                              <span className="text-[11px] text-gray-500 font-medium flex items-center gap-1 mt-0.5">
                                <Clock size={11} className="text-indigo-500 shrink-0" />
                                <span>{time}</span>
                              </span>
                            )}
                          </div>
                        </td>
                        {isSuperAdmin && (
                          <td className="px-3 py-3">
                            <button
                              onClick={() => handleDelete(extractId(expenseItem))}
                              className="bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-lg shadow-sm transition-all duration-200 hover:shadow-md"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Access Restricted Modal */}
        <AccessRestrictedModal
          isOpen={isAccessModalOpen}
          onClose={() => setIsAccessModalOpen(false)}
          title="Access Restricted"
          message="Only Super Admin has permission to delete expenses."
        />
      </div>
    </div>
  );
}