import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ChevronRight, X, Pencil, ArrowLeft, RefreshCw } from "lucide-react";
import { getBeds, createBed, updateBed, deleteBed } from "../services/bed.services";
import { getIpds } from "../services/ipd.services";
/* ------------------ Helpers ------------------ */
const extractId = (item) => item?.id || item?._id;

export default function Bed() {
  /* ------------------ State ------------------ */
  const [bed, setBed] = useState([]);
  const [activeBedsMap, setActiveBedsMap] = useState({});
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  let navigate = useNavigate();


  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name:"",
    bed_number:"",
    status:"vacant",
  });

  // search & filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | vacant | occupied

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 24;

  // Add this inside your component, before the return statement
  const resetForm = () => {
    setFormData({
      name: "",
      bed_number: "",
      status: "vacant",
    });
    setEditingId(null);
  };

  /* ------------------ Fetch data ------------------ */
  useEffect(() => {
    fetchBed();
  }, []);


  const fetchBed = async () => {
    try {
      setLoading(true);
      const [data, ipds] = await Promise.all([
        getBeds(),
        getIpds().catch(() => [])
      ]);
      let bedData = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
      setBed(bedData);

      const map = {};
      if (Array.isArray(ipds)) {
        ipds
          .filter((x) => !x.is_discharge && !x.is_delete)
          .forEach((p) => {
            const bId = p.bed_data?.id || (typeof p.bed_data === "number" ? p.bed_data : null);
            if (bId) map[bId] = p;
          });
      }
      setActiveBedsMap(map);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to fetch beds");
    } finally {
      setLoading(false);
    }
  };

  const handleSyncBeds = async () => {
    if (!window.confirm("Sync all bed statuses with currently active IPD patients?\n\nThis will mark active patients' beds as occupied and free all beds of discharged patients.")) return;
    try {
      setSyncing(true);
      const allIpds = await getIpds();
      const activeIpds = (allIpds || []).filter(
        (x) => !x.is_discharge && !x.is_delete
      );
      const activeBedIds = new Set(
        activeIpds
          .map((x) => x.bed_data?.id || (typeof x.bed_data === "number" ? x.bed_data : null))
          .filter(Boolean)
      );

      const allBeds = await getBeds();
      let updatedCount = 0;

      for (const b of allBeds) {
        const isActuallyOccupied = activeBedIds.has(b.id);
        const currentStatus = String(b.status || "").toLowerCase().trim();

        if (isActuallyOccupied && currentStatus !== "occupied") {
          await updateBed(b.id, { status: "occupied" });
          updatedCount++;
        } else if (!isActuallyOccupied && currentStatus === "occupied") {
          await updateBed(b.id, { status: "vacant" });
          updatedCount++;
        }
      }

      await fetchBed();
      alert(`Sync completed! ${updatedCount} bed(s) updated to match active IPDs.`);
    } catch (err) {
      console.error("Failed to sync beds:", err);
      alert("Failed to sync beds. Please try again.");
    } finally {
      setSyncing(false);
    }
  };

  /* ------------------ Form Handlers ------------------ */
  const handleInputChange = (e) => {
    const { name, value } = e.target;

      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
  };


  const handleUpdate = (fcItem) => {
    setEditingId(extractId(fcItem));

    setFormData({
      name: fcItem.name || "",
      bed_number: fcItem.bed_number || "",
      status: fcItem.status || "vacant",
    });
    
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      const payload = {
        name: formData.name,
        bed_number: formData.bed_number,
        status: formData.status,
      };

      if (editingId) {
        await updateBed(editingId, payload);
      } else {
        await createBed(payload);
      }
      resetForm(); // Reset form after successful submit
      setEditingId(null);
      setIsModalOpen(false);
      fetchBed();
      
    } catch (error) {
      console.error("Failed to save Bed:", error);
      alert("Failed to save. Please check all fields and try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ------------------ Filter & Pagination ------------------ */
  const filteredBed = useMemo(() => {
    return bed.filter((bedItem) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        bedItem?.name?.toLowerCase().includes(searchText) ||
        bedItem?.bed_number?.toString().includes(searchText) ||
        bedItem?.status?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "all" ||
        String(bedItem?.status || "").toLowerCase().trim() === String(statusFilter).toLowerCase().trim();

      return matchesSearch && matchesStatus;
    });
  }, [bed, search, statusFilter]);

  const totalPages = Math.ceil(filteredBed.length / itemsPerPage);
  const paginatedBed = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredBed.slice(start, start + itemsPerPage);
  }, [filteredBed, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  async function handleDelete(id) {
    try{
      if(window.confirm("Are you sure you want to delete this bed?")){
        await deleteBed(id);
        fetchBed();
      }
    }catch(err){
      console.error("Failed to delete bed:", err);
      alert("Failed to delete. Please try again.");
    }
  }

  const actionButtons = (fcItem) => [
    {
      label: "Update",
      icon: Pencil,
      color: "bg-blue-600 hover:bg-blue-700",
      onClick: () => handleUpdate(fcItem)
    },
    // {
    //   label: "Delete",
    //   icon: Trash2,
    //   color: "bg-green-600 hover:bg-green-700",
    //   onClick: () => handleDelete(extractId(fcItem)) // Delete Bed item
    // },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
       
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-800">Bed Management</h1>
            <p className="text-xs text-gray-500 mt-1">Manage hospital beds and real-time IPD occupancy</p>
          </div>
          <button
            onClick={handleSyncBeds}
            disabled={syncing || loading}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-5 py-2.5 rounded-xl font-medium hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md disabled:opacity-50 text-sm"
            title="Automatically align bed occupied/vacant status with active IPD admissions"
          >
            <RefreshCw size={16} className={syncing ? "animate-spin" : ""} />
            {syncing ? "Syncing Beds..." : "Sync with IPD"}
          </button>
        </div>

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-5 py-3 flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">
                  {editingId ? "Edit Bed " : "Add New Bed"}
                </h2>
                <button
                  onClick={() => {
                    resetForm();
                    setIsModalOpen(false);
                    setEditingId(null);
                  }}
                  className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Patient Information */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Enter name"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Bed Number</label>
                    <input
                      type="text"
                      name="bed_number"
                      value={formData.bed_number}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="e.g. 101"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-gray-700">Status *</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="vacant">Vacant</option>
                      <option value="occupied">occupied</option>
                    </select>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="sticky bottom-0 bg-white pt-3 border-t border-gray-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setIsModalOpen(false);
                      setEditingId(null);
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
                    {loading ? "Saving..." : editingId ? "Update" : "Add"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-md p-3">
          <div className="flex flex-wrap gap-3 justify-between items-center">
            {/* Search */}
            <input
              type="text"
              placeholder="Search by name, bed number, status..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-72 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-48 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Beds</option>
              <option value="vacant">Vacant</option>
              <option value="occupied">Occupied</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-gray-200">
                  <th className="px-3  py-2 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Name</th>
                  <th className="px-3  py-2 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Bed Number</th>
                  <th className="px-3  py-2 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                  <th className="px-3  py-2 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className=" py-1 text-center text-sm text-gray-500">Loading...</td>
                  </tr>
                ) : paginatedBed.length === 0 ? (
                  <tr>
                    <td colSpan="7" className=" py-1 text-center text-sm text-gray-500">No Bed found</td>
                  </tr>
                ) : (
                  paginatedBed.map((fcItem) => (
                    <tr
                      key={extractId(fcItem)}
                      className={`transition-colors ${
                        String(fcItem.status || "").toLowerCase().trim() === "occupied"
                          ? "bg-red-50 hover:bg-red-100"
                          : "bg-green-50 hover:bg-green-100"
                      }`}
                    >
                      <td className="px-3 py-1.5 text-sm text-gray-800 font-medium">{fcItem.name || "-"}</td>
                      <td className="px-3 py-1.5 text-sm text-gray-600">{fcItem.bed_number || "-"}</td>
                      <td className={`px-3 py-1.5 text-sm font-bold ${String(fcItem.status || "").toLowerCase().trim() === "occupied" ? "text-red-600" : "text-green-600"}`}>
                        <div className="flex flex-col">
                          <span className="capitalize">{fcItem.status || "-"}</span>
                          {activeBedsMap[fcItem.id] && (
                            <span className="text-[11px] font-normal text-gray-500">
                              Patient: {activeBedsMap[fcItem.id].patient_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-1 ">
                        <div className="flex gap-1">
                          {actionButtons(fcItem).map((btn, i) => {
                            const Icon = btn.icon;
                            return (
                              <button
                                key={i}
                                onClick={btn.onClick}
                                className={`${btn.color} text-white p-1 text-xs rounded-lg shadow-sm transition-all duration-200 hover:shadow-md`}
                                title={btn.label}
                              >
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  ))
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