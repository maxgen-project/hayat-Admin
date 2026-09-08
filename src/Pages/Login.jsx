import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loginAdmin, sendForgotPasswordOtp, resetForgotPassword } from "../services/auth.services";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ---- Forgot Password states ----
  const [view, setView] = useState("login"); // "login" | "forgot-email" | "forgot-reset"
  const [fpEmail, setFpEmail] = useState("");
  const [fpOtp, setFpOtp] = useState("");
  const [fpNewPassword, setFpNewPassword] = useState("");
  const [fpConfirmPassword, setFpConfirmPassword] = useState("");
  const [fpLoading, setFpLoading] = useState(false);
  const [fpError, setFpError] = useState("");
  const [fpSuccess, setFpSuccess] = useState("");

  // redirect path after login
  const from = location.state?.from?.pathname || "/dashboard";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      let res = await loginAdmin({ identifier, password });
      console.log("Login successful:", res);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const resetForgotState = () => {
    setFpEmail("");
    setFpOtp("");
    setFpNewPassword("");
    setFpConfirmPassword("");
    setFpError("");
    setFpSuccess("");
  };

  const handleBackToLogin = () => {
    resetForgotState();
    setView("login");
  };

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setFpError("");

    if (!fpEmail.trim()) {
      setFpError("Email is required");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(fpEmail)) {
      setFpError("Please enter a valid email");
      return;
    }

    setFpLoading(true);
    try {
      await sendForgotPasswordOtp({ email: fpEmail });
      setFpSuccess("OTP sent to your email");
      setView("forgot-reset");
      setTimeout(() => setFpSuccess(""), 3000);
    } catch (err) {
      setFpError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to send OTP"
      );
    } finally {
      setFpLoading(false);
    }
  };

  // Step 2: Reset password with OTP
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setFpError("");

    if (!fpOtp.trim()) {
      setFpError("OTP is required");
      return;
    }
    if (!fpNewPassword.trim()) {
      setFpError("New password is required");
      return;
    }
    if (fpNewPassword.length < 6) {
      setFpError("Password must be at least 6 characters");
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setFpError("Passwords do not match");
      return;
    }

    setFpLoading(true);
    try {
      await resetForgotPassword({
        email: fpEmail,
        otp: fpOtp,
        new_password: fpNewPassword,
        confirm_password: fpConfirmPassword,
      });
      setFpSuccess("Password reset successfully! Please login.");
      setTimeout(() => {
        resetForgotState();
        setView("login");
      }, 2000);
    } catch (err) {
      setFpError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to reset password. Please check your OTP."
      );
    } finally {
      setFpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setFpError("");
    setFpLoading(true);
    try {
      await sendForgotPasswordOtp({ email: fpEmail });
      setFpSuccess("OTP resent to your email");
      setTimeout(() => setFpSuccess(""), 3000);
    } catch (err) {
      setFpError(
        err?.response?.data?.message || err?.message || "Failed to resend OTP"
      );
    } finally {
      setFpLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-200 p-6">

        {/* ============ LOGIN VIEW ============ */}
        {view === "login" && (
          <>
            <div className="flex flex-col items-center justify-center mb-2">
              <img
                src="/logo.jpeg"
                alt="Logo"
                className="w-16 h-16 object-cover rounded-xl shadow-sm border border-gray-200 p-0.5 bg-white mb-2"
              />
              <h1 className="text-2xl font-bold text-gray-800 text-center">Admin Login</h1>
            </div>

            {error && (
              <div className="mt-4 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email / Mobile
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter Email"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setView("forgot-email")}
                    className="text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>
          </>
        )}

        {/* ============ FORGOT PASSWORD - STEP 1: EMAIL ============ */}
        {view === "forgot-email" && (
          <>
            <h1 className="text-2xl font-bold text-gray-800 text-center">Forgot Password</h1>
            <p className="text-sm text-gray-500 text-center mt-1">
              Enter your email to receive an OTP
            </p>

            {fpError && (
              <div className="mt-4 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded">
                {fpError}
              </div>
            )}
            {fpSuccess && (
              <div className="mt-4 bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
                {fpSuccess}
              </div>
            )}

            <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={fpEmail}
                  onChange={(e) => setFpEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={fpLoading}
                className="w-full bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {fpLoading ? "Sending OTP..." : "Send OTP"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full text-gray-600 py-2 hover:text-gray-800 text-sm"
              >
                ← Back to Login
              </button>
            </form>
          </>
        )}

        {/* ============ FORGOT PASSWORD - STEP 2: OTP + NEW PASSWORD ============ */}
        {view === "forgot-reset" && (
          <>
            <h1 className="text-2xl font-bold text-gray-800 text-center">Reset Password</h1>
            <p className="text-sm text-gray-500 text-center mt-1">
              OTP sent to <span className="font-medium">{fpEmail}</span>
            </p>

            {fpError && (
              <div className="mt-4 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded">
                {fpError}
              </div>
            )}
            {fpSuccess && (
              <div className="mt-4 bg-green-100 border border-green-400 text-green-700 px-4 py-2 rounded">
                {fpSuccess}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OTP
                </label>
                <input
                  type="text"
                  value={fpOtp}
                  onChange={(e) => setFpOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  maxLength="6"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={fpNewPassword}
                  onChange={(e) => setFpNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={fpConfirmPassword}
                  onChange={(e) => setFpConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={fpLoading}
                className="w-full bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {fpLoading ? "Resetting..." : "Reset Password"}
              </button>

              <div className="flex justify-between text-sm">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={fpLoading}
                  className="text-indigo-600 hover:text-indigo-800 hover:underline"
                >
                  Resend OTP
                </button>
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="text-gray-600 hover:text-gray-800"
                >
                  ← Back to Login
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}