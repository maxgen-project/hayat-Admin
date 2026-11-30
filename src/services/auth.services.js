import api from "./api.js";
import { getRoles } from "./role.services.js";
const AUTH_STORAGE_KEY = "hayatplus_auth";

/* ======================
   AUTH HELPERS
====================== */
export const getAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const auth = raw ? JSON.parse(raw) : null;
    if (auth?.type && !localStorage.getItem("role")) {
      localStorage.setItem("role", String(auth.type).toLowerCase().trim());
    }
    if (auth?.email && !localStorage.getItem("admin_email")) {
      localStorage.setItem("admin_email", auth.email);
    }
    return auth;
  } catch {
    return null;
  }
};

export const setAuth = (auth) => {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  localStorage.setItem("role", String(auth?.type || "").toLowerCase().trim()); // Store role separately for easy access
  localStorage.setItem("admin_email", auth?.email || ""); // Store admin email separately for easy access
};

export const clearAuth = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("admin_email");
};

export const isAuthenticated = () => {
  return Boolean(getAuth());
};

/* ======================
   LOGIN FUNCTION
====================== */
export const loginAdmin = async ({ identifier, password }) => {
  const response = await api.get("/admin_login/");

  const users =
    response.data?.data ||
    response.data?.results ||
    [];

  const rawIdentifier = String(identifier || "").trim().toLowerCase();
  if (!rawIdentifier) {
    throw new Error("Email or mobile is required");
  }

  const user = users.find((u) => {
    const email = String(u?.email || "").toLowerCase();
    const mobile = String(u?.mobile_no || "").toLowerCase();
    return email === rawIdentifier || mobile === rawIdentifier;
  });

  if (!user) throw new Error("User not found");

  if (user.password !== password) throw new Error("Invalid password");

  const auth = {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile_no: user.mobile_no,
    type: user.type,
  };

  const fakeToken = `auth_${user.id}_${Date.now()}`;

  // ✅ STORE AUTH PROPERLY
  setAuth(auth);
  localStorage.setItem("token", fakeToken);

  return {
    user: auth,
    token: fakeToken,
  };
};


export const getAdminProfile = async () => {
  try {
    const roles = await getRoles();
    if (roles && Array.isArray(roles) && roles.length > 0) {
      return roles;
    }
    const response = await api.get("/admin_register/");
    return response.data;
  } catch (error) {
    console.error("Error fetching admin profile:", error);
    try {
      const response = await api.get("/admin_register/");
      return response.data;
    } catch (e) {
      throw error;
    }
  }
};

export const UpdateAdminRegister = async (id, payload) => {
  console.log("Updating admin profile with ID:", id);
  try {
    const response = await api.patch(`/admin_register/${id}/`, payload);
    
    // Also sync local auth storage if logged in user updated their profile
    const auth = getAuth();
    if (auth && (auth.id === id || String(auth.id) === String(id))) {
      const updatedAuth = {
        ...auth,
        name: payload.name !== undefined ? payload.name : auth.name,
        email: payload.email !== undefined ? payload.email : auth.email,
        mobile_no: payload.mobile_no !== undefined ? payload.mobile_no : auth.mobile_no,
        address: payload.address !== undefined ? payload.address : auth.address,
      };
      setAuth(updatedAuth);
    }

    return response.data;
  } catch (error) {
    console.error("Error updating admin profile:", error);
    throw error;
  }
};

export const resetPassword = async (payload) => {
  const response = await api.post("/reset_password/", payload);
  return response.data;
};
export const sendForgotPasswordOtp = async (payload) => {
  const response = await api.post("/forgot_password/send_otp/", payload);
  return response.data;
};

export const resetForgotPassword = async (payload) => {
  const response = await api.post("/forgot_password/reset/", payload);
  return response.data;
};