import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErpDataProvider } from './context/ErpDataContext';
import { ToastProvider } from './components/ui/Toast';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import InventoryPage from './pages/InventoryPage';
import ProcurementPage from './pages/ProcurementPage';
import ProductionPage from './pages/ProductionPage';
import BomPage from './pages/BomPage';
import QualityPage from './pages/QualityPage';
import SalesCrmPage from './pages/SalesCrmPage';
import DispatchPage from './pages/DispatchPage';
import FinancePage from './pages/FinancePage';
import HrPage from './pages/HrPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoutes() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoutes />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/procurement" element={<ProcurementPage />} />
        <Route path="/production" element={<ProductionPage />} />
        <Route path="/bom" element={<BomPage />} />
        <Route path="/quality" element={<QualityPage />} />
        <Route path="/sales" element={<SalesCrmPage />} />
        <Route path="/dispatch" element={<DispatchPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/hr" element={<HrPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AuthProvider>
          <ErpDataProvider>
            <AppRoutes />
          </ErpDataProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
