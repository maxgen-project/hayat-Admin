import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ChevronLeft, ChevronRight, X, Pencil, Eye, ArrowLeft, Shield } from "lucide-react";
import AccessRestrictedModal from "../components/AccessRestrictedModal";
import { getRoles, createRole, updateRole, deleteRole } from "../services/role.services";

/* ------------------ Helpers ------------------ */
const extractId = (item) => item?.id || item?._id;

// Predefined roles mapping for nice badges
const ROLE_BADGES = {
  superadmin: "bg-red-100 text-red-800 border border-red-200",
  subadmin: "bg-purple-100 text-purple-800 border border-purple-200",
  accountant: "bg-blue-100 text-blue-800 border border-blue-200",
  lab: "bg-green-100 text-green-800 border border-green-200",
};

export default function Roles() {
  const navigate = useNavigate();

  /* ------------------ State ------------------ */
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  
  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    email: "",
    mobile_no: "",
    password: "",
    type: "subadmin",
  });

  // search & filter
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Access Restricted Modal state
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  /* ------------------ Reset Form ------------------ */
  const resetForm = () => {
    setFormData({
      name: "",
      address: "",
      email: "",
      mobile_no: "",
      password: "",
      type: "subadmin",
    });
    setEditingId(null);
  };

  /* ------------------ Fetch Roles ------------------ */
  useEffect(() => {
    fetchRolesList();
  }, []);

  const fetchRolesList = async () => {
    try {
      setLoading(true);
      const data = await getRoles();
      setRoles(data);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to fetch roles.");
    } finally {
      setLoading(false);
    }
  };

  /* ------------------ Input Handlers ------------------ */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let nextValue = value;
    if (name === "mobile_no") {
      nextValue = String(value ?? "").replace(/\D/g, "").slice(0, 10);
    }
    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));
  };

  /* ------------------ Edit Form Populator ------------------ */
  const handleEditClick = (roleItem) => {
    setEditingId(extractId(roleItem));
    setFormData({
      name: roleItem.name || "",
      address: roleItem.address || "",
      email: roleItem.email || "",
      mobile_no: roleItem.mobile_no || "",
      password: "", // Keep password blank when editing (only updated if filled)
      type: roleItem.type || "subadmin",
    });
    setIsFormModalOpen(true);
  };

  /* ------------------ View Details Click ------------------ */
  const handleViewClick = (roleItem) => {
    setSelectedRole(roleItem);
    setIsViewModalOpen(true);
  };

  /* ------------------ Submit Add/Edit Form ------------------ */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const mobileDigits = String(formData.mobile_no || "").replace(/\D/g, "");
    if (!mobileDigits || mobileDigits.length !== 10) {
      alert("Mobile number must be exactly 10 digits.");
      return;
    }
    try {
      setLoading(true);

      const payload = {
        name: formData.name,
        address: formData.address,
        email: formData.email,
        mobile_no: formData.mobile_no,
        type: formData.type,
      };

      // Only add password to payload if it's a new item or if the user is changing it
      if (formData.password.trim()) {
        payload.password = formData.password;
      }

      if (editingId) {
        await updateRole(editingId, payload);
      } else {
        // Password is required for adding
        if (!formData.password.trim()) {
          alert("Password is required for adding a new user.");
          setLoading(false);
          return;
        }
        await createRole(payload);
      }

      resetForm();
      setIsFormModalOpen(false);
      fetchRolesList();
    } catch (err) {
      console.error("Failed to save Role:", err);
      const errMsg = err?.response?.data
        ? Object.entries(err.response.data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n")
        : "Failed to save. Please check input formats and try again.";
      alert(errMsg);
    } finally {
      setLoading(false);
    }
  };

  /* ------------------ Delete Role ------------------ */
  const handleDeleteClick = async (roleItem) => {
    if (["accountant", "lab"].includes(localStorage.getItem("role"))) {
      setIsAccessModalOpen(true);
      return;
    }
    const id = extractId(roleItem);
    try {
      if (window.confirm(`Are you sure you want to delete the role for ${roleItem.name}?`)) {
        await deleteRole(id);
        fetchRolesList();
      }
    } catch (err) {
      console.error("Failed to delete role:", err);
      alert("Failed to delete. Please try again.");
    }
  };

  /* ------------------ Filter & Pagination Logic ------------------ */
  const filteredRoles = useMemo(() => {
    return roles.filter((roleItem) => {
      const searchText = search.toLowerCase();
      const matchesSearch =
        roleItem?.name?.toLowerCase().includes(searchText) ||
        roleItem?.email?.toLowerCase().includes(searchText) ||
        roleItem?.mobile_no?.toString().includes(searchText) ||
        roleItem?.address?.toLowerCase().includes(searchText);

      const matchesRole = roleFilter === "all" || roleItem?.type === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [roles, search, roleFilter]);

  const totalPages = Math.ceil(filteredRoles.length / itemsPerPage);
  const paginatedRoles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRoles.slice(start, start + itemsPerPage);
  }, [filteredRoles, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, roleFilter]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-fadeIn">
        
        {/* Top Back Nav & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
           
            <h1 className="text-4xl font-extrabold text-gray-800 tracking-tight flex items-center gap-2">
              <Shield className="text-indigo-600" size={36} />
              User & Access Management
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Add and manage admin, subadmin, accountant, and lab accounts and permissions.
            </p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setIsFormModalOpen(true);
            }}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 active:translate-y-0 self-start sm:self-center"
          >
            + Add New Role
          </button>
        </div>

        {/* Filters Card */}
        <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-white/60 shadow-md p-4 transition-all hover:shadow-lg">
          <div className="flex flex-wrap gap-4 justify-between items-center">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                placeholder="Search name, email, phone, address..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-inner transition-all"
              />
            </div>

            {/* Role Type Filter */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label className="text-sm font-semibold text-gray-600 hidden sm:inline">Role:</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full sm:w-48 rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-sm transition-all"
              >
                <option value="all">All Roles</option>
                <option value="superadmin">Super Admin</option>
                <option value="subadmin">Sub Admin</option>
                <option value="accountant">Accountant</option>
                <option value="lab">Lab User</option>
              </select>
            </div>
          </div>
        </div>

        {/* Roles Table Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden transition-all hover:shadow-2xl">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-gray-200">
                  <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">No</th>
                  <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Name</th>
                  <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Mobile</th>
                  <th className="px-5 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Role Type</th>
                  <th className="px-5 py-4 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-sm font-medium text-gray-500 animate-pulse">
                      Loading roles...
                    </td>
                  </tr>
                ) : paginatedRoles.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-sm font-medium text-gray-500">
                      No roles or administrators found.
                    </td>
                  </tr>
                ) : (
                  paginatedRoles.map((roleItem, index) => (
                    <tr
                      key={extractId(roleItem)}
                      className="hover:bg-purple-50/50 transition-colors duration-200"
                    >
                      <td className="px-5 py-4 text-sm text-gray-700 font-bold">
                        {(currentPage - 1) * itemsPerPage + index + 1}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-900 font-semibold">
                        {roleItem.name || "-"}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {roleItem.email || "-"}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600 font-mono">
                        {roleItem.mobile_no || "-"}
                      </td>
                      <td className="px-5 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase shadow-sm ${
                            ROLE_BADGES[roleItem.type] || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {roleItem.type || "Not Assigned"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <button
                            onClick={() => handleViewClick(roleItem)}
                            className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-xl shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleEditClick(roleItem)}
                            className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-xl shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
                            title="Edit Role"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(roleItem)}
                            className="bg-rose-500 hover:bg-rose-600 text-white p-2 rounded-xl shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3 py-2 animate-fadeIn">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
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
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Add/Edit Modal */}
        {isFormModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-100 transform scale-100 transition-all">
              <div className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex justify-between items-center z-10">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Shield className="text-indigo-600" size={22} />
                  {editingId ? "Edit Role & Access" : "Add New Role & Access"}
                </h2>
                <button
                  onClick={() => {
                    resetForm();
                    setIsFormModalOpen(false);
                  }}
                  className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                
                {/* Name */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g. John Doe"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Email & Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g. johndoe@gmail.com"
                      className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Mobile Number *</label>
                    <input
                      type="tel"
                      name="mobile_no"
                      maxLength="10"
                      value={formData.mobile_no}
                      onChange={handleInputChange}
                      required
                      pattern="[0-9]{10}"
                      placeholder="Enter 10-digit mobile number"
                      className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Address *</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter full address"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Role Type & Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Assign Role *</label>
                    <select
                      name="type"
                      value={formData.type}
                      onChange={handleInputChange}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all bg-white"
                    >
                      <option value="superadmin">Super Admin</option>
                      <option value="subadmin">Sub Admin</option>
                      <option value="accountant">Accountant</option>
                      <option value="lab">Lab User</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Password {editingId ? "(Optional)" : "*"}
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required={!editingId}
                      placeholder={editingId ? "Leave empty to keep current" : "Enter secure password"}
                      className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="sticky bottom-0 bg-white pt-4 mt-6 border-t border-gray-100 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setIsFormModalOpen(false);
                    }}
                    className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Saving..." : editingId ? "Save Changes" : "Create Account"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* View Details Modal */}
        {isViewModalOpen && selectedRole && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full border border-gray-100 overflow-hidden transform scale-100 transition-all">
              
              {/* Header card with colored background */}
              <div className="bg-gradient-to-r from-purple-600 to-indigo-700 p-6 text-white text-center relative">
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all"
                >
                  <X size={16} />
                </button>
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md border-2 border-white/20">
                  <Shield size={40} className="text-indigo-600" />
                </div>
                <h2 className="text-xl font-bold">{selectedRole.name || "N/A"}</h2>
                <span className="inline-block mt-2 px-3 py-0.5 rounded-full text-xs font-bold uppercase bg-white/20 text-white tracking-wide border border-white/10">
                  {selectedRole.type || "N/A"}
                </span>
              </div>

              {/* Detail fields */}
              <div className="p-6 space-y-4 bg-gray-50">
                <div className="bg-white p-4 rounded-2xl border border-gray-100 space-y-3.5 shadow-sm">
                  
                  {/* ID */}
                  <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-semibold">User ID</span>
                    <span className="text-gray-800 font-bold font-mono">{extractId(selectedRole)}</span>
                  </div>

                  {/* Email */}
                  <div className="flex flex-col text-sm border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-semibold mb-0.5">Email Address</span>
                    <span className="text-gray-800 font-semibold break-all">{selectedRole.email || "N/A"}</span>
                  </div>

                  {/* Mobile */}
                  <div className="flex justify-between items-center text-sm border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-semibold">Mobile Number</span>
                    <span className="text-gray-800 font-bold font-mono">{selectedRole.mobile_no || "N/A"}</span>
                  </div>

                  {/* Address */}
                  <div className="flex flex-col text-sm border-b border-gray-50 pb-2">
                    <span className="text-gray-400 font-semibold mb-0.5">Address</span>
                    <span className="text-gray-800 font-semibold">{selectedRole.address || "N/A"}</span>
                  </div>

                  {/* Hashed Password Segment */}
                  <div className="flex flex-col text-sm">
                    <span className="text-gray-400 font-semibold mb-0.5">Security Password Hash</span>
                    <span className="text-gray-500 text-xs font-mono break-all bg-gray-50 p-2 rounded-lg border border-gray-100 leading-tight">
                      {selectedRole.password || "N/A"}
                    </span>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-2xl shadow-md transition-all active:scale-[0.99] mt-2"
                >
                  Close Profile
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Access Restricted Modal */}
        <AccessRestrictedModal
          isOpen={isAccessModalOpen}
          onClose={() => setIsAccessModalOpen(false)}
          title="Access Restricted"
          message="Accountant and Lab roles do not have permission to delete user roles."
        />
      </div>
    </div>
  );
}
