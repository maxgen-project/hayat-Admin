import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ChevronRight, X, Pencil, MessageSquarePlus, RefreshCw } from "lucide-react";
import { getComplaintsProgressive, createComplaint, deleteComplaint, updateComplaint } from "../services/complaint.services";

const extractId = (item) => item?.id || item?._id;

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: ""
  });

  // Search & Pagination
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const resetForm = () => {
    setFormData({ name: "" });
    setEditingId(null);
  };

  useEffect(() => {
    fetchComplaintsData();
  }, []);

  const fetchComplaintsData = async () => {
    try {
      setLoading(true);
      setIsSyncing(true);
      let isFirstChunk = true;

      await getComplaintsProgressive((chunkData) => {
        setComplaints(chunkData);
        if (isFirstChunk) {
          setLoading(false); // Render immediately after first batch!
          isFirstChunk = false;
        }
      });

      setError("");
    } catch (err) {
      console.error("Error fetching complaints:", err);
      setError(err?.response?.data?.detail || "Failed to fetch complaints");
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEdit = (item) => {
    setEditingId(extractId(item));
    setFormData({
      name: item.name || ""
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert("Please enter complaint name");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: formData.name.trim()
      };

      if (editingId) {
        await updateComplaint(editingId, payload);
      } else {
        await createComplaint(payload);
      }

      resetForm();
      setIsModalOpen(false);
      fetchComplaintsData();
    } catch (err) {
      console.error("Failed to save complaint:", err);
      alert("Failed to save complaint. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name || 'this complaint'}"?`)) {
      return;
    }

    try {
      setLoading(true);
      await deleteComplaint(id);
      fetchComplaintsData();
    } catch (err) {
      console.error("Failed to delete complaint:", err);
      alert("Failed to delete complaint. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredComplaints = useMemo(() => {
    return complaints.filter((item) => {
      const searchText = search.toLowerCase().trim();
      return (item?.name || "").toLowerCase().includes(searchText);
    });
  }, [complaints, search]);

  const totalPages = Math.ceil(filteredComplaints.length / itemsPerPage);
  const paginatedComplaints = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredComplaints.slice(start, start + itemsPerPage);
  }, [filteredComplaints, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 via-indigo-50 to-purple-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-800 flex items-center gap-3">
              <MessageSquarePlus className="text-blue-600" size={32} />
              Chief Complaints Management
            </h1>
            <p className="text-xs text-gray-500 mt-1">Manage master complaint suggestions for OPD and IPD visits</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setIsModalOpen(true);
            }}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl font-medium hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md text-sm flex items-center gap-2"
          >
            + Add Complaint
          </button>
        </div>

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-3 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-800">
                  {editingId ? "Edit Complaint" : "Add New Complaint"}
                </h2>
                <button
                  onClick={() => {
                    resetForm();
                    setIsModalOpen(false);
                  }}
                  className="p-1 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-700">Complaint Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter chief complaint (e.g. Fever, Cough, Headache)"
                    autoFocus
                  />
                </div>

                <div className="sticky bottom-0 bg-white pt-3 border-t border-gray-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setIsModalOpen(false);
                    }}
                    className="px-4 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-xs font-medium hover:from-blue-700 hover:to-indigo-700 transition-colors disabled:opacity-50"
                  >
                    {loading ? "Saving..." : editingId ? "Update" : "Add"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filter / Search */}
        <div className="bg-white rounded-xl shadow-md p-3 flex flex-col sm:flex-row justify-between items-center gap-3">
          <input
            type="text"
            placeholder="Search complaint name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-80 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex items-center gap-3">
            {isSyncing && (
              <span className="text-xs text-blue-600 font-medium flex items-center gap-1.5 animate-pulse">
                <RefreshCw size={13} className="animate-spin" /> Fetching more...
              </span>
            )}
            <div className="text-xs text-gray-500 font-medium">
              Loaded: {filteredComplaints.length}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider w-16">#</th>
                  <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Complaint Name</th>
                  <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase tracking-wider w-36">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && complaints.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="py-8 text-center text-sm text-gray-500">Loading complaints...</td>
                  </tr>
                ) : paginatedComplaints.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="py-8 text-center text-sm text-gray-500">No complaints found</td>
                  </tr>
                ) : (
                  paginatedComplaints.map((item, idx) => {
                    const cId = extractId(item);
                    const indexNumber = (currentPage - 1) * itemsPerPage + idx + 1;
                    return (
                      <tr key={cId || idx} className="hover:bg-blue-50/50 transition-colors">
                        <td className="px-4 py-3 text-xs font-medium text-gray-400">{indexNumber}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-800">{item.name || "-"}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleEdit(item)}
                              className="bg-blue-600 hover:bg-blue-700 text-white p-1.5 rounded-lg shadow-sm transition-all text-xs flex items-center gap-1 font-medium"
                              title="Edit"
                            >
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              onClick={() => handleDelete(cId, item.name)}
                              className="bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-lg shadow-sm transition-all text-xs flex items-center gap-1 font-medium"
                              title="Delete"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 py-3">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-xs font-medium text-gray-700 bg-white px-3 py-1.5 rounded-lg shadow-sm">
              Page {currentPage} of {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
