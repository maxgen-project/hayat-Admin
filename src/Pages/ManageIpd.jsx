import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { formatDate as formatDateUtil } from "../utils/dateUtils";
import {
  detectDateValue,
  exportIpdExcelReport,
  formatAdmissionDateForIpd,
  formatDischargeDateForIpd,
  getBedNameForIpd,
  toBackendDate,
  toIsoDateInput,
} from "../utils/ipdReportUtils";
import {
  executeBulkDeleteIpd,
  getIpds,
  previewBulkDeleteIpd,
} from "../services/ipd.services";

const toList = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return data.data || data.results || [];
};

const DATE_PRESETS = [
  { key: "today", label: "Today (1 Day)", days: 1 },
  { key: "weekly", label: "Weekly (7 Days)", days: 7 },
  { key: "15days", label: "15 Days", days: 15 },
  { key: "monthly", label: "Monthly (30 Days)", days: 30 },
  { key: "quarterly", label: "3 Months (90 Days)", days: 90 },
  { key: "halfYearly", label: "6 Months (180 Days)", days: 180 },
  { key: "yearly", label: "Yearly (365 Days)", days: 365 },
  { key: "lastMonth", label: "Last Month", type: "lastMonth" },
];

const ROWS_PER_PAGE = 15;

export default function ManageIpd() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activePreset, setActivePreset] = useState("");

  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [rawData, setRawData] = useState([]);
  const [dataLoadError, setDataLoadError] = useState(null);

  // Tracks exact date range key ("YYYY-MM-DD__YYYY-MM-DD") for which report has been downloaded
  const [downloadedRangeKey, setDownloadedRangeKey] = useState("");

  // Table search & pagination
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Bulk delete preview & confirmation modal states
  const [previewLoading, setPreviewLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [deleteModalError, setDeleteModalError] = useState("");
  const [lastDeleteResult, setLastDeleteResult] = useState(null);

  const abortControllerRef = useRef(null);
  const fetchSeqRef = useRef(0);

  const currentRangeKey = fromDate && toDate ? `${fromDate}__${toDate}` : "";
  const isInvalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const hasDownloadedCurrentRange = Boolean(
    currentRangeKey && downloadedRangeKey === currentRangeKey
  );

  const applyPreset = (preset) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let start;
    let end;

    if (preset.type === "lastMonth") {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
    } else {
      end = new Date(today);
      start = new Date(today);
      start.setDate(start.getDate() - (preset.days - 1));
    }

    const startIso = toIsoDateInput(start);
    const endIso = toIsoDateInput(end);

    setActivePreset(preset.key);
    setFromDate(startIso);
    setToDate(endIso);
    setDownloadedRangeKey("");
    setLastDeleteResult(null);
    setCurrentPage(1);
    toast.info(
      `${preset.label}: ${formatDateUtil(startIso)} to ${formatDateUtil(endIso)}`
    );
  };

  const handleManualDateChange = (field, value) => {
    setActivePreset("");
    setDownloadedRangeKey("");
    setLastDeleteResult(null);
    setCurrentPage(1);
    if (field === "from") setFromDate(value);
    else setToDate(value);
  };

  const clearFilters = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setFromDate("");
    setToDate("");
    setActivePreset("");
    setRawData([]);
    setDataLoadError(null);
    setDownloadedRangeKey("");
    setSearchTerm("");
    setCurrentPage(1);
    setLastDeleteResult(null);
  };

  const fetchIpdData = async () => {
    if (!fromDate || !toDate || fromDate > toDate) {
      setRawData([]);
      setDataLoadError(null);
      setLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const currentSeq = ++fetchSeqRef.current;

    setLoading(true);
    setDataLoadError(null);
    setRawData([]);

    try {
      const res = await getIpds(
        {
          all: true,
          page_size: "all",
          from_date: fromDate,
          to_date: toDate,
        },
        { signal: controller.signal }
      );

      if (currentSeq !== fetchSeqRef.current || controller.signal.aborted) {
        return;
      }

      const list = toList(res);
      setRawData(Array.isArray(list) ? list : []);
    } catch (e) {
      if (
        e?.name === "CanceledError" ||
        e?.name === "AbortError" ||
        e?.code === "ERR_CANCELED" ||
        controller.signal.aborted
      ) {
        return;
      }
      if (currentSeq !== fetchSeqRef.current) return;

      console.error("Failed to load IPD data:", e);
      setDataLoadError(e.message || "Could not connect to server or fetch IPD records.");
      toast.error(`Failed to load IPD records: ${e.message || "Unknown error"}`);
      setRawData([]);
    } finally {
      if (currentSeq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!fromDate || !toDate || isInvalidRange) {
      setRawData([]);
      setDataLoadError(null);
      setLoading(false);
      return;
    }

    fetchIpdData();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  const filtered = useMemo(() => {
    const rows = Array.isArray(rawData) ? rawData : [];
    if (!fromDate || !toDate || isInvalidRange) return [];

    const from = new Date(`${fromDate}T00:00:00`);
    const to = new Date(`${toDate}T23:59:59`);

    return rows.filter((r) => {
      const d = detectDateValue(r);
      if (!d || d < from || d > to) return false;
      return true;
    });
  }, [rawData, fromDate, toDate, isInvalidRange]);

  const searchedRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter((r) => {
      const name = String(r?.patient_name || r?.name || "").toLowerCase();
      const srNo = String(r?.sr_no || "").toLowerCase();
      const mobile = String(r?.mobile || r?.mobile_no || "").toLowerCase();
      const idStr = String(r?.id || "").toLowerCase();
      const doctor = String(
        r?.doctor_data?.doctor_name || r?.doctor_data?.name || r?.doctor_name || ""
      ).toLowerCase();
      return (
        name.includes(q) ||
        srNo.includes(q) ||
        mobile.includes(q) ||
        idStr.includes(q) ||
        doctor.includes(q)
      );
    });
  }, [filtered, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const startIdx = (safePage - 1) * ROWS_PER_PAGE;
    return searchedRows.slice(startIdx, startIdx + ROWS_PER_PAGE);
  }, [searchedRows, safePage]);

  const generateReportFilename = () => {
    const dateSuffix =
      fromDate === toDate ? fromDate : `${fromDate}_to_${toDate}`;
    return `IPD_Report_${dateSuffix}.xlsx`.replaceAll(" ", "_");
  };

  const handleDownloadReport = async () => {
    if (!fromDate || !toDate) {
      toast.error("Please select From and To dates");
      return;
    }
    if (isInvalidRange) {
      toast.error("From Date cannot be after To Date");
      return;
    }
    if (filtered.length === 0) {
      toast.warning("No IPD records found for the selected date range");
      return;
    }

    setDownloading(true);
    try {
      const filename = generateReportFilename();
      exportIpdExcelReport(filtered, filename);
      setDownloadedRangeKey(currentRangeKey);
      toast.success(
        `IPD Report downloaded as "${filename}" (${filtered.length} records). Delete option is now unlocked.`
      );
    } catch (err) {
      console.error("Error downloading IPD report:", err);
      toast.error(`Error generating IPD report: ${err.message || "Unknown error"}`);
    } finally {
      setDownloading(false);
    }
  };

  const loadDeletePreview = async (preserveError = false) => {
    if (!fromDate || !toDate) return;
    setPreviewLoading(true);
    if (!preserveError) setDeleteModalError("");

    try {
      const data = await previewBulkDeleteIpd(
        toBackendDate(fromDate),
        toBackendDate(toDate)
      );
      setPreviewData(data);
    } catch (err) {
      console.error("Bulk delete preview error:", err);
      const msg = err.message || "Failed to load bulk delete preview.";
      setDeleteModalError(msg);
      toast.error(msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleOpenDeleteModal = async () => {
    if (!hasDownloadedCurrentRange) {
      toast.warning("Please download the IPD Excel report first before deleting.");
      return;
    }
    setPreviewData(null);
    setDeleteModalError("");
    setDeleteModalOpen(true);
    await loadDeletePreview();
  };

  const handleConfirmBulkDelete = async () => {
    if (!previewData || previewLoading || deleting) return;

    const confirmCount = Number(previewData.confirm_count ?? 0);
    if (confirmCount <= 0) {
      toast.warning("No deletable IPD records returned in preview.");
      return;
    }

    setDeleting(true);
    setDeleteModalError("");

    try {
      const res = await executeBulkDeleteIpd(
        toBackendDate(fromDate),
        toBackendDate(toDate),
        confirmCount
      );

      setDeleteModalOpen(false);
      setPreviewData(null);
      setDownloadedRangeKey("");
      setLastDeleteResult({
        startDate: fromDate,
        endDate: toDate,
        deleted: res.deleted || res.will_delete || previewData.will_delete,
        confirmCount,
        bedsFreed: res.beds_freed ?? res.beds_to_free ?? previewData.beds_to_free ?? 0,
      });

      toast.success(
        `Deleted ${confirmCount} IPD record(s) for ${formatDateUtil(fromDate)} to ${formatDateUtil(toDate)}.`
      );
      await fetchIpdData();
    } catch (err) {
      console.error("Bulk delete execution error:", err);
      if (err?.apiStatus === "confirmation mismatch") {
        setDeleteModalError(
          "Record count changed on the server since your last preview. Preview counts have been refreshed — please review and confirm again."
        );
        toast.warning("Confirmation mismatch — refreshing preview counts.");
        await loadDeletePreview(true);
      } else {
        const msg = err.message || "Failed to delete IPD records.";
        setDeleteModalError(msg);
        toast.error(msg);
      }
    } finally {
      setDeleting(false);
    }
  };

  const rangeSummaryText = useMemo(() => {
    if (!fromDate || !toDate) return "Select a Date Range or Preset";
    if (isInvalidRange) return "Invalid Date Range (From Date is after To Date)";
    return `IPD Records | Range: ${formatDateUtil(fromDate)} to ${formatDateUtil(toDate)}`;
  }, [fromDate, toDate, isInvalidRange]);

  const willDelete = previewData?.will_delete || {};
  const previewIpdCount = Number(
    willDelete.ipd_records ?? previewData?.confirm_count ?? 0
  );
  const previewDischargeCount = Number(willDelete.discharge_records ?? 0);
  const previewDailyRoundCount = Number(willDelete.daily_rounds ?? 0);
  const previewBedsToFree = Number(previewData?.beds_to_free ?? 0);
  const previewProtectedRecords = Number(
    previewData?.records_protected_by_keeping_beds ?? 0
  );

  return (
    <div className="hp-page">
      <div className="hp-page-bg">
        <div className="hp-blob hp-animate-float -top-24 -left-28 h-80 w-80 bg-gradient-to-br from-indigo-400/70 via-fuchsia-400/60 to-sky-400/60" />
        <div
          className="hp-blob hp-animate-float top-10 -right-24 h-72 w-72 bg-gradient-to-br from-rose-400/50 via-amber-400/50 to-indigo-400/50"
          style={{ animationDelay: "-1.6s" }}
        />
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
              <Database className="text-indigo-600 h-8 w-8" />
              Manage IPD
            </h1>
            <p className="mt-1.5 text-sm text-gray-600">
              Select a date range or quick preset, download the IPD Excel backup report, and safely bulk-delete old IPD records.
            </p>
          </div>
        </div>

        {/* Last Delete Success Banner */}
        {lastDeleteResult && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start justify-between gap-3 text-emerald-900 shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={20} />
              <div className="text-sm">
                <div className="font-bold">Bulk IPD Deletion Completed</div>
                <div className="text-xs text-emerald-800 mt-1">
                  Range{" "}
                  <strong>
                    {formatDateUtil(lastDeleteResult.startDate)} to{" "}
                    {formatDateUtil(lastDeleteResult.endDate)}
                  </strong>
                  : Removed{" "}
                  <strong>
                    {lastDeleteResult.deleted?.ipd_records ?? lastDeleteResult.confirmCount}
                  </strong>{" "}
                  IPD record(s),{" "}
                  <strong>{lastDeleteResult.deleted?.discharge_records ?? 0}</strong>{" "}
                  discharge record(s),{" "}
                  <strong>{lastDeleteResult.deleted?.daily_rounds ?? 0}</strong> daily
                  round(s), and freed <strong>{lastDeleteResult.bedsFreed}</strong> bed(s).
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastDeleteResult(null)}
              className="text-emerald-700 hover:text-emerald-900 p-1 rounded-lg hover:bg-emerald-100"
              title="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 sm:p-6 hp-animate-pop">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 border-b pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                <FileSpreadsheet className="text-indigo-600" size={20} />
              </div>
              <div>
                <div className="text-xl font-bold text-gray-800">
                  IPD Report & Cleanup
                </div>
                <div className="text-xs text-gray-500">
                  Step 1: Choose dates &bull; Step 2: Download IPD Excel Report &bull; Step 3: Delete IPD Records
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 self-start sm:self-auto">
              <span
                className={`h-2 w-2 rounded-full ${
                  !fromDate || !toDate
                    ? "bg-amber-400"
                    : isInvalidRange
                    ? "bg-rose-500"
                    : loading
                    ? "bg-amber-500 animate-ping"
                    : dataLoadError
                    ? "bg-rose-500"
                    : "bg-emerald-500"
                }`}
              />
              {!fromDate || !toDate
                ? "Select Date Range"
                : isInvalidRange
                ? "Invalid Dates"
                : loading
                ? "Fetching IPDs..."
                : dataLoadError
                ? "Server Error"
                : `${filtered.length} IPD Matched`}
            </div>
          </div>

          {/* Quick Default Number / Range Presets */}
          <div className="mb-5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Quick Date Range Presets
            </label>
            <div className="flex flex-wrap gap-2">
              {DATE_PRESETS.map((preset) => {
                const isSelected = activePreset === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    disabled={loading || downloading || deleting}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 border disabled:opacity-50 ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/25"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200"
                    }`}
                  >
                    <Calendar size={13} />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Date Range Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center justify-between">
                <span>From Date</span>
                {fromDate && (
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    {formatDateUtil(fromDate)}
                  </span>
                )}
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => handleManualDateChange("from", e.target.value)}
                disabled={loading || downloading || deleting}
                className="w-full border rounded-lg px-4 py-2 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center justify-between">
                <span>To Date</span>
                {toDate && (
                  <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    {formatDateUtil(toDate)}
                  </span>
                )}
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => handleManualDateChange("to", e.target.value)}
                disabled={loading || downloading || deleting}
                className="w-full border rounded-lg px-4 py-2 bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
              />
            </div>
          </div>

          {/* Error Banner */}
          {dataLoadError && (
            <div className="mt-5 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start justify-between gap-3 text-rose-800">
              <div className="flex items-start gap-3">
                <AlertTriangle className="text-rose-600 shrink-0 mt-0.5" size={20} />
                <div>
                  <div className="font-semibold text-sm">Failed to Load IPD Records</div>
                  <div className="text-xs text-rose-600 mt-1">{dataLoadError}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={fetchIpdData}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg transition-colors shrink-0 flex items-center gap-1.5"
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          {/* Invalid Range Warning */}
          {isInvalidRange && (
            <div className="mt-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs font-medium">
              <AlertTriangle className="text-rose-600 shrink-0" size={18} />
              <span>
                <strong>From Date</strong> ({formatDateUtil(fromDate)}) cannot be later than{" "}
                <strong>To Date</strong> ({formatDateUtil(toDate)}).
              </span>
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-6 flex flex-wrap gap-3 items-center">
            <button
              type="button"
              onClick={handleDownloadReport}
              disabled={
                !fromDate ||
                !toDate ||
                isInvalidRange ||
                loading ||
                downloading ||
                filtered.length === 0
              }
              className="hp-glow-btn bg-gradient-to-r from-indigo-600 via-fuchsia-600 to-rose-600 text-white px-6 py-2.5 rounded-xl shadow-[0_12px_32px_rgba(99,102,241,0.35)] hover:shadow-[0_16px_48px_rgba(236,72,153,0.3)] transition-all duration-300 inline-flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloading ? (
                <>
                  <Loader2 size={18} className="animate-spin shrink-0" />
                  Generating Excel...
                </>
              ) : loading ? (
                <>
                  <Loader2 size={18} className="animate-spin shrink-0" />
                  Loading IPDs...
                </>
              ) : (
                <>
                  <Download size={18} className="shrink-0" />
                  Download IPD Report ({filtered.length})
                </>
              )}
            </button>

            {fromDate && toDate && !isInvalidRange && (
              <button
                type="button"
                onClick={() => {
                  setDownloadedRangeKey("");
                  fetchIpdData();
                }}
                disabled={loading || downloading || deleting}
                className="px-4 py-2.5 border border-gray-300 rounded-xl hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors inline-flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin text-indigo-600" : ""}
                />
                Refresh Data
              </button>
            )}

            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={clearFilters}
                disabled={loading || downloading || deleting}
                className="px-3.5 py-2.5 text-xs text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <XCircle size={15} />
                Clear
              </button>
            )}

            {/* Delete Button — Shown ONLY after the Excel report has been downloaded for this exact range */}
            {hasDownloadedCurrentRange && (
              <button
                type="button"
                onClick={handleOpenDeleteModal}
                disabled={loading || downloading || previewLoading || deleting}
                className="ml-auto bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl shadow-lg shadow-rose-500/30 transition-all duration-200 inline-flex items-center gap-2 font-semibold text-sm disabled:opacity-50"
              >
                {previewLoading ? (
                  <>
                    <Loader2 size={17} className="animate-spin shrink-0" />
                    Checking Delete Preview...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} className="shrink-0" />
                    Delete IPD Records
                  </>
                )}
              </button>
            )}
          </div>

          {/* Helper notice after download */}
          {hasDownloadedCurrentRange && (
            <div className="mt-4 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-900 text-xs">
              <ShieldAlert className="text-amber-600 shrink-0" size={18} />
              <span>
                Excel backup downloaded for{" "}
                <strong>
                  {formatDateUtil(fromDate)} to {formatDateUtil(toDate)}
                </strong>
                . Click <strong>Delete IPD Records</strong> to preview exact server counts and confirm permanent deletion.
              </span>
            </div>
          )}

          {/* Prompt or Summary Card */}
          {!fromDate || !toDate ? (
            <div className="mt-6 p-8 text-center bg-amber-50/60 border border-dashed border-amber-200 rounded-2xl">
              <Calendar className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <div className="text-base font-semibold text-amber-900">
                Select Date Range or Preset Above
              </div>
              <div className="text-xs text-amber-700 max-w-md mx-auto mt-1">
                Pick a quick preset (<strong>Weekly</strong>, <strong>Monthly</strong>,{" "}
                <strong>Yearly</strong>, etc.) or enter custom <strong>From Date</strong> and{" "}
                <strong>To Date</strong> to load IPD records and generate the backup Excel report.
              </div>
            </div>
          ) : !isInvalidRange ? (
            <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <div className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                    <Filter size={16} className="text-indigo-600" />
                    {rangeSummaryText}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Total Fetched:{" "}
                    <span className="font-semibold text-gray-700">{rawData.length}</span>{" "}
                    | Matched Date Range:{" "}
                    <span className="font-semibold text-indigo-600">
                      {filtered.length}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {loading ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full">
                      <Loader2 size={14} className="animate-spin" /> Fetching Records...
                    </span>
                  ) : filtered.length > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-full">
                      <CheckCircle2 size={14} /> Ready for Export ({filtered.length} records)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full">
                      <AlertTriangle size={14} /> No IPD Records Found
                    </span>
                  )}
                </div>
              </div>

              {/* Matched IPD Table Preview */}
              {!loading && filtered.length > 0 && (
                <div className="mt-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <div className="text-xs font-semibold text-gray-600">
                      Previewing {searchedRows.length} matched IPD record(s)
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => {
                          setSearchTerm(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder="Filter by name, ID, Sr No, mobile..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wide">
                        <tr>
                          <th className="px-3 py-2.5">ID / Sr No</th>
                          <th className="px-3 py-2.5">Patient Name</th>
                          <th className="px-3 py-2.5">Mobile</th>
                          <th className="px-3 py-2.5">Doctor</th>
                          <th className="px-3 py-2.5">Bed</th>
                          <th className="px-3 py-2.5">Admission</th>
                          <th className="px-3 py-2.5">Discharge</th>
                          <th className="px-3 py-2.5 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {paginatedRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-6 text-center text-gray-500"
                            >
                              No rows match &ldquo;{searchTerm}&rdquo;.
                            </td>
                          </tr>
                        ) : (
                          paginatedRows.map((r) => {
                            const pd =
                              r?.payment_details && !Array.isArray(r.payment_details)
                                ? r.payment_details
                                : null;
                            const hsd =
                              r?.hospital_service_data &&
                              typeof r.hospital_service_data === "object" &&
                              !Array.isArray(r.hospital_service_data)
                                ? r.hospital_service_data
                                : null;
                            const totalAmt = Number(
                              pd?.total_amount ?? hsd?.gross_total ?? 0
                            );
                            const isDischarged =
                              Boolean(r?.is_discharge) ||
                              r?.is_discharge === 1 ||
                              r?.is_discharge === "1" ||
                              r?.is_discharge === "true" ||
                              r?.is_discharge === true;

                            return (
                              <tr key={r.id} className="hover:bg-slate-50/80">
                                <td className="px-3 py-2 font-medium text-gray-800 whitespace-nowrap">
                                  #{r.id}
                                  {r.sr_no ? ` / ${r.sr_no}` : ""}
                                </td>
                                <td className="px-3 py-2 font-semibold text-gray-900">
                                  {r?.patient_name || r?.name || "-"}
                                </td>
                                <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                                  {r?.mobile || r?.mobile_no || "-"}
                                </td>
                                <td className="px-3 py-2 text-gray-700">
                                  {r?.doctor_data?.doctor_name ||
                                    r?.doctor_data?.name ||
                                    r?.doctor_name ||
                                    "-"}
                                </td>
                                <td className="px-3 py-2 text-gray-700 whitespace-nowrap">
                                  {getBedNameForIpd(r) || "-"}
                                </td>
                                <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                                  {formatAdmissionDateForIpd(r?.datetime_admission) ||
                                    "-"}
                                </td>
                                <td className="px-3 py-2 whitespace-nowrap">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                      isDischarged
                                        ? "bg-emerald-50 text-emerald-700"
                                        : "bg-amber-50 text-amber-700"
                                    }`}
                                  >
                                    {formatDischargeDateForIpd(r)}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-right font-semibold text-gray-800 whitespace-nowrap">
                                  ₹{totalAmt.toLocaleString("en-IN")}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                      <span>
                        Page <strong>{safePage}</strong> of{" "}
                        <strong>{totalPages}</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={safePage <= 1}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 disabled:opacity-40"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentPage((p) => Math.min(totalPages, p + 1))
                          }
                          disabled={safePage >= totalPages}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 disabled:opacity-40"
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Bulk Delete Preview & Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <Trash2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-rose-950">
                    Confirm Bulk IPD Deletion
                  </h3>
                  <p className="text-xs text-rose-700">
                    {formatDateUtil(fromDate)} to {formatDateUtil(toDate)} (inclusive)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!deleting) setDeleteModalOpen(false);
                }}
                disabled={deleting}
                className="p-1.5 text-rose-700 hover:bg-rose-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {previewLoading && !previewData ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-gray-600">
                  <Loader2 size={28} className="animate-spin text-rose-600" />
                  <span className="text-sm font-medium">
                    Loading server deletion preview...
                  </span>
                </div>
              ) : (
                <>
                  {deleteModalError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                      <AlertTriangle
                        size={16}
                        className="text-rose-600 shrink-0 mt-0.5"
                      />
                      <div className="flex-1">{deleteModalError}</div>
                    </div>
                  )}

                  {previewData && (
                    <>
                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                          <div className="text-xl font-extrabold text-rose-700">
                            {previewIpdCount}
                          </div>
                          <div className="text-[11px] font-semibold text-rose-900 mt-0.5">
                            IPD Records
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                          <div className="text-xl font-extrabold text-rose-700">
                            {previewDischargeCount}
                          </div>
                          <div className="text-[11px] font-semibold text-rose-900 mt-0.5">
                            Discharges
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                          <div className="text-xl font-extrabold text-rose-700">
                            {previewDailyRoundCount}
                          </div>
                          <div className="text-[11px] font-semibold text-rose-900 mt-0.5">
                            Daily Rounds
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-slate-500">Beds to Set Vacant</div>
                          <div className="text-base font-bold text-slate-800 mt-0.5">
                            {previewBedsToFree}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                          <div className="text-emerald-700">
                            Protected Historical IPDs
                          </div>
                          <div className="text-base font-bold text-emerald-900 mt-0.5">
                            {previewProtectedRecords}
                          </div>
                        </div>
                      </div>

                      {Array.isArray(previewData.unreadable_date_rows) &&
                        previewData.unreadable_date_rows.length > 0 && (
                          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                            Note: <strong>{previewData.unreadable_date_rows.length}</strong>{" "}
                            row(s) had unreadable admission dates and were skipped.
                          </div>
                        )}

                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <AlertTriangle size={14} className="text-amber-600" />
                          Permanent Action — Cannot Be Undone
                        </div>
                        <p className="text-amber-800">
                          This permanently removes the IPD records, service links, daily
                          rounds, and linked discharge records above. Bed rows stay
                          intact (unused beds become vacant) and Medical Certificates are
                          not affected.
                        </p>
                      </div>

                      {Number(previewData.confirm_count ?? 0) === 0 && (
                        <div className="p-3 bg-slate-100 rounded-xl text-xs text-slate-700 text-center font-medium">
                          No deletable IPD records found on the server for this date range.
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
                className="px-4 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={
                  previewLoading ||
                  deleting ||
                  !previewData ||
                  Number(previewData.confirm_count ?? 0) <= 0
                }
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-md shadow-rose-500/25 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Permanently Delete ({previewData?.confirm_count ?? 0})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
