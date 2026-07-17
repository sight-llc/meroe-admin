import { Refine, Authenticated } from "@refinedev/core";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ConfigProvider, theme, App as AntApp } from "antd";

import { authProvider } from "./api/authProvider";

import AppLayout from "./components/layout/AppLayout";
import LoginPage from "./pages/auth/Login";
import Dashboard from "./pages/dashboard";
import DevelopersPage from "./pages/developers";
import CustomersPage from "./pages/customers";
import ReconciliationPage from "./pages/reconciliation";
import LedgerHealthPage from "./pages/ledger-health";
import SystemConfigPage from "./pages/system-config";
import AuditLogPage from "./pages/audit-log";

/** Redirects to /login and remembers the current path so login can bounce back */
function RedirectToLogin() {
  const location = useLocation();
  return <Navigate to="/login" state={{ from: location }} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ConfigProvider
        theme={{
          algorithm: theme.darkAlgorithm,
          token: {
            colorPrimary: "#00d4ff",
            colorBgBase: "#0a0f1e",
            colorBgContainer: "rgba(255,255,255,0.03)",
            colorBgElevated: "#0d1a3a",
            colorBorder: "rgba(255,255,255,0.1)",
            colorText: "rgba(255,255,255,0.85)",
            colorTextSecondary: "rgba(255,255,255,0.45)",
            borderRadius: 8,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          },
          components: {
            Menu: {
              itemBg: "transparent",
              itemColor: "rgba(255,255,255,0.45)",
              itemSelectedBg: "rgba(0,212,255,0.1)",
              itemSelectedColor: "#00d4ff",
              itemHoverColor: "rgba(255,255,255,0.8)",
              itemHoverBg: "rgba(255,255,255,0.04)",
            },
            Table: {
              headerBg: "rgba(255,255,255,0.04)",
              headerColor: "rgba(255,255,255,0.45)",
              rowHoverBg: "rgba(255,255,255,0.03)",
              borderColor: "rgba(255,255,255,0.06)",
              colorBgContainer: "rgba(255,255,255,0.02)",
            },
            Card: {
              headerBg: "transparent",
              colorBorderSecondary: "rgba(255,255,255,0.08)",
            },
            Tabs: {
              itemColor: "rgba(255,255,255,0.45)",
              itemSelectedColor: "#00d4ff",
              inkBarColor: "#00d4ff",
              itemHoverColor: "rgba(255,255,255,0.8)",
            },
            Input: {
              colorBgContainer: "rgba(255,255,255,0.06)",
              colorBorder: "rgba(255,255,255,0.1)",
              colorText: "#fff",
              colorTextPlaceholder: "rgba(255,255,255,0.25)",
              activeBorderColor: "#00d4ff",
              hoverBorderColor: "rgba(0,212,255,0.5)",
            },
            Select: {
              colorBgContainer: "rgba(255,255,255,0.06)",
              colorBorder: "rgba(255,255,255,0.1)",
              colorText: "#fff",
            },
            Button: {
              defaultBg: "rgba(255,255,255,0.06)",
              defaultBorderColor: "rgba(255,255,255,0.12)",
              defaultColor: "rgba(255,255,255,0.65)",
            },
            Tag: {
              defaultBg: "rgba(255,255,255,0.08)",
              defaultColor: "rgba(255,255,255,0.65)",
            },
            Alert: {
              colorSuccessBg: "rgba(82,196,26,0.08)",
              colorSuccessBorder: "rgba(82,196,26,0.2)",
              colorErrorBg: "rgba(255,77,79,0.08)",
              colorErrorBorder: "rgba(255,77,79,0.2)",
            },
          },
        }}
      >
        <AntApp>
          <Refine
            authProvider={authProvider}
            resources={[
              { name: "dashboard", list: "/" },
              { name: "developers", list: "/developers" },
              { name: "customers", list: "/customers" },
              { name: "reconciliation", list: "/reconciliation" },
              { name: "ledger-health", list: "/ledger-health" },
              { name: "system-config", list: "/system-config" },
              { name: "audit-log", list: "/audit-log" },
            ]}
            options={{ disableTelemetry: true }}
          >
            <Routes>
              {/* /login — already authenticated users skip straight to dashboard */}
              <Route
                path="/login"
                element={
                  localStorage.getItem("nv_admin_access_token")
                    ? <Navigate to="/" replace />
                    : <LoginPage />
                }
              />

              {/* Protected routes — unauthenticated users go to /login with return path in state */}
              <Route
                element={
                  <Authenticated key="protected" fallback={<RedirectToLogin />}>
                    <AppLayout />
                  </Authenticated>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="/developers" element={<DevelopersPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/reconciliation" element={<ReconciliationPage />} />
                <Route path="/ledger-health" element={<LedgerHealthPage />} />
                <Route path="/system-config" element={<SystemConfigPage />} />
                <Route path="/audit-log" element={<AuditLogPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Refine>
        </AntApp>
      </ConfigProvider>
    </BrowserRouter>
  );
}
