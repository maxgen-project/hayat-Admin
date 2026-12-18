// src/components/Sidebar.jsx
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Users,
  UserCheck,
  BedDouble,
  FlaskConical,
  Settings,
  User,
  ShieldCheck,
  Code2,
  Database
} from "lucide-react";
import { clearAuth, getAuth } from "../services/auth.services";

/* =========================
   ALL MENU DEFINITIONS
========================= */
const ALL_MENUS = [
  { name: "Dashboard", path: "/dashboard", icon: Home, roles: ["superadmin", "accountant", "subadmin", "lab"] },
  { name: "Home", path: "/home", icon: Users, roles: ["superadmin", "accountant", "subadmin", "lab"] },
  { name: "OPD", path: "/opd", icon: Users, roles: ["superadmin", "accountant", "subadmin", "lab"] },
  { name: "Payment Details", path: "/payment-history", icon: Users, roles: ["superadmin", "subadmin"] },
  { name: "IPD", path: "/ipd", icon: Users, roles: ["superadmin", "accountant", "subadmin", "lab"] },
  { name: "Certificates", path: "/certificates", icon: Users, roles: ["superadmin"] },

  { name: "Doctors", path: "/doctor", icon: Users, roles: ["superadmin"] },

  { name: "Staff", path: "/staff", icon: UserCheck, roles: ["superadmin", "subadmin", "admin"] },
  { name: "Staff Transactions", path: "/staff-transactions", icon: Users, roles: ["superadmin"] },
  { name: "Users", path: "/roles", icon: ShieldCheck, roles: ["superadmin"] },

  { name: "Beds", path: "/bed", icon: BedDouble, roles: ["superadmin"] },

  { name: "Services", path: "/service", icon: Users, roles: ["superadmin"] },
  { name: "Medicines", path: "/medicine", icon: Users, roles: ["superadmin"] },
  { name: "Complaints", path: "/complaint", icon: Users, roles: ["superadmin"] },
  { name: "Reports", path: "/reports", icon: Users, roles: ["superadmin"] },
  { name: "Manage IPD", path: "/manage-ipd", icon: Database, roles: ["superadmin"] },

  { name: "Lab", path: "/lab", icon: FlaskConical, roles: ["superadmin", "subadmin", "lab", "accountant"] },

  { name: "Settings", path: "/settings", icon: Settings, roles: ["superadmin", "accountant", "subadmin", "lab"] },

];

export default function Sidebar({ open = false, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  /* =========================
     GET USER ROLE
  ========================= */
  const auth = getAuth();
  const rawRole = (localStorage.getItem("role") || auth?.type || "superadmin").toLowerCase().trim();
  const role = (rawRole === "admin" || rawRole === "super admin" || rawRole === "super_admin")
    ? "superadmin"
    : (rawRole || "superadmin");

  // Keep localStorage synced if role was not explicitly stored
  if (role && !localStorage.getItem("role")) {
    localStorage.setItem("role", role);
  }

  /* =========================
     FILTER MENU BY ROLE
  ========================= */
  const menuItems = ALL_MENUS.filter(item => {
    if (!role || role === "superadmin") return true;
    return item.roles.some(r => r.toLowerCase().trim() === role);
  });

  return (
    <>
      {/* Overlay (Mobile) */}
      <button
        type="button"
        className={`md:hidden fixed inset-0 bg-black/40 transition-opacity z-40 ${open ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        aria-label="Close menu"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div
        style={{ backgroundColor: "rgb(1, 65, 162)" }}
        className={`w-40 text-white flex flex-col md:sticky md:top-0 md:h-screen md:translate-x-0 fixed inset-y-0 left-0 z-50 transform transition-transform duration-200 print:hidden print-hidden ${open ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Header */}
        <div className="py-2.5 flex flex-col items-center justify-center border-b border-white/10 px-2.5 text-center shrink-0">
          <div className="bg-white rounded-sm p-2 shadow-sm flex items-center justify-center w-full">
            <img
              src="/logo-invert-cropped.jpeg"
              alt="Logo"
              className="w-full h-auto max-h-9 object-contain"
            />
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 p-2 overflow-y-auto scrollbar-hide space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const itemDisplayName = item.path === "/settings"
              ? (role ? (role.charAt(0).toUpperCase() + role.slice(1)) : "Settings")
              : item.name;

            const isDashboard = item.path === "/dashboard" && (location.pathname === "/" || location.pathname === "/dashboard");

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-2.5 py-2 rounded-md transition text-xs font-medium ${(isActive || isDashboard)
                    ? "bg-black/25 shadow-md font-semibold text-white"
                    : "hover:bg-white/10 text-blue-50"
                  }`
                }
                onClick={onClose}
              >
                <Icon size={16} className="shrink-0" />
                <span className="truncate">{itemDisplayName}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-2 border-t border-white/15 shrink-0 space-y-1">
          <button
            onClick={() => {
              clearAuth();
              navigate("/login", { replace: true });
              onClose?.();
            }}
            className="w-full text-left px-2.5 py-2 rounded-md hover:bg-white/10 transition text-xs font-medium flex items-center gap-2 text-blue-50"
          >
            Logout
          </button>
          <div className="text-[10px] text-blue-200 text-center pt-1 pb-0.5 font-medium tracking-wider uppercase opacity-80">
            Admin Panel
          </div>
        </div>
      </div>
    </>
  );
}