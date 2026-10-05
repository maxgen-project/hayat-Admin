import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  X,
  Edit2,
  User,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";

import {
  getAdminProfile,
  UpdateAdminRegister,
  resetPassword,
  getAuth,
} from "../services/auth.services";

export default function AdminProfile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  const validatePasswordForm = () => {
    if (!passwordData.old_password.trim()) {
      setPasswordError("Current password is required");
      return false;
    }
    if (!passwordData.new_password.trim()) {
      setPasswordError("New password is required");
      return false;
    }
    if (passwordData.new_password.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return false;
    }
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordError("New password and confirm password do not match");
      return false;
    }
    if (passwordData.old_password === passwordData.new_password) {
      setPasswordError("New password must be different from current password");
      return false;
    }
    return true;
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!validatePasswordForm()) return;

    setPasswordLoading(true);
    try {
      const payload = {
        email: formData.email,
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
        confirm_password: passwordData.confirm_password,
      };

      await resetPassword(payload);

      setPasswordSuccess("Password changed successfully!");
      setPasswordData({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });

      setTimeout(() => {
        setPasswordSuccess("");
        setShowPasswordForm(false);
      }, 2000);
    } catch (err) {
      console.error("Error resetting password:", err);
      setPasswordError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to change password. Please check your current password.",
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const handlePasswordCancel = () => {
    setPasswordData({
      old_password: "",
      new_password: "",
      confirm_password: "",
    });
    setPasswordError("");
    setShowPasswordForm(false);
  };
  // Get role from localStorage
  const userRole = localStorage.getItem("role") || "Admin";
  const userEmail = localStorage.getItem("admin_email") || "admin@gmail.com";

  // Form state
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    address: "",
    email: "",
    mobile_no: "",
    role: userRole,
  });

  // Original data for cancel
  const [originalData, setOriginalData] = useState({});

  // Fetch admin profile on component mount
  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setFetchLoading(true);
    setError("");

    const authUser = getAuth();
    const storedRole = localStorage.getItem("role") || authUser?.type || "";
    const storedEmail = localStorage.getItem("admin_email") || authUser?.email || "";
    const authMobile = authUser?.mobile_no;

    try {
      const response = await getAdminProfile();
      console.log("API Response:", response, storedRole);

      let allUsers = [];
      if (Array.isArray(response)) {
        allUsers = response;
      } else if (response?.data && Array.isArray(response.data)) {
        allUsers = response.data;
      } else if (response?.results && Array.isArray(response.results)) {
        allUsers = response.results;
      }

      const cleanStr = (s) => String(s || "").trim().toLowerCase();
      const targetEmail = cleanStr(storedEmail || authUser?.email);
      const targetRole = cleanStr(storedRole || authUser?.type);

      // 1. Primary check: Match Email AND Role (type)
      let userProfile = allUsers.find((ii) => {
        const itemEmail = cleanStr(ii.email);
        const itemRole = cleanStr(ii.type);
        return targetEmail && targetRole && itemEmail === targetEmail && itemRole === targetRole;
      });

      // 2. Secondary check: Match Email alone
      if (!userProfile && targetEmail) {
        userProfile = allUsers.find((ii) => cleanStr(ii.email) === targetEmail);
      }

      // 3. Tertiary check: Match Mobile Number & Role
      if (!userProfile && authMobile) {
        const targetMobile = cleanStr(authMobile);
        userProfile = allUsers.find((ii) => {
          const itemMobile = cleanStr(ii.mobile_no);
          const itemRole = cleanStr(ii.type);
          return itemMobile === targetMobile && itemRole === targetRole;
        });
      }

      // Merge matched userProfile with authUser fallbacks
      const finalId = userProfile?.id || authUser?.id || "";
      const finalName = userProfile?.name || authUser?.name || "";
      const finalAddress = userProfile?.address || authUser?.address || "";
      const finalEmail = userProfile?.email || authUser?.email || storedEmail || "";
      const finalMobile =
        userProfile?.mobile_no?.toString() ||
        authUser?.mobile_no?.toString() ||
        "";
      const finalRole = userProfile?.type || authUser?.type || storedRole || "Admin";

      const newFormData = {
        id: finalId,
        name: finalName,
        address: finalAddress,
        email: finalEmail,
        mobile_no: finalMobile,
        role: finalRole,
      };

      setFormData(newFormData);
      setOriginalData(newFormData);
    } catch (err) {
      console.error("Error fetching profile:", err);
      if (authUser) {
        const fallbackFormData = {
          id: authUser.id || "",
          name: authUser.name || "",
          address: authUser.address || "",
          email: authUser.email || storedEmail || "",
          mobile_no: authUser.mobile_no?.toString() || "",
          role: authUser.type || storedRole || "Admin",
        };
        setFormData(fallbackFormData);
        setOriginalData(fallbackFormData);
      } else {
        setError("Failed to load profile data");
      }
    } finally {
      setFetchLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // For mobile number, only allow digits
    if (name === "mobile_no") {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
      setFormData((prev) => ({ ...prev, [name]: digitsOnly }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError("Name is required");
      return false;
    }
    if (!formData.email.trim()) {
      setError("Email is required");
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      setError("Please enter a valid email");
      return false;
    }
    if (formData.mobile_no && formData.mobile_no.length !== 10) {
      setError("Mobile number must be exactly 10 digits");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        name: formData.name,
        address: formData.address,
        email: formData.email,
        mobile_no: formData.mobile_no
          ? parseInt(formData.mobile_no)
          : undefined,
      };

      // Remove undefined fields
      Object.keys(payload).forEach(
        (key) => payload[key] === undefined && delete payload[key],
      );
    
      console.log("Updating profile with ID:", formData.id);
      console.log("Payload:", payload);

      // Pass both id and payload correctly
      const response = await UpdateAdminRegister(formData.id, payload);
      console.log("Update response:", response);

      setSuccess("Profile updated successfully!");
      setIsEditing(false);

      // Refresh profile data to get latest
      await fetchProfile();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      console.error("Error updating profile:", err);
      setError(err?.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData(originalData);
    setIsEditing(false);
    setError("");
  };

  if (fetchLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  // Check if we have profile data
  if (!formData.id && !formData.email && !formData.name) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl">
          <Briefcase size={48} className="text-purple-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            No Profile Found
          </h2>
          <p className="text-gray-600 mb-4">
            No {userRole} profile exists in the system.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-pink-50 to-blue-100 p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header with Back Button */}
        <div className="flex items-center gap-4 mb-6">
         
          <h1 className="text-3xl font-bold text-gray-800">My Profile</h1>
        </div>

        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header with role badge */}
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <Briefcase size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Logged in as</p>
                  <p className="text-white font-semibold text-lg capitalize">
                    {userRole}
                  </p>
                </div>
              </div>
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all flex items-center gap-2"
                >
                  <Edit2 size={16} />
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6">
            {/* Success Message */}
            {success && (
              <div className="mb-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                <span>✓</span>
                {success}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-5">
              {/* Name Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <User size={16} className="text-gray-400" />
                  Full Name <span className="text-red-500">*</span>
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                    required
                  />
                ) : (
                  <div className="px-4 py-2.5 bg-gray-50 rounded-lg text-gray-800">
                    {formData.name || "-"}
                  </div>
                )}
              </div>

              {/* Email Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <Mail size={16} className="text-gray-400" />
                  Email Address <span className="text-red-500">*</span>
                </label>
                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    disabled
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter your email"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                    required
                  />
                ) : (
                  <div className="px-4 py-2.5 bg-gray-50 rounded-lg text-gray-800">
                    {formData.email || "-"}
                  </div>
                )}
              </div>

              {/* Mobile Number Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <Phone size={16} className="text-gray-400" />
                  Mobile Number
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    name="mobile_no"
                    value={formData.mobile_no}
                    onChange={handleInputChange}
                    disabled
                    placeholder="Enter 10-digit mobile number"
                    maxLength="10"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                  />
                ) : (
                  <div className="px-4 py-2.5 bg-gray-50 rounded-lg text-gray-800">
                    {formData.mobile_no || "-"}
                  </div>
                )}
              </div>

              {/* Address Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <MapPin size={16} className="text-gray-400" />
                  Address
                </label>
                {isEditing ? (
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Enter your address"
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition resize-none"
                  />
                ) : (
                  <div className="px-4 py-2.5 bg-gray-50 rounded-lg text-gray-800 min-h-[80px]">
                    {formData.address || "-"}
                  </div>
                )}
              </div>

              {/* Role Field (Read-only) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                  <Briefcase size={16} className="text-gray-400" />
                  Role
                </label>
                <div className="px-4 py-2.5 bg-purple-50 rounded-lg text-purple-700 font-medium capitalize">
                  {formData.role}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            {isEditing && (
              <div className="flex gap-3 mt-8">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2.5 rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={loading}
                  className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                >
                  <X size={18} />
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
        {/* Change Password Card */}
        <div className="mt-6 bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <Lock size={24} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-semibold text-lg">
                    Change Password
                  </p>
                </div>
              </div>
              {!showPasswordForm && (
                <button
                  onClick={() => setShowPasswordForm(true)}
                  className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all flex items-center gap-2"
                >
                  <Edit2 size={16} />
                  Change
                </button>
              )}
            </div>
          </div>

          {showPasswordForm && (
            <form onSubmit={handlePasswordSubmit} className="p-6">
              {passwordSuccess && (
                <div className="mb-4 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2">
                  <span>✓</span>
                  {passwordSuccess}
                </div>
              )}
              {passwordError && (
                <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
                  {passwordError}
                </div>
              )}

              <div className="space-y-5">
                {/* Old Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Lock size={16} className="text-gray-400" />
                    Current Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showOldPassword ? "text" : "password"}
                      name="old_password"
                      value={passwordData.old_password}
                      onChange={handlePasswordInputChange}
                      placeholder="Enter current password"
                      className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPassword(!showOldPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showOldPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Lock size={16} className="text-gray-400" />
                    New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      name="new_password"
                      value={passwordData.new_password}
                      onChange={handlePasswordInputChange}
                      placeholder="Enter new password"
                      className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                    <Lock size={16} className="text-gray-400" />
                    Confirm New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirm_password"
                      value={passwordData.confirm_password}
                      onChange={handlePasswordInputChange}
                      placeholder="Re-enter new password"
                      className="w-full px-4 py-2.5 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
                      required
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-8">
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2.5 rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {passwordLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Update Password
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePasswordCancel}
                  disabled={passwordLoading}
                  className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                >
                  <X size={18} />
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
        {/* Info Card */}
        <div className="mt-6 bg-white/50 backdrop-blur-sm rounded-xl p-4 border border-purple-100">
          <p className="text-sm text-gray-600 flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-purple-600 rounded-full"></span>
            Your profile information is secure and only visible to authorized
            personnel.
          </p>
        </div>
      </div>
    </div>
  );
}
