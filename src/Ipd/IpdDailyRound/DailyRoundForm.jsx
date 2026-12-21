import React, { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { createIpdDailyRound } from "../../services/ipd.services";
import { getStaff } from "../../services/staff.services";
import DailyChiefComplaints from "./DailyRoundChiefComplaint";
import DailyExamination from "./DailyExamination";
import DailyGivenTreatment from "./DailyGivenTreatment";

const getCurrentDateTimeLocal = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const DailyRoundForm = ({ ipdId, embedded = false, onCancel, onSubmitSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [staffList, setStaffList] = useState([]);

  // Form state
  const [formData, setFormData] = useState({
    ipd_data: ipdId ? parseInt(ipdId) : "",
    staff_data: "",
    datetime: getCurrentDateTimeLocal(),
    special_notes: "",
  });

  // Child component states
  const [dailyChiefComplaints, setDailyChiefComplaints] = useState([]);
  const [dailyExamination, setDailyExamination] = useState([
    {
      BP: "",
      PR: "",
      SPO2: "",
      date_time: getCurrentDateTimeLocal(),
    },
  ]);
  const [dailyGivenTreatment, setDailyGivenTreatment] = useState([]);

  useEffect(() => {
    fetchStaffList();
  }, []);

  const fetchStaffList = async () => {
    try {
      const response = await getStaff();
      const staffData = response;
      setStaffList(staffData);
    } catch (error) {
      console.error("Error fetching staff list:", error);
      alert("Failed to fetch staff list");
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Sync datetime into all daily_examination entries
    if (name === "datetime") {
      setDailyExamination((prev) =>
        prev.map((exam) => ({ ...exam, date_time: value })),
      );
    }
  };

  const handleSubmit = async () => {
    if (!formData.staff_data) {
      alert("Please select a staff member");
      return;
    }

    // Prepare the payload
    const payload = {
      ipd_data: formData.ipd_data,
      staff_data: parseInt(formData.staff_data),
      datetime: formData.datetime,
      special_notes: formData.special_notes,
      daily_chief_complaints: dailyChiefComplaints,
      daily_examination: dailyExamination,
      daily_given_treatment: dailyGivenTreatment,
    };

    console.log("Submitting payload:", payload);

    setLoading(true);
    try {
      const response = await createIpdDailyRound(payload);
      console.log("Create daily round response:", response);

      alert("Daily round created successfully!");
      onSubmitSuccess();
    } catch (error) {
      console.error("Error creating daily round:", error);
      alert("Failed to create daily round");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={embedded ? "space-y-3" : "space-y-6"}>
      <div className={embedded ? "border-b border-gray-100 pb-3" : "border-b border-gray-200 pb-4"}>
        {!embedded ? (
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={onCancel}
              type="button"
              className="p-1 hover:bg-gray-100 rounded-full transition-colors flex items-center justify-center"
              title="Back to Round List"
            >
              <svg
                className="w-5 h-5 text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
            </button>
            <h3 className="text-base font-semibold text-gray-800 m-0">
              New Daily Round
            </h3>
          </div>
        ) : (
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-gray-100">
            <h3 className="text-xs font-bold text-gray-800 flex items-center gap-1.5 uppercase tracking-wide">
              <Plus size={14} className="text-indigo-600" /> Add New Daily Round
            </h3>
          </div>
        )}

        {embedded ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">
                Staff Member <span className="text-red-500">*</span>
              </label>
              <select
                name="staff_data"
                value={formData.staff_data}
                onChange={handleInputChange}
                required
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              >
                <option value="">Select Staff Member</option>
                {staffList
                  .filter((s) => s.type === "Medical")
                  .map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.staff_name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">
                Date & Time
              </label>
              <input
                type="datetime-local"
                name="datetime"
                value={formData.datetime}
                onChange={handleInputChange}
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>

            <div className="flex flex-col gap-0.5">
              <label className="text-[11px] font-semibold text-gray-600">
                Special Notes
              </label>
              <input
                type="text"
                name="special_notes"
                value={formData.special_notes}
                onChange={handleInputChange}
                placeholder="Enter any special notes"
                className="w-full px-2 py-1 text-xs h-7 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white transition shadow-2xs"
              />
            </div>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-gray-800 whitespace-nowrap min-w-[140px]">
              Staff Member <span className="text-red-500">*</span>
            </label>
            <div className="flex-1">
              <select
                name="staff_data"
                value={formData.staff_data}
                onChange={handleInputChange}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white"
              >
                <option value="">Select Staff Member</option>
                {staffList
                  .filter((s) => s.type === "Medical")
                  .map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.staff_name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-gray-800 whitespace-nowrap min-w-[140px]">
              Date & Time
            </label>
            <div className="flex-1">
              <input
                type="datetime-local"
                name="datetime"
                value={formData.datetime}
                onChange={handleInputChange}
                className="w-full border border-gray-300 rounded-lg px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="text-sm font-semibold text-gray-800 whitespace-nowrap min-w-[140px]">
              Special Notes
            </label>
            <div className="flex-1">
              <input
                type="text"
                name="special_notes"
                value={formData.special_notes}
                onChange={handleInputChange}
                placeholder="Enter any special notes"
                className="w-full border border-gray-300 rounded-lg px-3 py-1 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Daily Chief Complaints Component */}
      <DailyChiefComplaints
        dailyChiefComplaints={dailyChiefComplaints}
        setDailyChiefComplaints={setDailyChiefComplaints}
        embedded={embedded}
      />

      {/* Daily Examination Component */}
      <DailyExamination
        dailyExamination={dailyExamination}
        setDailyExamination={setDailyExamination}
        embedded={embedded}
      />

      {/* Daily Given Treatment Component */}
      <DailyGivenTreatment
        dailyGivenTreatment={dailyGivenTreatment}
        setDailyGivenTreatment={setDailyGivenTreatment}
        embedded={embedded}
      />

      {/* Action Buttons */}
      <div className={embedded ? "flex justify-end gap-2 pt-2 border-t border-gray-100" : "flex justify-end gap-3 pt-4 border-t border-gray-200"}>
        <button
          onClick={onCancel}
          disabled={loading}
          className={embedded ? "px-3 py-1 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors disabled:opacity-50" : "px-4 py-1 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"}
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={
            embedded
              ? "px-4 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5 shadow-sm"
              : "px-4 py-1 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          }
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></div>
              Creating...
            </>
          ) : (
            <>
              {embedded && <Plus size={14} />}
              Create Daily Round
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DailyRoundForm;
