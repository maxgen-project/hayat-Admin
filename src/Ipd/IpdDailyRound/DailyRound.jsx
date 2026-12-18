import React, { useState, useEffect, useMemo } from 'react';
import { getIpdDailyRoundById, deleteIpdDailyRound } from '../../services/ipd.services';
import DailyRoundForm from './DailyRoundForm';
import { useParams, useNavigate } from 'react-router-dom';
import DailyRoundDetail from './DailyRoundDetail';
import { Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import AccessRestrictedModal from '../../components/AccessRestrictedModal';
import { formatDate, parseDate } from '../../utils/dateUtils';

const formatRoundDate = (rawDate) => {
  if (!rawDate) return "-";
  const formatted = formatDate(rawDate);
  return formatted ? formatted.replace(/-/g, "/") : String(rawDate).split("T")[0].split(" ")[0];
};

const formatRoundTime = (rawInput) => {
  if (!rawInput) return "";
  const d = parseDate(rawInput);
  if (d) {
    let hours = d.getHours();
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const period = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const hh = String(hours).padStart(2, "0");
    return `${hh}:${minutes} ${period}`;
  }
  const str = String(rawInput).trim();
  if (str.includes("T")) return str.split("T")[1]?.slice(0, 5) || "";
  if (str.includes(" ")) return str.split(" ").slice(1).join(" ") || "";
  return "";
};

const DailyRoundManagement = ({ embedded = false } = {}) => {
  const [dailyRounds, setDailyRounds] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  let {id} = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDailyRounds();
  }, [id]);

  const fetchDailyRounds = async () => {
    setLoading(true);
    try {
      const response = await getIpdDailyRoundById(id);
      const data = response?.data || response;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.results)
        ? data.results
        : [data].filter(Boolean);
      setDailyRounds(list);
    } catch (error) {
      console.error('Error fetching daily rounds:', error);
      setDailyRounds([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
  };

  const totalPages = Math.ceil(dailyRounds.length / itemsPerPage);

  const paginatedDailyRounds = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return dailyRounds.slice(start, start + itemsPerPage);
  }, [dailyRounds, currentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [dailyRounds.length]);

  const handleSubmitSuccess = () => {
    setShowForm(false);
    fetchDailyRounds();
  };

  const handleDeleteRound = async (roundId) => {
    const userRole = localStorage.getItem("role");
    if (["accountant", "lab"].includes(userRole)) {
      setIsAccessModalOpen(true);
      return;
    }

    if (!window.confirm("Are you sure you want to delete this daily round?")) return;

    try {
      setLoading(true);
      await deleteIpdDailyRound(roundId);
      fetchDailyRounds();
    } catch (error) {
      console.error("Error deleting daily round:", error);
      alert("Failed to delete daily round");
      fetchDailyRounds();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow p-6 mb-4">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-3">
            {!embedded && (
              <button
                onClick={() => navigate('/ipd')}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors flex items-center justify-center"
                title="Back to IPD List"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
            )}
            <h2 className="text-2xl font-bold text-gray-800">Daily Rounds</h2>
          </div>
          {!showForm && (
            <button
              onClick={handleAddClick}
              className="px-4 py-1 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Daily Round
            </button>
          )}
        </div>

        {/* Show form when add is clicked */}
        {showForm && (
          <DailyRoundForm
            ipdId={id}
            onCancel={handleCancelForm}
            onSubmitSuccess={handleSubmitSuccess}
          />
        )}
      </div>

      {/* Show existing daily rounds */}
      <div className="bg-white rounded-2xl shadow p-6">
        <h3 className="text-xl font-semibold text-gray-800 mb-6">Existing Daily Rounds</h3>
        
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading daily rounds...</span>
          </div>
        ) : dailyRounds.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 text-lg mb-4">No daily rounds found for this patient</p>
            <p className="text-gray-400">Click "Add Daily Round" to create the first one</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-blue-50 to-indigo-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-12 text-center">#</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-32">Date & Time</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-40">Staff</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Chief Complaints</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-44">Vitals</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Treatment</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Special Notes</th>
                  <th className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {paginatedDailyRounds.map((round, index) => {
                  const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                  const treatments = round.daily_given_treatment?.flatMap(g => g.given_treatment || []) || [];
                  const complaints = round.daily_chief_complaints || [];
                  const vitals = round.daily_examination?.[0] || {};
                  
                  return (
                    <tr key={round.id || index} className="hover:bg-blue-50/50 transition-colors group">
                      <td className="px-4 py-4 test-md text-gray-500 font-medium text-center">
                        {globalIndex}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="text-xs text-gray-500 font-medium">
                          {formatRoundDate(vitals.date_time || round.datetime)}
                        </div>
                        <div className="text-xs text-gray-500 font-medium">
                          {formatRoundTime(vitals.date_time || round.datetime)}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-xs text-gray-500 font-medium text-black-900 italic">
                          {round.staff_data?.staff_name || 'N/A'}
                        </div>
                        <div className="text-xs text-gray-500 uppercase font-semibold tracking-tight">
                          {round.staff_data?.department || '-'}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {complaints.length > 0 ? complaints.map((c, i) => (
                            <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md text-[15px] font-bold bg-rose-50 text-rose-700 border border-rose-100 uppercase">
                              {c?.complaints_data?.name || 'CMP'} {c.duration && `(${c.duration})`}
                            </span>
                          )) : <span className="text-md font-bold text-blue-700">No complaints</span>}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="grid grid-cols-1 gap-1">
                          {vitals.BP && (
                            <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-100">
                              <span className="text-[15px] font-bold text-emerald-700 uppercase">BP</span>
                              <span className="text-xs font-bold text-emerald-800">{vitals.BP}</span>
                            </div>
                          )}
                          {vitals.PR && (
                            <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-blue-50 border border-blue-100">
                              <span className="text-[15px] font-bold text-blue-700 uppercase">PR</span>
                              <span className="text-xs font-bold text-blue-800">{vitals.PR}</span>
                            </div>
                          )}
                          {vitals.SPO2 && (
                            <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-purple-50 border border-purple-100">
                              <span className="text-[15px] font-bold text-purple-700 uppercase">SpO₂</span>
                              <span className="text-xs font-bold text-purple-800">{vitals.SPO2}%</span>
                            </div>
                          )}
                          {!vitals.BP && !vitals.PR && !vitals.SPO2 && (
                            <span className="test-md font-bold text-blue-700">No vitals rec.</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-1">
                          {treatments.length > 0 ? (
                            <>
                              {treatments.slice(0, 3).map((t, i) => (
                                <div key={i} className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-gray-50 border border-gray-100">
                                  <span className="text-[15px] font-semibold text-gray-700 truncate max-w-[100px]">
                                    {t.medicine_data?.medicine_name || t.medicine_name || 'Med'}
                                  </span>
                                  <span className="text-[15px] font-bold bg-white px-1.5 py-0.5 rounded border text-blue-600 whitespace-nowrap">
                                    {t.dosage}
                                  </span>
                                </div>
                              ))}
                              {treatments.length > 3 && (
                                <div className="text-[15px] text-gray-500 font-bold ml-1">
                                  +{treatments.length - 3} more
                                </div>
                              )}
                            </>
                          ) : <span className="test-md font-bold text-blue-700">No treatment</span>}
                        </div>
                      </td>
                      <td className="px-4 py-4 max-w-xs">
                        <p className="text-md text-amber-800 font-medium line-clamp-2 italic leading-relaxed">
                          {round.special_notes || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => handleDeleteRound(round.id)}
                          className="bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-lg shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 inline-flex items-center justify-center"
                          title="Delete Daily Round"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 py-4 mt-2 animate-fadeIn">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
              title="Previous Page"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-sm font-semibold text-gray-700 bg-white px-5 py-2 rounded-xl shadow-sm border border-gray-100">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
              title="Next Page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Access Restricted Modal */}
        <AccessRestrictedModal
          isOpen={isAccessModalOpen}
          onClose={() => setIsAccessModalOpen(false)}
          title="Access Restricted"
          message="Accountant and Lab roles do not have permission to delete daily rounds."
        />
      </div>
    </div>
  );
};

export default DailyRoundManagement;