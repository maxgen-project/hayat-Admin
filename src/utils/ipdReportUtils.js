import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

/**
 * Robust date parser supporting DD-MM-YYYY, YYYY-MM-DD, and ISO/time strings
 * without month/day swap issues.
 */
export const parseDateString = (input) => {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }

  const s = String(input).trim();
  if (!s) return null;

  // 1. DD-MM-YYYY or DD/MM/YYYY with optional time
  const ddmmyyyyRegex = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+(.*))?$/;
  const ddmmyyyyMatch = s.match(ddmmyyyyRegex);
  if (ddmmyyyyMatch) {
    const day = parseInt(ddmmyyyyMatch[1], 10);
    const month = parseInt(ddmmyyyyMatch[2], 10) - 1;
    const year = parseInt(ddmmyyyyMatch[3], 10);
    const timeStr = ddmmyyyyMatch[4] ? ddmmyyyyMatch[4].trim() : "";

    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (timeStr) {
      const isPm = /pm$/i.test(timeStr);
      const isAm = /am$/i.test(timeStr);
      const cleanTime = timeStr.replace(/(am|pm)/i, "").trim();
      const timeParts = cleanTime.split(":").map((t) => parseInt(t, 10));

      if (!isNaN(timeParts[0])) hours = timeParts[0];
      if (!isNaN(timeParts[1])) minutes = timeParts[1];
      if (!isNaN(timeParts[2])) seconds = timeParts[2];

      if (isPm && hours < 12) hours += 12;
      if (isAm && hours === 12) hours = 0;
    }

    const dateObj = new Date(year, month, day, hours, minutes, seconds);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj;
    }
  }

  // 2. YYYY-MM-DD or YYYY/MM/DD with optional time
  const yyyymmddRegex = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s]+(.*))?$/;
  const yyyymmddMatch = s.match(yyyymmddRegex);
  if (yyyymmddMatch) {
    const year = parseInt(yyyymmddMatch[1], 10);
    const month = parseInt(yyyymmddMatch[2], 10) - 1;
    const day = parseInt(yyyymmddMatch[3], 10);
    const timeStr = yyyymmddMatch[4] ? yyyymmddMatch[4].trim() : "";

    let hours = 0;
    let minutes = 0;
    let seconds = 0;

    if (timeStr) {
      const isPm = /pm$/i.test(timeStr);
      const isAm = /am$/i.test(timeStr);
      const cleanTime = timeStr.replace(/(am|pm|z)/i, "").trim();
      const timeParts = cleanTime.split(":").map((t) => parseInt(t, 10));

      if (!isNaN(timeParts[0])) hours = timeParts[0];
      if (!isNaN(timeParts[1])) minutes = timeParts[1];
      if (!isNaN(timeParts[2])) seconds = timeParts[2];

      if (isPm && hours < 12) hours += 12;
      if (isAm && hours === 12) hours = 0;
    }

    const dateObj = new Date(year, month, day, hours, minutes, seconds);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj;
    }
  }

  // 3. Fallback to standard JS Date parsing
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d;

  // 4. Fallback for ISO space-to-T
  if (s.includes(" ") && s.includes(":")) {
    const isoLike = s.replace(" ", "T");
    const d2 = new Date(isoLike);
    if (!Number.isNaN(d2.getTime())) return d2;
  }

  return null;
};

/**
 * Extracts the primary Date object from a record across common API fields.
 */
export const detectDateValue = (row) => {
  if (!row) return null;

  const candidates = [
    row?.date,
    row?.datetime_admission,
    row?.date_time,
    row?.datetime,
    row?.datetime_discharge,
    row?.admission_date,
    row?.discharge_date,
    row?.visit_date,
    row?.appointment_date,
    row?.issue_date,
    row?.created_at,
    row?.created,
    row?.createdAt,
    row?.updated_at,
  ];

  for (const c of candidates) {
    if (!c) continue;
    const parsed = parseDateString(c);
    if (parsed) return parsed;
  }

  return null;
};

/**
 * Formats a Date as YYYY-MM-DD in local timezone (for <input type="date">).
 */
export const toIsoDateInput = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Converts YYYY-MM-DD to DD-MM-YYYY for backend APIs.
 */
export const toBackendDate = (isoDate) => {
  if (!isoDate) return "";
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  const [yyyy, mm, dd] = parts;
  return `${dd}-${mm}-${yyyy}`;
};

export const getBedNameForIpd = (r) => {
  const b = r?.bed_data;
  if (b && typeof b === "object") {
    if (b.name && b.bed_number) return `${b.name}-${b.bed_number}`;
    return b.name || b.bed_number || "";
  }
  return r?.bed_no ? String(r.bed_no) : "";
};

export const formatAdmissionDateForIpd = (val) => {
  if (!val) return "";
  return String(val).replace(/\s+/g, " ").trim();
};

export const formatDischargeDateForIpd = (r) => {
  const isDischarged =
    Boolean(r?.is_discharge) ||
    r?.is_discharge === 1 ||
    r?.is_discharge === "1" ||
    r?.is_discharge === "true" ||
    r?.is_discharge === true;
  if (!isDischarged && !r?.datetime_discharge) return "Not Discharged";
  if (!r?.datetime_discharge) return isDischarged ? "Discharged" : "Not Discharged";
  return String(r.datetime_discharge).replace(/\s+/g, " ").trim();
};

export const getPaymentSlotForIpd = (r, idx) => {
  const pd = r?.payment_details;
  const payments = pd && !Array.isArray(pd) && Array.isArray(pd.payments) ? pd.payments : [];
  if (!payments[idx]) {
    return { amount: "", mode: "", date: "", staffName: "", isReceived: "" };
  }
  const p = payments[idx];
  const amount =
    p?.amount !== undefined && p?.amount !== null && p?.amount !== "" ? Number(p.amount) : "";
  const mode = p?.payment_mode || "";
  const date = p?.payment_date_time || "";
  let staffName = "";
  if (p?.staff_data && typeof p.staff_data === "object") {
    staffName = p.staff_data.staff_name || p.staff_data.name || "";
  } else if (typeof p?.staff_data === "string") {
    staffName = p.staff_data;
  } else if (p?.staff_name) {
    staffName = p.staff_name;
  }
  let isReceived = "";
  if (p?.is_received !== undefined && p?.is_received !== null && p?.is_received !== "") {
    const val = p.is_received;
    if (val === true || val === "true" || val === 1 || val === "Yes") isReceived = "Yes";
    else if (val === false || val === "false" || val === 0 || val === "No") isReceived = "No";
    else isReceived = String(val);
  }
  return { amount, mode, date, staffName, isReceived };
};

export const getIsReceivedForIpd = (r) => {
  const pd = r?.payment_details;
  if (pd && !Array.isArray(pd) && pd.is_received !== undefined && pd.is_received !== null) {
    const val = pd.is_received;
    if (val === true || val === "true" || val === 1 || val === "Yes") return "Yes";
    if (val === false || val === "false" || val === 0 || val === "No") return "No";
    return String(val);
  }
  const hsd = r?.hospital_service_data;
  if (
    hsd &&
    typeof hsd === "object" &&
    !Array.isArray(hsd) &&
    hsd.is_receive !== undefined &&
    hsd.is_receive !== null
  ) {
    const val = hsd.is_receive;
    if (val === true || val === "true" || val === 1 || val === "Yes") return "Yes";
    if (val === false || val === "false" || val === 0 || val === "No") return "No";
    return String(val);
  }
  return "No";
};

export const buildIpdReportRows = (rows) => {
  return (rows || []).map((r) => {
    const isDischarged =
      Boolean(r?.is_discharge) ||
      r?.is_discharge === 1 ||
      r?.is_discharge === "1" ||
      r?.is_discharge === "true" ||
      r?.is_discharge === true;
    const pd = r?.payment_details && !Array.isArray(r.payment_details) ? r.payment_details : null;
    const hsd =
      r?.hospital_service_data &&
      typeof r.hospital_service_data === "object" &&
      !Array.isArray(r.hospital_service_data)
        ? r.hospital_service_data
        : null;

    const p1 = getPaymentSlotForIpd(r, 0);
    const p2 = getPaymentSlotForIpd(r, 1);
    const p3 = getPaymentSlotForIpd(r, 2);
    const p4 = getPaymentSlotForIpd(r, 3);

    return {
      ID: Number(r?.id),
      "Sr No": r?.sr_no ? String(r.sr_no) : "",
      "Patient Name": r?.patient_name || r?.name || "",
      Age:
        r?.age !== undefined && r?.age !== null && r?.age !== ""
          ? Number(r.age) || r.age
          : "",
      Gender: r?.gender || "",
      Address: r?.address || "",
      Mobile: r?.mobile ? String(r.mobile) : r?.mobile_no ? String(r.mobile_no) : "",
      "Doctor Name": r?.doctor_data?.doctor_name || r?.doctor_data?.name || r?.doctor_name || "",
      "Bed Name": getBedNameForIpd(r),
      "Admission Date": formatAdmissionDateForIpd(r?.datetime_admission),
      "Discharge Date": formatDischargeDateForIpd(r),
      "Discharge Time": "",
      "Total Amount": Number(pd?.total_amount ?? hsd?.gross_total ?? 0),
      "Advanced Paid": Number(pd?.total_paid ?? hsd?.advanced_paid ?? 0),
      "Balance Due": Number(pd?.total_unpaid ?? hsd?.total_due ?? 0),
      "1st Payment Amount": p1.amount,
      "1st Payment Mode": p1.mode,
      "1st Payment Date": p1.date,
      "1st Payment Staff Name": p1.staffName,
      "1st Payment Is Received": p1.isReceived,
      "2nd Payment Amount": p2.amount,
      "2nd Payment Mode": p2.mode,
      "2nd Payment Date": p2.date,
      "2nd Payment Staff Name": p2.staffName,
      "2nd Payment Is Received": p2.isReceived,
      "3rd Payment Amount": p3.amount,
      "3rd Payment Mode": p3.mode,
      "3rd Payment Date": p3.date,
      "3rd Payment Staff Name": p3.staffName,
      "3rd Payment Is Received": p3.isReceived,
      "4th Payment Amount": p4.amount,
      "4th Payment Mode": p4.mode,
      "4th Payment Date": p4.date,
      "4th Payment Staff Name": p4.staffName,
      "4th Payment Is Received": p4.isReceived,
      "Discharge Status": isDischarged ? "Discharged" : "Admitted",
      "Is Discharge": isDischarged ? "Yes" : "No",
      "Is Received": getIsReceivedForIpd(r),
    };
  });
};

/**
 * Generates and downloads an IPD Excel (.xlsx) report identical to the Reports page.
 */
export const exportIpdExcelReport = (filteredRows, filename) => {
  const rows = buildIpdReportRows(filteredRows);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "IPD");
  const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
  });
  saveAs(blob, filename);
};
