// src/components/Sidebar.jsx
import { NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  Users,
  UserCheck,
  BedDouble,
  FlaskConical,
  Settings,
  User,
  ShieldCheck
} from "lucide-react";
import { clearAuth } from "../services/auth.services";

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

  { name: "Staff", path: "/staff", icon: UserCheck, roles: ["superadmin"] },
  { name: "Staff Transactions", path: "/staff-transactions", icon: Users, roles: ["superadmin"] },
  { name: "Users", path: "/roles", icon: ShieldCheck, roles: ["superadmin"] },

  { name: "Beds", path: "/bed", icon: BedDouble, roles: ["superadmin"] },

  { name: "Services", path: "/service", icon: Users, roles: ["superadmin"] },
  { name: "Medicines", path: "/medicine", icon: Users, roles: ["superadmin"] },
  { name: "Reports", path: "/reports", icon: Users, roles: ["superadmin"] },

  { name: "Lab", path: "/lab", icon: FlaskConical, roles: ["superadmin", "subadmin", "lab", "accountant"] },



  { name: "Settings", path: "/settings", icon: Settings, roles: ["superadmin", "accountant", "subadmin", "lab"] },

];

export default function Sidebar({ open = false, onClose }) {
  const navigate = useNavigate();

  /* =========================
     GET USER ROLE
  ========================= */
  const role = localStorage.getItem("role") // lab | accountant | subadmin | superadmin

  /* =========================
     FILTER MENU BY ROLE
  ========================= */
  const menuItems = ALL_MENUS.filter(item =>
    item.roles.includes(role)
  );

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
        className={`w-40 bg-indigo-800 text-white flex flex-col md:sticky md:top-0 md:h-screen md:translate-x-0 fixed inset-y-0 left-0 z-50 transform transition-transform duration-200 print:hidden print-hidden ${open ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Header */}
        <div className="h-14 flex flex-col items-center justify-center border-b border-indigo-700 px-2 text-center shrink-0">
          <h1 className="text-sm font-bold capitalize truncate max-w-full">
            {role || "User"}
          </h1>
          <span className="text-[10px] text-indigo-300">Admin Panel</span>
        </div>

        {/* Menu */}
        <nav className="flex-1 p-2 overflow-y-auto scrollbar-hide space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-2.5 py-2 rounded-md transition text-xs font-medium ${isActive
                    ? "bg-indigo-900 shadow-md font-semibold"
                    : "hover:bg-indigo-700"
                  }`
                }
                onClick={onClose}
              >
                <Icon size={16} className="shrink-0" />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-indigo-700 shrink-0">
          <button
            onClick={() => {
              clearAuth();
              navigate("/login", { replace: true });
              onClose?.();
            }}
            className="w-full text-left px-2.5 py-2 rounded-md hover:bg-indigo-700 transition text-xs font-medium flex items-center gap-2"
          >
            Logout
          </button>
        </div>
      </div>
    </>
  );
}