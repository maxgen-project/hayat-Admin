// src/Router/Router.jsx
import { lazy, Suspense } from "react";
import { Navigate, createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "../components/Layout";
import RequireAuth from "../components/RequireAuth";
import { getAuth } from "../services/auth.services";
import PaymentHistory from "../Opd/PaymentHistory.jsx";
/* ===================== AUTH ===================== */
const Login = lazy(() => import("../Pages/Login"));

/* ===================== DASHBOARD ===================== */
const Dashboard = lazy(() => import("../Pages/Dashboard"));

/* ===================== DOCTOR ===================== */
const Doctor = lazy(() => import("../Pages/Doctor"));
const DoctorView = lazy(() => import("../Pages/DoctorView.jsx"));

/* ===================== STAFF ===================== */
const Staff = lazy(() => import("../Staff/staff.jsx"));
const StaffForm = lazy(() => import("../Staff/AddUpdateStaffForm.jsx"));
const StaffView = lazy(() => import("../Staff/StaffDetail.jsx"));
const StaffSalaryDetail = lazy(() => import("../Staff/StaffSalaryDetail.jsx"));

/* ===================== STAFF TRANSACTIONS ===================== */
const StaffTransactions = lazy(() => import("../StaffTransaction/staffTransaction.jsx"));
const StaffTransactionDetail = lazy(() => import("../StaffTransaction/staffTransactionDetail.jsx"));

/* ===================== BED ===================== */
const Bed = lazy(() => import("../Pages/Bed"));

/* ===================== SERVICE / MEDICINE ===================== */
const Service = lazy(() => import("../Pages/Service"));
const Medicine = lazy(() => import("../Pages/Medicine"));
const Complaints = lazy(() => import("../Pages/Complaints"));

/* ===================== CERTIFICATES / REPORTS ===================== */
const Home = lazy(() => import("../Pages/Home"));
const Reports = lazy(() => import("../Pages/Reports"));
const ManageIpd = lazy(() => import("../Pages/ManageIpd"));
const Certificates = lazy(() => import("../Pages/Certificates"));

/* ===================== LAB ===================== */
const Lab = lazy(() => import("../Pages/Lab"));

/* ===================== OPD ===================== */
const Opd = lazy(() => import("../Opd/Opd"));
const AddOpd = lazy(() => import("../Opd/AddOpd.jsx"));
const OpdVisit = lazy(() => import("../Opd/OpdVisit/OpdVisit.jsx"));
const AddVisit = lazy(() => import("../Opd/OpdVisit/AddVisit.jsx"));
const EditVisit = lazy(() => import("../Opd/OpdVisit/EditVisit.jsx"));
const OpdPrescription = lazy(() => import("../Opd/OpdPrescription.jsx"));
const OpdUpdate = lazy(() => import("../Opd/OpdUpdate"));

/* ===================== IPD ===================== */
const Ipd = lazy(() => import("../Ipd/Ipd.jsx"));
const AddIpd = lazy(() => import("../Ipd/IpdAdd.jsx"));
const ViewIpd = lazy(() => import("../Ipd/IpdView"));
const IpdUpdate = lazy(() => import("../Ipd/IpdUpdate"));
const IpdAllForms = lazy(() => import("../Ipd/IpdAllForms"));
const InvestigationChartTable = lazy(() => import("../Ipd/IpdInvestigation.jsx"));
const BPSugarChartTable = lazy(() => import("../Ipd/IpdSugarChart.jsx"));
const BedSwitchSection = lazy(() => import("../Ipd/IpdSwitchBed.jsx"));
const DischargePatient = lazy(() => import("../Ipd/IpdDischarge.jsx"));
const TreatmentChartTable = lazy(() => import("../Ipd/IpdTreatmentChart.jsx"));
const PaymentManagement = lazy(() => import("../Ipd/IpdPayment/PaymentManagement"));
const HospitalServiceBilling = lazy(() => import("../Ipd/IpdBill/HospitalServiceBilling"));
const DailyRound = lazy(() => import("../Ipd/IpdDailyRound/DailyRound.jsx"));

/* ===================== OTHER PAGES ===================== */
const Scalp = lazy(() => import("../Pages/Scalp.jsx"));
const Expenses = lazy(() => import("../Pages/Expenses.jsx"));
const Fc = lazy(() => import("../Pages/Fiteness_certificate.jsx"));
const FitnessView = lazy(() => import("../Pages/FitnessView.jsx"));
const DischargeCertificate = lazy(() => import("../Pages/DischargeCertificate/DischargeForm.jsx"));
const BirthCertificate = lazy(() => import("../Pages/Birth_certificate.jsx"));
const BirthView = lazy(() => import("../Pages/BirthView.jsx"));
const DeathManagement = lazy(() => import("../Pages/Death_certificate.jsx"));
const DeathView = lazy(() => import("../Pages/DeathView.jsx"));
const ExpenditureManagement = lazy(() => import("../Pages/Expenditure.jsx"));
const ExpenditureView = lazy(() => import("../Pages/ExpenditureView.jsx"));
const ReferManagement = lazy(() => import("../Pages/Refer_cetificate.jsx"));
const ReferView = lazy(() => import("../Pages/ReferView.jsx"));
const MedicalManagement = lazy(() => import("../Pages/Medical_certificate.jsx"));
const MedicalView = lazy(() => import("../Pages/MedicalView.jsx"));
const DischargeIpd = lazy(() => import("../Pages/DischargeCertificate/DischargeIpd.jsx"));
const DischargeIpdView = lazy(() => import("../Pages/DischargeCertificate/DischargeIpdView.jsx"));

/* ===================== ROLES ===================== */
const Roles = lazy(() => import("../Pages/Roles.jsx"));

/* ===================== SETTINGS ===================== */
const Settings = lazy(() => import("../Pages/Setting"));

/* ===================== DEVELOPER TASKS ===================== */
const DeveloperTasks = lazy(() => import("../Pages/DeveloperTasks"));

/* ===================== SUSPENSE FALLBACK ===================== */
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

// Wraps a route element in Suspense so its lazy chunk shows a spinner
// while loading instead of a blank screen. Every lazy page goes through
// this before being used as a route `element`.
const withSuspense = (element) => <Suspense fallback={<PageLoader />}>{element}</Suspense>;

/* ===================== ROLE GUARD ===================== */
const RoleRoute = ({ allow, children }) => {
  const auth = getAuth();
  if (!auth) return <Navigate to="/login" replace />;

  const rawRole = (auth?.type || localStorage.getItem("role") || "").toLowerCase().trim();
  const role = (rawRole === "admin" || rawRole === "super admin" || rawRole === "super_admin") ? "superadmin" : rawRole;

  if (role === "superadmin") return children;

  if (!allow.map(r => r.toLowerCase().trim()).includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

/* ===================== ROLE-BASED ROUTE CONFIGURATION ===================== */
const roleAccess = {
  // Lab role - only lab and profile (dashboard)
  lab: {
    allowedRoutes: [
      'dashboard',
      'opd',
      'ipd',
      'lab',
      'profile',
      'developer'
    ],
    exactRoutes: [
      '/developer',
      '/lab',
      '/opd',
      '/add-opd',
      '/opd-visit/:id',
      '/add-opd-visit/:id',
      '/edit-opd-visit/:id',
      '/opd-update/:id',
      '/opd-prescription/:id',
      '/ipd',
      '/add-ipd',
      '/view-ipd/:id',
      '/ipd-update/:id',
      '/ipd-forms/:id',
      '/investigation/:id',
      '/ipd-bp-chart/:id',
      '/ipd-bed-switch/:id',
      '/ipd-discharge/:id',
      '/ipd-treatment-chart/:id',
      '/ipd-payment/:id',
      '/ipd-bill/:id',
      '/ipd-daily-round/:id',
      '/ipd-discharge-certificate/:ipdId'
    ]
  },

  // Accountant role - home, opd, ipd, lab, settings
  accountant: {
    allowedRoutes: [
      'dashboard',
      'opd',
      'ipd',
      'lab',
      'developer'
      // 'settings'
    ],
    exactRoutes: [
      '/developer',
      '/lab',
      '/opd',
      '/add-opd',
      '/opd-visit/:id',
      '/add-opd-visit/:id',
      '/edit-opd-visit/:id',
      '/opd-update/:id',
      '/opd-prescription/:id',
      '/ipd',
      '/add-ipd',
      '/view-ipd/:id',
      '/ipd-update/:id',
      '/ipd-forms/:id',
      '/ipd-payment/:id',
      '/ipd-bill/:id',
      '/ipd-daily-round/:id',
      '/ipd-discharge-certificate/:ipdId'
    ]
  },

  // Subadmin role - home, opd, ipd, lab, settings
  subadmin: {
    allowedRoutes: [
      'dashboard',
      'opd',
      'ipd',
      'lab',
      'developer'
      // 'settings'
    ],
    exactRoutes: [
      '/developer',
      '/opd',
      '/add-opd',
      '/opd-visit/:id',
      '/add-opd-visit/:id',
      '/edit-opd-visit/:id',
      '/opd-update/:id',
      '/opd-prescription/:id',
      '/ipd',
      '/add-ipd',
      '/view-ipd/:id',
      '/ipd-update/:id',
      '/ipd-forms/:id',
      '/investigation/:id',
      '/ipd-bp-chart/:id',
      '/ipd-bed-switch/:id',
      '/ipd-discharge/:id',
      '/ipd-treatment-chart/:id',
      '/ipd-payment/:id',
      '/ipd-bill/:id',
      '/ipd-daily-round/:id',
      '/ipd-discharge-certificate/:ipdId',
      '/lab',
      '/staff',
      '/add-staff',
      '/edit-staff/:staffId',
      '/view-staff/:staffId',
      '/staff-salary-detail/:staffId'
    ]
  },

  // Superadmin - all routes
  superadmin: {
    allowedRoutes: 'all' // Special flag for superadmin
  }
};

// Helper component to check route access based on role
const ProtectedRoute = ({ children, path }) => {
  const auth = getAuth();
  if (!auth) return <Navigate to="/login" replace />;

  const rawRole = (auth?.type || localStorage.getItem("role") || "").toLowerCase().trim();
  const role = (rawRole === "admin" || rawRole === "super admin" || rawRole === "super_admin") ? "superadmin" : rawRole;

  // Superadmin has access to everything
  if (!role || role === 'superadmin') return children;

  // Check if role exists in roleAccess
  if (!roleAccess[role]) {
    return <Navigate to="/dashboard" replace />;
  }

  // If role has allowedRoutes = 'all', grant access
  if (roleAccess[role].allowedRoutes === 'all') return children;

  // Check if the current path is allowed
  const isAllowed = roleAccess[role].exactRoutes?.some(route => {
    // Convert route pattern to regex (simple implementation)
    const pattern = route.replace(/:[^/]+/g, '[^/]+');
    const regex = new RegExp(`^${pattern}$`);
    return regex.test(path);
  });

  if (isAllowed) return children;

  // Redirect to dashboard if not allowed
  return <Navigate to="/dashboard" replace />;
};

// Helper component to restrict developer route to Localhost & Vercel deployment URLs only
const DevOnlyRoute = ({ children }) => {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const isAllowedEnv =
    import.meta.env.DEV ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".local") ||
    host.endsWith(".vercel.app");

  if (!isAllowedEnv) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

/* ===================== ROUTER ===================== */
const router = createBrowserRouter([
  { path: "/login", element: withSuspense(<Login />) },

  {
    path: "/",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      // Dashboard - accessible to all authenticated users
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: withSuspense(<Dashboard />) },
      {
        path: "developer",
        element: withSuspense(
          <DevOnlyRoute>
            <DeveloperTasks />
          </DevOnlyRoute>
        ),
      },

      /* SUPERADMIN ONLY ROUTES */
      {
        path: "doctor",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Doctor />
          </RoleRoute>
        ),
      },
      {
        path: "doctor-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "accountant"]}>
            <DoctorView />
          </RoleRoute>
        )
      },
      {
        path: "staff",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "admin"]}>
            <Staff />
          </RoleRoute>
        ),
      },
      {
        path: "add-staff",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "admin"]}>
            <StaffForm />
          </RoleRoute>
        ),
      },
      {
        path: "edit-staff/:staffId",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "admin"]}>
            <StaffForm />
          </RoleRoute>
        ),
      },
      {
        path: "view-staff/:staffId",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "admin"]}>
            <StaffView />
          </RoleRoute>
        ),
      },
      {
        path: "staff-salary-detail/:staffId",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "admin"]}>
            <StaffSalaryDetail />
          </RoleRoute>
        ),
      },
      {
        path: "staff-transactions",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <StaffTransactions />
          </RoleRoute>
        ),
      },
      {
        path: "staff-transactions-detail/:staffId",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <StaffTransactionDetail />
          </RoleRoute>
        ),
      },
      {
        path: "bed",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Bed />
          </RoleRoute>
        ),
      },
      {
        path: "service",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Service />
          </RoleRoute>
        ),
      },
      {
        path: "medicine",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Medicine />
          </RoleRoute>
        ),
      },
      {
        path: "complaint",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Complaints />
          </RoleRoute>
        ),
      },
      {
        path: "complaints",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Complaints />
          </RoleRoute>
        ),
      },
      {
        path: "discharge-ipd",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DischargeIpd />
          </RoleRoute>
        ),
      },
      {
        path: "/discharge-ipd/view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DischargeIpdView />
          </RoleRoute>
        ),
      },
      {
        path: "home",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <Home />
          </RoleRoute>
        ),
      },
      {
        path: "expenses",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <Expenses />
          </RoleRoute>
        ),
      },
      {
        path: "certificates",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Certificates />
          </RoleRoute>
        ),
      },
      {
        path: "reports",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Reports />
          </RoleRoute>
        ),
      },
      {
        path: "manage-ipd",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <ManageIpd />
          </RoleRoute>
        ),
      },
      {
        path: "scalp",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "accountant"]}>
            <Scalp />
          </RoleRoute>
        ),
      },
      {
        path: "fitness-certificate",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "accountant"]}>
            <Fc />
          </RoleRoute>
        ),
      },
      {
        path: "/fitness-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "subadmin", "accountant"]}>
            <FitnessView />
          </RoleRoute>
        ),
      },
      {
        path: "discharge/new",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DischargeCertificate />
          </RoleRoute>
        ),
      },
      {
        path: "discharge/ipd/:ipdId",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DischargeCertificate />
          </RoleRoute>
        ),
      },
      {
        path: "discharge/edit/:dischargeId",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DischargeCertificate />
          </RoleRoute>
        ),
      },
      {
        path: "birth-certificate",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <BirthCertificate />
          </RoleRoute>
        ),
      },
      {
        path: "birth-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <BirthView />
          </RoleRoute>
        ),
      },
      {
        path: "death-certificate",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DeathManagement />
          </RoleRoute>
        ),
      },
      {
        path: "death-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <DeathView />
          </RoleRoute>
        ),
      },
      {
        path: "expenditure",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <ExpenditureManagement />
          </RoleRoute>
        ),
      },
      {
        path: "expenditure-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <ExpenditureView />
          </RoleRoute>
        ),
      },
      {
        path: "refer",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <ReferManagement />
          </RoleRoute>
        ),
      },
      {
        path: "refer-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <ReferView />
          </RoleRoute>
        ),
      },
      {
        path: "medical-certificate",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <MedicalManagement />
          </RoleRoute>
        ),
      },
      {
        path: "medical-view/:id",
        element: withSuspense(
          <RoleRoute allow={["superadmin", "accountant", "subadmin"]}>
            <MedicalView />
          </RoleRoute>
        ),
      },

      /* LAB ROUTES - Accessible to lab, subadmin, superadmin */
      {
        path: "lab",
        element: withSuspense(
          <RoleRoute allow={["lab", "subadmin", "superadmin"]}>
            <Lab />
          </RoleRoute>
        ),
      },

      /* OPD ROUTES - Accessible to accountant, subadmin, superadmin */
      {
        path: "opd",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <Opd />
          </RoleRoute>
        ),
      },
      {
        path: "payment-history",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <PaymentHistory />
          </RoleRoute>
        ),
      },
      {
        path: "add-opd",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <AddOpd />
          </RoleRoute>
        ),
      },
      {
        path: "opd-visit/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <OpdVisit />
          </RoleRoute>
        ),
      },
      {
        path: "add-opd-visit/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <AddVisit />
          </RoleRoute>
        ),
      },
      {
        path: "edit-opd-visit/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <EditVisit />
          </RoleRoute>
        ),
      },
      {
        path: "opd-update/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <OpdUpdate />
          </RoleRoute>
        ),
      },
      {
        path: "opd-prescription/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <OpdPrescription />
          </RoleRoute>
        ),
      },

      /* IPD ROUTES - Accessible to accountant, subadmin, superadmin */
      {
        path: "ipd",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <Ipd />
          </RoleRoute>
        ),
      },
      {
        path: "add-ipd",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <AddIpd />
          </RoleRoute>
        ),
      },
      {
        path: "view-ipd/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <ViewIpd />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-update/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <IpdUpdate />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-forms/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <IpdAllForms />
          </RoleRoute>
        ),
      },
      {
        path: "investigation/:id",
        element: withSuspense(
          <RoleRoute allow={["subadmin", "superadmin", "accountant"]}>
            <InvestigationChartTable />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-bp-chart/:id",
        element: withSuspense(
          <RoleRoute allow={["subadmin", "superadmin", "accountant"]}>
            <BPSugarChartTable />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-bed-switch/:id",
        element: withSuspense(
          <RoleRoute allow={["subadmin", "superadmin", "accountant"]}>
            <BedSwitchSection />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-discharge/:id",
        element: withSuspense(
          <RoleRoute allow={["subadmin", "superadmin", "accountant"]}>
            <DischargePatient />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-treatment-chart/:id",
        element: withSuspense(
          <RoleRoute allow={["subadmin", "superadmin", "accountant"]}>
            <TreatmentChartTable />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-payment/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <PaymentManagement />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-bill/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <HospitalServiceBilling />
          </RoleRoute>
        ),
      },
      {
        path: "ipd-daily-round/:id",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin"]}>
            <DailyRound />
          </RoleRoute>
        ),
      },

      /* SETTINGS - Accessible to accountant, subadmin, superadmin */
      {
        path: "settings",
        element: withSuspense(
          <RoleRoute allow={["accountant", "subadmin", "superadmin", "lab"]}>
            <Settings />
          </RoleRoute>
        ),
      },

      /* ROLES - Accessible only to superadmin */
      {
        path: "roles",
        element: withSuspense(
          <RoleRoute allow={["superadmin"]}>
            <Roles />
          </RoleRoute>
        ),
      },

      /* CATCH ALL */
      { path: "*", element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
