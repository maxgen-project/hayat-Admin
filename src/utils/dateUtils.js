/**
 * Shared date formatting utilities.
 * All display/print dates should use these helpers to ensure consistent DD-MM-YYYY format.
 *
 * IMPORTANT: Do NOT use these for input field values (type="date" / type="datetime-local").
 * Browsers require YYYY-MM-DD for input values.
 */

/**
 * Parses a date string or Date object and returns a valid Date, or null if invalid.
 * Handles common formats: ISO, "DD-MM-YYYY HH:MM AM/PM", "YYYY-MM-DD", etc.
 * @param {string|Date} input
 * @returns {Date|null}
 */
export const parseDate = (input) => {
  if (!input) return null;
  if (input instanceof Date) return isNaN(input.getTime()) ? null : input;

  const str = String(input).replace(/\s+/g, " ").trim();

  // Match "DD-MM-YYYY HH:MM AM/PM" or "DD/MM/YYYY HH:MM AM/PM" (API format used in this project)
  const ddmmyyyyHHmm = str.match(
    /^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)$/i
  );
  if (ddmmyyyyHHmm) {
    let [, day, month, year, hour, minute, period] = ddmmyyyyHHmm;
    hour = parseInt(hour, 10);
    if (period.toUpperCase() === "PM" && hour !== 12) hour += 12;
    if (period.toUpperCase() === "AM" && hour === 12) hour = 0;
    const d = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), hour, parseInt(minute));
    return isNaN(d.getTime()) ? null : d;
  }

  // Match "DD-MM-YYYY" or "DD/MM/YYYY" (date only, no time)
  const ddmmyyyy = str.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (ddmmyyyy) {
    const [, day, month, year] = ddmmyyyy;
    const d = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return isNaN(d.getTime()) ? null : d;
  }

  // Match "YYYY-MM-DD HH:MM:SS" or "YYYY-MM-DD HH:MM" (common API format with space separator)
  const yyyymmddTime = str.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (yyyymmddTime) {
    const [, year, month, day, hour, minute, second] = yyyymmddTime;
    const d = new Date(
      parseInt(year), parseInt(month) - 1, parseInt(day),
      parseInt(hour), parseInt(minute), parseInt(second || 0)
    );
    return isNaN(d.getTime()) ? null : d;
  }

  // Match "YYYY-MM-DD" or ISO strings (with T separator)
  const d = new Date(str.includes('T') ? str : str.replace(' ', 'T'));
  return isNaN(d.getTime()) ? null : d;
};

/**
 * Formats a date value for display as DD/MM/YYYY.
 * @param {string|Date} input - Any date string or Date object
 * @returns {string} Formatted date string like "18/09/2026", or original string if unparseable
 */
export const formatDate = (input) => {
  const d = parseDate(input);
  if (!d) return input ? String(input) : "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

/**
 * Formats a datetime value for display as DD/MM/YYYY HH:MM AM/PM.
 * @param {string|Date} input - Any date/datetime string or Date object
 * @returns {string} Formatted datetime string like "18/09/2026 03:45 PM"
 */
export const formatDateTime = (input) => {
  const d = parseDate(input);
  if (!d) return input ? String(input) : "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${minutes} ${period}`;
};

/**
 * Formats a date for display with day name: DD/MM/YYYY, DayName.
 * Used for next-visit display in prescriptions.
 * @param {string|Date} input
 * @returns {string} e.g. "25/09/2026, Wednesday"
 */
export const formatDateWithDay = (input) => {
  const d = parseDate(input);
  if (!d) return input ? String(input) : "";
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const dayName = days[d.getDay()];
  return `${dd}/${mm}/${yyyy}, ${dayName}`;
};

/**
 * Returns today's date as DD/MM/YYYY.
 * @returns {string}
 */
export const todayFormatted = () => formatDate(new Date());
