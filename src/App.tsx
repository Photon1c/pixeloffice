import { useState } from "react";
import PixelOffice from "./components/PixelOffice";
import BudgetingDashboard from "./components/BudgetingDashboard";
import CriminologyLab from "./components/CriminologyLab";
import AdminAssistant from "./components/AdminAssistant";
import StockForecasts from "./components/StockForecasts";
import { PhalansterePanel } from "./components/PhalansterePanel";
import { PhalanstereOffice } from "./components/PhalanstereOffice";

type ViewType = "main" | "criminology" | "admin" | "stocks" | "budgeting" | "phalanstere";

function App() {
  const [currentView, setCurrentView] = useState<ViewType>("main");

  if (currentView === "criminology") {
    return <CriminologyLab onNavigate={(view) => setCurrentView(view as ViewType)} />;
  }

  if (currentView === "admin") {
    return <AdminAssistant onNavigate={(view) => setCurrentView(view as ViewType)} />;
  }

  if (currentView === "stocks") {
    return <StockForecasts />;
  }

   if (currentView === "budgeting") {
     return <BudgetingDashboard />;
   }

   if (currentView === "phalanstere") {
     return (
       <div style={{ padding: 20 }}>
         <button onClick={() => setCurrentView("main")}>← Back to Office</button>
         <PhalansterePanel />
       </div>
     );
   }

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 1000, display: 'flex', gap: 8 }}>
        <button onClick={() => setCurrentView("phalanstere")} style={{ padding: '6px 12px', background: '#d93a1c', color: 'white', border: 0, borderRadius: 6 }}>🏠 Phalanstère Mode</button>
      </div>
      <PixelOffice
        config={{
          mockMode: true,
          mockToggleSpeed: 5000,
          showStatusBar: true,
          showNames: true,
          animationSpeed: 4,
          canvasScale: 1,
        }}
      />
    </div>
  );
}

export default App;
