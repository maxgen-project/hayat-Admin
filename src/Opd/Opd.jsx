import { useEffect, useState, useCallback, useRef } from "react";
import {
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Printer,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  getOpds,
  getOpdById,
  updateOpd,
  opdPaymentDetails,
} from "../services/opd.services";
import AccessRestrictedModal from "../components/AccessRestrictedModal";
import { formatDate, parseDate } from "../utils/dateUtils";

/* ------------------ Helpers ------------------ */
const extractId = (item) => item?.id || item?._id;

const formatDateSlash = (rawDate) => {
  if (!rawDate) return "";
  const formatted = formatDate(rawDate);
  return formatted ? formatted.replace(/-/g, "/") : rawDate;
};

const extractOpdDateTime = (opd) => {
  let dateStr = "";
  let timeStr = "";

  if (opd?.time) {
    const rawTime = String(opd.time).trim();
    const ampmMatch = rawTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
    if (ampmMatch) {
      const [, h, m, p] = ampmMatch;
      timeStr = `${String(parseInt(h, 10)).padStart(2, "0")}:${m} ${p.toUpperCase()}`;
    } else {
      const match24 = rawTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
      if (match24) {
        let [, h, m] = match24;
        let hour = parseInt(h, 10);
        const period = hour >= 12 ? "PM" : "AM";
        hour = hour % 12 || 12;
        timeStr = `${String(hour).padStart(2, "0")}:${m} ${period}`;
      } else {
        timeStr = rawTime;
      }
    }
  }

  const candidates = [opd?.date, opd?.datetime, opd?.created_at].filter(Boolean);
  for (const candidate of candidates) {
    const parsed = parseDate(candidate);
    if (parsed && !isNaN(parsed.getTime())) {
      if (!dateStr) {
        const dd = String(parsed.getDate()).padStart(2, "0");
        const mm = String(parsed.getMonth() + 1).padStart(2, "0");
        const yyyy = parsed.getFullYear();
        dateStr = `${dd}/${mm}/${yyyy}`;
      }
      if (!timeStr) {
        const rawStr = String(candidate).trim();
        const hasTime = /(?:\s|T)\d{1,2}:\d{2}/.test(rawStr) || /\d{1,2}:\d{2}\s*(AM|PM)/i.test(rawStr);
        if (hasTime) {
          let hours = parsed.getHours();
          const minutes = String(parsed.getMinutes()).padStart(2, "0");
          const period = hours >= 12 ? "PM" : "AM";
          hours = hours % 12 || 12;
          timeStr = `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
        }
      }
    }
  }

  if (!dateStr && opd?.date) {
    dateStr = formatDateSlash(opd.date);
  }

  return { date: dateStr, time: timeStr };
};

const getTodayDateString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

// HTML <input type="date"> gives yyyy-mm-dd. Backend expects dd-mm-yyyy.
const toBackendDate = (isoDate) => {
  if (!isoDate) return "";
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}-${mm}-${yyyy}`;
};

/* ------------------------------------------------------------------
 * CONFIRMED backend params (verified against live responses):
 *   - page, page_size
 *   - start_date, end_date  → format dd-mm-yyyy
 *   - patient_name          → partial match on patient name
 *   - mobile_number         → exact match on mobile number
 *   - search                → matches sr_no (Serial Number)
 * ------------------------------------------------------------------ */
const SEARCH_PARAM_MAP = {
  patient_name: "patient_name",
  mobile_number: "mobile_number",
  hid: "id", // matches sr_no, not opd.id — see chat note
};

export default function Opd() {
  const navigate = useNavigate();

  /* ------------------ State ------------------ */
  const [opds, setOpds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // search & filter
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchType, setSearchType] = useState("patient_name");
  const [fromDate, setFromDate] = useState(getTodayDateString());
  const [toDate, setToDate] = useState(getTodayDateString());

  const itemsPerPage = 10;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Collection Summary — comes straight from the API response.
  // NOTE: backend's `summary` object returns grand_total / cash_total /
  // upi_total / today_total / monthly_total — there is no aggregate
  // "remaining" field. Since we only fetch the current page, "Remaining"
  // below reflects just the visible page's records, not the whole
  // filtered set. Ask backend to add a remaining_total to `summary`
  // if you need this accurate across all pages/dates.
  const [apiSummary, setApiSummary] = useState({
    grandTotal: 0,
    cash: 0,
    upi: 0,
    remaining: 0,
  });

  // Payment details fetched from /opd_payment_details/
  const [paymentDetails, setPaymentDetails] = useState([]);
  const [paymentDetailsLoading, setPaymentDetailsLoading] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  useEffect(() => {
    console.log("paymentDetails", paymentDetails?.data?.data[0]?.remaining_amount)
  }, [paymentDetails])
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);

  /* ------------------------------------------------------------------
   * Smart Search with Input-Type Optimization:
   * - Pure String (Letters/Name) -> Only calls Name API (Priority 1)
   * - Digits/Phone/ID -> Only calls UHID (Priority 2) & Mobile (Priority 3)
   * - Explicit UHID ("HP...") -> Only calls UHID API
   * - Mixed -> Calls Name, then UHID/Mobile if digits present
   * 
   * In addition, stale in-flight requests are automatically aborted
   * via AbortController for instant, snappy response times.
   * ------------------------------------------------------------------ */
  const fetchPage = useCallback(
    async (page) => {
      const currentRequestId = ++requestIdRef.current;

      // Abort previous in-flight request if user is still typing
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      const signal = abortController.signal;

      setLoading(true);
      setError(null);
      try {
        const query = debouncedSearch.trim();

        if (query) {
          const digitsOnly = query.replace(/\D/g, "");
          const isExplicitUhid = /^[hH][pP][-\s]*\d+$/.test(query);
          const isNumeric = /^\+?[\d\s-]+$/.test(query) && digitsOnly.length > 0;
          const isPureText = /^[a-zA-Z\s.]+$/.test(query);

          const promises = [];

          if (isExplicitUhid) {
            // Case 1: Explicit UHID like "HP9636" or "hp 120" -> ONLY query UHID
            const cleanUhid = query.replace(/^[hH][pP][-\s]*/, "").trim();
            promises.push(
              getOpds({ page, page_size: itemsPerPage, id: cleanUhid }, { signal })
                .then(async (res) => {
                  if ((res?.data?.data || []).length === 0) {
                    try {
                      const fallbackRes = await getOpds({ page, page_size: itemsPerPage, search: cleanUhid }, { signal });
                      if ((fallbackRes?.data?.data || []).length > 0) return { type: "uhid", res: fallbackRes };
                    } catch { }
                  }
                  return { type: "uhid", res };
                })
                .catch(() => null)
            );
          } else if (isPureText) {
            // Case 2: Pure Text/Name (e.g. "Ramesh", "Pooja", "Dr. Amit") -> ONLY query Name (Priority 1)
            promises.push(
              getOpds({ page, page_size: itemsPerPage, patient_name: query }, { signal })
                .then((res) => ({ type: "name", res }))
                .catch(() => null)
            );
          } else if (isNumeric) {
            // Case 3: Numbers (e.g. "9876543210" or "9636") -> Query UHID (Priority 2) & Mobile (Priority 3)
            // UHID search (Priority 2)
            promises.push(
              getOpds({ page, page_size: itemsPerPage, id: digitsOnly }, { signal })
                .then(async (res) => {
                  if ((res?.data?.data || []).length === 0) {
                    try {
                      const fallbackRes = await getOpds({ page, page_size: itemsPerPage, search: digitsOnly }, { signal });
                      if ((fallbackRes?.data?.data || []).length > 0) return { type: "uhid", res: fallbackRes };
                    } catch { }
                  }
                  return { type: "uhid", res };
                })
                .catch(() => null)
            );

            // Mobile number search (Priority 3)
            promises.push(
              getOpds({ page, page_size: itemsPerPage, mobile_number: digitsOnly }, { signal })
                .then((res) => ({ type: "mobile", res }))
                .catch(() => null)
            );
          } else {
            // Case 4: Mixed (Alphanumeric like "Patient 1", "Room 4")
            promises.push(
              getOpds({ page, page_size: itemsPerPage, patient_name: query }, { signal })
                .then((res) => ({ type: "name", res }))
                .catch(() => null)
            );

            if (digitsOnly.length > 0) {
              promises.push(
                getOpds({ page, page_size: itemsPerPage, id: digitsOnly }, { signal })
                  .then((res) => ({ type: "uhid", res }))
                  .catch(() => null)
              );
            }

            if (digitsOnly.length >= 5) {
              promises.push(
                getOpds({ page, page_size: itemsPerPage, mobile_number: digitsOnly }, { signal })
                  .then((res) => ({ type: "mobile", res }))
                  .catch(() => null)
              );
            }
          }

          const results = await Promise.all(promises);

          if (currentRequestId !== requestIdRef.current || signal.aborted) return;

          let nameRecords = [];
          let uhidRecords = [];
          let mobileRecords = [];
          let primarySummary = null;
          let maxCount = 0;

          for (const item of results) {
            if (!item || !item.res) continue;
            const records = (item.res.data?.data || []).filter((o) => !o.is_delete);
            const count = item.res.data?.count || records.length;
            if (count > maxCount) maxCount = count;

            if (item.res.data?.summary && !primarySummary) {
              primarySummary = item.res.data.summary;
            }

            if (item.type === "name") nameRecords = records;
            else if (item.type === "uhid") uhidRecords = records;
            else if (item.type === "mobile") mobileRecords = records;
          }

          const seenIds = new Set();
          const mergedRecords = [];

          // 1st Priority: Patient Name
          for (const rec of nameRecords) {
            const id = extractId(rec);
            if (id && !seenIds.has(id)) {
              seenIds.add(id);
              mergedRecords.push(rec);
            }
          }

          // 2nd Priority: UHID
          for (const rec of uhidRecords) {
            const id = extractId(rec);
            if (id && !seenIds.has(id)) {
              seenIds.add(id);
              mergedRecords.push(rec);
            }
          }

          // 3rd Priority: Mobile Number
          for (const rec of mobileRecords) {
            const id = extractId(rec);
            if (id && !seenIds.has(id)) {
              seenIds.add(id);
              mergedRecords.push(rec);
            }
          }

          setOpds(mergedRecords);
          const finalCount = Math.max(mergedRecords.length, maxCount);
          setTotalCount(finalCount);
          setTotalPages(Math.max(1, Math.ceil(finalCount / itemsPerPage)));

          const summary = primarySummary || {};
          const grandTotal = summary.grand_total ?? 0;
          const cash = summary.cash_total ?? 0;
          const upi = summary.upi_total ?? 0;
          const remaining = grandTotal - (cash + upi);

          setApiSummary({
            grandTotal,
            cash,
            upi,
            remaining,
          });
        } else {
          // Standard date-range filtered fetch
          const params = { page, page_size: itemsPerPage };
          if (fromDate && toDate) {
            params.start_date = toBackendDate(fromDate);
            params.end_date = toBackendDate(toDate);
          }

          const res = await getOpds(params, { signal });
          if (currentRequestId !== requestIdRef.current || signal.aborted) return;

          const data = res.data;
          const records = (data.data || []).filter((o) => !o.is_delete);
          const count = data.count || 0;
          const summary = data.summary || {};

          setOpds(records);
          setTotalCount(count);
          setTotalPages(Math.max(1, Math.ceil(count / itemsPerPage)));

          const grandTotal = summary.grand_total ?? 0;
          const cash = summary.cash_total ?? 0;
          const upi = summary.upi_total ?? 0;
          const remaining = grandTotal - (cash + upi);

          setApiSummary({
            grandTotal,
            cash,
            upi,
            remaining,
          });
        }
      } catch (err) {
        if (signal.aborted || currentRequestId !== requestIdRef.current) return;
        console.error(err);
        setError("Failed to fetch OPD records");
        setOpds([]);
        setTotalCount(0);
        setTotalPages(0);
      } finally {
        if (currentRequestId === requestIdRef.current && !signal.aborted) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, fromDate, toDate],
  );

  // Refetch page 1 whenever filters change (search or dates)
  useEffect(() => {
    setCurrentPage(1);
    fetchPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, fromDate, toDate]);

  /* ------------------------------------------------------------------
   * Fetch OPD payment details and store them in state.
   * ------------------------------------------------------------------ */
  const fetchOpdPaymentDetails = useCallback(async () => {
    setPaymentDetailsLoading(true);
    try {
      const data = await opdPaymentDetails();
      setPaymentDetails(data);
    } catch (err) {
      console.error("Failed to fetch OPD payment details", err);
    } finally {
      setPaymentDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOpdPaymentDetails();
  }, [fetchOpdPaymentDetails]);

  /* ------------------ Pagination Handlers ------------------ */
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      fetchPage(newPage); // <-- only this ONE page is fetched
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ------------------ Print Function ------------------ */
  const handlePrintDetail = async (opdId) => {
    try {
      const res = await getOpdById(opdId);
      let opd = res.data;
      const opdDateTime = extractOpdDateTime(opd);

      const amountInWords = (num) => {
        const a = [
          "",
          "One ",
          "Two ",
          "Three ",
          "Four ",
          "Five ",
          "Six ",
          "Seven ",
          "Eight ",
          "Nine ",
          "Ten ",
          "Eleven ",
          "Twelve ",
          "Thirteen ",
          "Fourteen ",
          "Fifteen ",
          "Sixteen ",
          "Seventeen ",
          "Eighteen ",
          "Nineteen ",
        ];
        const b = [
          "",
          "",
          "Twenty",
          "Thirty",
          "Forty",
          "Fifty",
          "Sixty",
          "Seventy",
          "Eighty",
          "Ninety",
        ];
        if ((num = num.toString()).length > 9) return "overflow";
        let n = ("000000000" + num)
          .substr(-9)
          .match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
        if (!n) return "";
        let str = "";
        str +=
          n[1] != 0
            ? (a[Number(n[1])] || b[n[1][0]] + " " + a[n[1][1]]) + "Crore "
            : "";
        str +=
          n[2] != 0
            ? (a[Number(n[2])] || b[n[2][0]] + " " + a[n[2][1]]) + "Lakh "
            : "";
        str +=
          n[3] != 0
            ? (a[Number(n[3])] || b[n[3][0]] + " " + a[n[3][1]]) + "Thousand "
            : "";
        str +=
          n[4] != 0
            ? (a[Number(n[4])] || b[n[4][0]] + " " + a[n[4][1]]) + "Hundred "
            : "";
        str +=
          n[5] != 0
            ? (str != "" ? "and " : "") +
            (a[Number(n[5])] || b[n[5][0]] + " " + a[n[5][1]]) +
            "Rupees Only"
            : "Rupees Only";
        return str;
      };

      const printWindow = window.open("", "_blank", "width=900,height=650");

      printWindow.document.write(`
      <html>
        <head>
          <title>OPD Receipt - ${opd.patient_name}</title>
          <style>
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
              box-sizing: border-box;
            }
            @page { margin: 10mm; size: auto; }
            html, body {
              margin: 0;
              padding: 0;
            }
            body { 
              font-family: Arial, Helvetica, sans-serif; 
              font-size: 14px; 
              color: #000; 
              padding: 15px; 
            }
            .top-spacer { height: 40px; }

            .receipt-box {
              border: 1px solid #000 !important;
            }
            .header-row { display: flex; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid #000 !important; }
            .header-left, .header-right { font-size: 14px; font-weight: 500; color: #000; }
            .header-right { text-align: right; }
            .header-left div, .header-right div { margin-bottom: 2px; }

            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
            }
            colgroup col.col-sr { width: 15%; }
            colgroup col.col-service { width: 60%; }
            colgroup col.col-amount { width: 25%; }

            th {
              background-color: #a8a7a7 !important;
              color: #000 !important;
              padding: 8px;
              border: 1px solid #000 !important;
              font-weight: 500;
              font-size: 14px;
            }
            td {
              padding: 8px;
              border: 1px solid #000 !important;
              text-align: center;
              font-size: 14px;
              color: #000;
            }
            tbody tr:last-child td {
              border-bottom: 1px solid #000 !important;
            }
            .text-left { text-align: left; }

            .details-section { padding: 10px 14px; font-size: 14px; border-top: 1px solid #000 !important; }
            .details-section div { margin-bottom: 4px; font-weight: 500; color: #000; }

           .signature-area { 
              position: fixed;
              bottom: 15mm;
              right: 10mm;
              text-align: right;
            }
            .signature-line { display: inline-block; border-top: 1.5px solid #000; width: 160px; margin-bottom: 4px; }
            .signature-label { font-weight: 500; color: #000; font-size: 14px; letter-spacing: 0.5px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="top-spacer"></div>

          <div class="receipt-box">
            <div class="header-row">
              <div class="header-left">
                <div>(${opd.sr_no ? String(opd.sr_no).padStart(2, "0") : (opd.id ? String(opd.id).padStart(2, "0") : "01")}) ${opd.patient_name} (${opd.age}/${opd.gender?.toLowerCase()})</div>
                <div>${opd.mobile_no}</div>
              </div>
              <div class="header-right">
                <div>DATE: ${opdDateTime.date}${opdDateTime.time ? ` ${opdDateTime.time}` : ""}</div>
                <div>${opd.address || "-"}</div>
              </div>
            </div>

            <table>
              <colgroup>
                <col class="col-sr" />
                <col class="col-service" />
                <col class="col-amount" />
              </colgroup>
              <thead>
                <tr>
                  <th>Sr. No</th>
                  <th>Services Particulars</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                ${opd.service_id
          ?.map(
            (service, index) => `
                    <tr>
                      <td>${index + 1}</td>
                      <td>${service.service_name}</td>
                      <td>Rs. ${service.service_price?.toFixed(2)}</td>
                    </tr>
                  `,
          )
          .join("") || ""
        }
              </tbody>
            </table>

            <div class="details-section">
              <div>IN WORDS: ${amountInWords(opd.total_amount || 0)}</div>
              <div>BILLED AMOUNT: ₹${opd.total_amount?.toFixed(2)}/-</div>
              <div>RECEIVED AMOUNT: ₹${opd.total_amount?.toFixed(2)}/-</div>
              <div>PAYMENT METHOD: cash</div>
              <div>DOCTOR: Dr ${opd.doctor_data?.doctor_name}</div>
            </div>
          </div>

          <div class="signature-area">
            <div class="signature-line"></div>
            <div class="signature-label">SIGNATURE</div>
          </div>
        </body>
      </html>
    `);

      printWindow.document.close();
    } catch (err) {
      console.error("Print failed", err);
      alert("Unable to print OPD details");
    }
  };

  /* ------------------ Delete ------------------ */
  const handleDelete = async (opd) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    if (!window.confirm("Are you sure you want to delete this Opd?")) return;
    const id = extractId(opd);

    try {
      await updateOpd(id, { is_delete: true });
      // Refresh current page only — not the whole dataset
      fetchPage(currentPage);
    } catch (err) {
      console.error("Delete failed", err);
      alert("Failed to delete OPD");
    }
  };

  const actionButtons = (opd) => {
    const role = localStorage.getItem("role");
    const buttons = [
      {
        label: "Update",
        icon: Pencil,
        color: "bg-sky-400 hover:bg-sky-500",
        onClick: () => navigate(`/opd-update/${extractId(opd)}`),
      },
      {
        label: "Print Detail",
        icon: Printer,
        color: "bg-green-500 hover:bg-green-600",
        onClick: () => handlePrintDetail(extractId(opd)),
      },
      {
        label: "Prescription",
        icon: Pencil,
        color: "bg-blue-600 hover:bg-blue-700",
        onClick: () => navigate(`/opd-prescription/${extractId(opd)}`),
      },
      {
        label: "Visit Pad",
        icon: Pencil,
        color: "bg-blue-700 hover:bg-blue-800",
        onClick: () => navigate(`/opd-visit/${extractId(opd)}`),
      },
      {
        label: "Delete",
        icon: Trash2,
        color: "bg-red-500 hover:bg-red-600",
        onClick: () => handleDelete(opd),
      },
    ];

    return buttons;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold text-gray-800">OPD Management</h1>
          <button
            onClick={() => navigate("/add-opd")}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg"
          >
            + Add OPD
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex-1 min-w-[300px] flex gap-2">
              {/* Search dropdown commented out — smart search now queries Name, UHID, and Mobile simultaneously */}
              {/* <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="patient_name">Patient Name</option>
                <option value="mobile_number">Mobile Number</option>
                <option value="hid">Serial No / UHID</option>
              </select> */}

              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search by Patient Name, UHID, or Mobile Number..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 pl-4 pr-9 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-full hover:bg-gray-100 transition-colors text-sm font-bold"
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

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

        {/* Collection Summary Dashboard */}
        <div className="relative">
          {loading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-2xl">
              <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          <div className="flex justify-between items-end mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {search.trim() ? "Search Results" : "Today's Collection"}
              </h2>
              <p className="text-gray-500 text-xs font-medium mt-0.5">
                {search.trim() ? "All dates included" : "Filtered data"} •{" "}
                {totalCount} patients
              </p>
            </div>
            <div className="flex gap-2">
              {localStorage.getItem("role") !== "accountant" && (
                <button onClick={() => navigate("/payment-history")} className="flex items-center gap-2 text-blue-600 font-semibold text-xs border border-blue-200 bg-white hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-all">
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    ></path>
                  </svg>
                  Payments
                </button>
              )}
              {localStorage.getItem("role") !== "accountant" && (
                <button
                  onClick={() => navigate("/payment-history")}
                  className="flex items-center gap-1 text-gray-500 hover:text-blue-600 text-xs font-semibold px-3 py-1.5 transition-all"
                >
                  Full History &rarr;
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center border border-blue-100 text-blue-600 font-bold text-lg">
                ₹
              </div>
              <div>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                  Grand Total
                </p>
                <h3 className="text-blue-700 text-xl font-bold leading-none mt-1">
                  ₹{apiSummary.grandTotal.toLocaleString("en-IN")}
                </h3>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center border border-green-100">
                <svg
                  className="w-5 h-5 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                  ></path>
                </svg>
              </div>
              <div>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                  Cash
                </p>
                <h3 className="text-green-700 text-xl font-bold leading-none mt-1">
                  ₹{apiSummary.cash.toLocaleString("en-IN")}
                </h3>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center border border-purple-100">
                <svg
                  className="w-5 h-5 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                  ></path>
                </svg>
              </div>
              <div>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                  UPI
                </p>
                <h3 className="text-purple-700 text-xl font-bold leading-none mt-1">
                  ₹{apiSummary.upi.toLocaleString("en-IN")}
                </h3>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center border border-red-100">
                <svg
                  className="w-5 h-5 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6"
                  ></path>
                </svg>
              </div>
              <div>
                <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                  Remaining
                </p>
                <h3 className="text-red-700 text-xl font-bold leading-none mt-1">
                  ₹{Math.floor(paymentDetails?.data?.data[0]?.remaining_amount) || '00'}
                </h3>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-md">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg
                    className="h-5 w-5 text-red-400"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
                <table className="min-w-full table-fixed divide-y divide-gray-200">
                  <thead>
                    <tr className="bg-gradient-to-r from-purple-50 to-indigo-50">
                      <th className="w-20 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        UHid
                      </th>
                      <th className="w-16 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        SR
                      </th>
                      <th className="w-48 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Patient
                      </th>
                      <th className="w-40 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Date Time
                      </th>
                      <th className="w-48 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Services
                      </th>
                      <th className="w-44 px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="bg-white divide-y divide-gray-100">
                    {loading ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="py-8 text-center text-sm text-gray-500 italic"
                        >
                          <div className="flex justify-center items-center">
                            <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mr-2"></div>
                            Loading data...
                          </div>
                        </td>
                      </tr>
                    ) : opds.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="py-8 text-center text-sm text-gray-500"
                        >
                          {debouncedSearch.trim()
                            ? `No patients found matching "${debouncedSearch}".`
                            : "No matching records found for the selected filters."}
                        </td>
                      </tr>
                    ) : (
                      opds.map((opd) => (
                        <tr
                          key={extractId(opd)}
                          className="hover:bg-purple-50/50 transition-colors group"
                        >
                          <td className="px-4 py-3 text-xs text-gray-500 font-medium">
                            {extractId(opd)}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500 font-medium">
                            {opd.sr_no}
                          </td>
                          <td
                            className="px-4 py-3 text-sm font-semibold text-gray-800 truncate"
                            title={opd.patient_name}
                          >
                            {opd.patient_name || "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            {formatDateSlash(opd.date) || "-"}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">
                            <div className="flex flex-wrap gap-1">
                              {opd.service_id?.map((s, i) => (
                                <span
                                  key={i}
                                  className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-[10px] font-medium border border-blue-100"
                                >
                                  {s.service_name}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              {actionButtons(opd).map((btn, i) => (
                                <button
                                  key={i}
                                  onClick={btn.onClick}
                                  className={`${btn.color} text-white text-[10px] uppercase font-medium px-2.5 py-1.5 rounded-md shadow-sm hover:brightness-110 active:scale-95 transition-all flex items-center gap-1`}
                                  title={btn.label}
                                >
                                  {btn.label}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Pagination Controls — only shown when there's more than one page */}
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
                    else if (currentPage >= totalPages - 2)
                      pageNum = totalPages - 4 + i;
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
            <div className="text-center text-sm text-gray-600 py-2">
              Showing all {totalCount} records
            </div>
          )}
        </div>
      </div>
      {/* Access Restricted Modal */}
      <AccessRestrictedModal
        isOpen={isAccessModalOpen}
        onClose={() => setIsAccessModalOpen(false)}
        title="Access Restricted"
        message="Accountant and Lab roles do not have permission to delete OPD records."
      />
    </div>
  );
}
