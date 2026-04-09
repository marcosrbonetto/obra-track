import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProvider, useApp } from "./context/AppContext";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import NuevoGastoPage from "./pages/NuevoGastoPage";
import GastoDetailPage from "./pages/GastoDetailPage";
import ConfigPage from "./pages/ConfigPage";
import PozoPage from "./pages/PozoPage";
import PersonasPage from "./pages/PersonasPage";
import TagsPage from "./pages/TagsPage";
import StatsPage from "./pages/StatsPage";
import { ComprasPage, PagosMOPage } from "./pages/OtherPages";

function AppRoutes() {
  const { session, loading } = useApp();

  if (loading) {
    return (
      <div className="loading-screen">
        <div
          style={{
            width: 56,
            height: 56,
            background: "#E86A2B",
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <rect x="3" y="3" width="9" height="9" rx="2" fill="white" />
            <rect
              x="16"
              y="3"
              width="9"
              height="9"
              rx="2"
              fill="white"
              opacity=".65"
            />
            <rect
              x="3"
              y="16"
              width="9"
              height="9"
              rx="2"
              fill="white"
              opacity=".65"
            />
            <rect
              x="16"
              y="16"
              width="9"
              height="9"
              rx="2"
              fill="white"
              opacity=".3"
            />
          </svg>
        </div>
        <div className="spinner" />
      </div>
    );
  }

  if (!session) return <AuthPage />;

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/compras" element={<ComprasPage />} />
      <Route path="/pagos" element={<PagosMOPage />} />
      <Route path="/pozo" element={<PozoPage />} />
      <Route path="/stats" element={<StatsPage />} />
      <Route path="/nuevo" element={<NuevoGastoPage />} />
      <Route path="/gasto/:id" element={<GastoDetailPage />} />
      <Route path="/config" element={<ConfigPage />} />
      <Route path="/config/personas" element={<PersonasPage />} />
      <Route path="/config/tags" element={<TagsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
