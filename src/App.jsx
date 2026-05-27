import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import Setup from './components/Setup';
import PatientView from './components/PatientView';
import ObservationsView from './components/ObservationView';
import MedicationsView from './components/MedicationsView';
import PractitionersView from './components/PractitionersView';
import OrganizationsView from './components/OrganizationsView';
import ConditionsView from './components/ConditionsView';
import AppointmentsView from './components/AppointmentsView';
import ClaimsView from './components/ClaimsView';
import CoveragesView from './components/CoveragesView';
import TerminologyView from './components/TerminologyView';
import { Button } from "@/components/ui/button";

// --- 1. Data Structures ---
const topbarMeta = {
  dashboard: { crumb: "Home", title: "Dashboard" },
  patients: { crumb: "Administration · Level 3", title: "Patient registry" },
  practitioners: { crumb: "Administration · Level 3", title: "Practitioners" },
  organizations: { crumb: "Administration · Level 3", title: "Organizations" },
  observations: { crumb: "Clinical · Level 4", title: "Observations" },
  medications: { crumb: "Clinical · Level 4", title: "Medications" },
  conditions: { crumb: "Clinical · Level 4", title: "Conditions" },
  appointments: { crumb: "Workflow · Level 4", title: "Appointments" },
  claims: { crumb: "Financial · Level 4", title: "Claims" },
  coverage: { crumb: "Financial · Level 4", title: "Coverage" },
  terminology: { crumb: "System · Level 2", title: "Terminology browser" },
  conformance: { crumb: "System · Level 2", title: "Conformance & validation" },
  settings: { crumb: "System", title: "Settings" },
};

const nav = [
  { section: "Overview" },
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { section: "Administration · L3" },
  { id: "patients", label: "Patients", icon: "👤", path: "/" }, // Patients is the root path
  { id: "practitioners", label: "Practitioners", icon: "🩺", badge: null },
  { id: "organizations", label: "Organizations", icon: "🏥", badge: null },
  { section: "Clinical · L4" },
  { id: "observations", label: "Observations", icon: "🔬", badge: null },
  { id: "medications", label: "Medications", icon: "💊" },
  { id: "conditions", label: "Conditions", icon: "📋" },
  { id: "appointments", label: "Appointments", icon: "📅", badge: { label: "3", type: "amber" } },
  { section: "Finance · L4" },
  { id: "claims", label: "Claims", icon: "🧾" },
  { id: "coverage", label: "Coverage", icon: "🛡" },
  { section: "System" },
  { id: "terminology", label: "Terminology", icon: "📖" },
  { id: "conformance", label: "Conformance", icon: "✅" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

// --- 2. Reusable "Coming Soon" Component ---
const PlaceholderPage = () => (
  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 gap-3 h-full">
    <div className="text-5xl opacity-20">🔧</div>
    <div className="text-[16px] font-medium text-slate-600">Module coming soon</div>
    <div className="text-[13px] text-slate-500 max-w-sm text-center">
      This section is under construction. It will integrate directly with your FHIR server endpoint when ready.
    </div>
  </div>
);

// --- 3. Sidebar Navigation Component ---
const Sidebar = ({ onDisconnect }) => {
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (item) => {
    const itemPath = item.path || `/${item.id}`;
    if (item.id === 'patients') return currentPath === '/' || currentPath.startsWith('/patient/');
    if (item.id === 'observations') return currentPath.startsWith('/observations');
    if (item.id === 'medications') return currentPath.startsWith('/medications');
    if (item.id === 'practitioners') return currentPath.startsWith('/practitioners');
    if (item.id === 'organizations') return currentPath.startsWith('/organizations');
    if (item.id === 'conditions') return currentPath.startsWith('/conditions');
    if (item.id === 'appointments') return currentPath.startsWith('/appointments');
    if (item.id === 'claims') return currentPath.startsWith('/claims');
    if (item.id === 'coverage') return currentPath.startsWith('/coverage');
    if (item.id === 'terminology') return currentPath.startsWith('/terminology'); // <-- Add this line
    return currentPath === itemPath;
  };

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 flex-shrink-0">
      <div className="h-16 px-5 border-b border-slate-100 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm">⚕</div>
        <div>
          <div className="text-[15px] font-bold text-slate-800">FHIR Studio</div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">v1.0.0</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        {nav.map((item, idx) => {
          if (item.section) {
            return (
              <div key={`sec-${idx}`} className="px-6 pt-5 pb-2 text-[10.5px] font-bold text-slate-400 tracking-wider uppercase">
                {item.section}
              </div>
            );
          }

          const targetPath = item.path || `/${item.id}`;
          const active = isActive(item);

          return (
            <Link
              key={item.id}
              to={targetPath}
              className={`flex items-center gap-3 px-5 py-2 mx-3 rounded-md text-[13.5px] transition-colors group ${active
                ? 'bg-blue-50 text-blue-700 font-semibold'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
            >
              <span className={`text-[15px] ${active ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`}>
                {item.icon}
              </span>
              {item.label}

              {item.badge && (
                <span className={`ml-auto px-1.5 py-0.5 rounded text-[10px] font-bold ${item.badge.type === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                  {item.badge.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 bg-slate-50/50 shrink-0">
        <button
          onClick={onDisconnect}
          className="w-full text-left px-4 py-2.5 text-[13px] font-medium text-red-600 hover:bg-red-50 hover:text-red-700 rounded-md transition-colors flex items-center gap-2"
        >
          <span className="opacity-70">⏻</span> Disconnect Server
        </button>
      </div>
    </aside>
  );
};

// --- 4. Dynamic Top Header Component ---
const Topbar = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  // Determine active page ID based on URL
  let activeId = 'dashboard';
  if (currentPath === '/' || currentPath.startsWith('/patient/')) activeId = 'patients';
  else {
    const matchedItem = nav.find(n => !n.section && `/${n.id}` === currentPath);
    if (matchedItem) activeId = matchedItem.id;
  }

  const meta = topbarMeta[activeId] || { crumb: "System", title: "Unknown Module" };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center px-6 shrink-0 justify-between">
      <div>
        <div className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold mb-0.5">{meta.crumb}</div>
        <div className="text-[18px] font-bold text-slate-800">{meta.title}</div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" className="h-8 text-[12.5px] bg-white">🔍 Search resources</Button>
        <Button variant="outline" className="h-8 text-[12.5px] bg-white">📦 Bundle builder</Button>
      </div>
    </header>
  );
};

// --- 5. Main Layout Wrapper ---
const Layout = ({ children, onDisconnect }) => (
  <div className="flex h-screen w-screen overflow-hidden bg-[#f5f6f8] text-slate-900 font-sans">
    <Sidebar onDisconnect={onDisconnect} />
    <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
      <Topbar />
      <div className="flex-1 overflow-y-auto relative flex flex-col">
        {children}
      </div>
    </main>
  </div>
);

// --- 6. Application Entry Point ---
export default function App() {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('fhirBaseUrl')) setIsConnected(true);
  }, []);

  const handleDisconnect = () => {
    sessionStorage.clear();
    setIsConnected(false);
  };

  if (!isConnected) return <Setup onConnect={() => setIsConnected(true)} />;

  return (
    <Router>
      <Layout onDisconnect={handleDisconnect}>
        <Routes>
          {/* Active Production Workspace Modules */}
          <Route path="/" element={<PatientView />} />
          <Route path="/patient/:id" element={<PatientView />} />
          <Route path="/observations" element={<ObservationsView />} />
          <Route path="/observations/:obsId" element={<ObservationsView />} />
          <Route path="/medications" element={<MedicationsView />} />
          <Route path="/medications/:medId" element={<MedicationsView />} />
          <Route path="/practitioners" element={<PractitionersView />} />
          <Route path="/practitioners/:pracId" element={<PractitionersView />} />
          <Route path="/organizations" element={<OrganizationsView />} />
          <Route path="/organizations/:orgId" element={<OrganizationsView />} />
          <Route path="/conditions" element={<ConditionsView />} />
          <Route path="/conditions/:condId" element={<ConditionsView />} />
          <Route path="/appointments" element={<AppointmentsView />} />
          <Route path="/appointments/:appId" element={<AppointmentsView />} />
          <Route path="/claims" element={<ClaimsView />} />
          <Route path="/claims/:claimId" element={<ClaimsView />} />
          <Route path="/coverage" element={<CoveragesView />} />
          <Route path="/coverage/:covId" element={<CoveragesView />} />

          {/* Add these routing configurations for Terminology */}
          <Route path="/terminology" element={<TerminologyView />} />
          <Route path="/terminology/:resourceType" element={<TerminologyView />} />
          <Route path="/terminology/:resourceType/:resourceId" element={<TerminologyView />} />

          {/* Dynamic Generation of Remaining Placeholder Routes */}
          {nav.filter(n => !n.section && !['patients', 'observations', 'medications', 'practitioners', 'organizations', 'conditions', 'appointments', 'claims', 'coverage', 'terminology'].includes(n.id)).map(item => (
            <Route
              key={item.id}
              path={`/${item.id}`}
              element={<PlaceholderPage />}
            />
          ))}

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}