import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import DeviceForm from './pages/DeviceForm';
import PlanningResults from './pages/PlanningResults';
import ExplainPlan from './pages/ExplainPlan';
import AdminView from './pages/AdminView';
import { PlanningResult } from './services/api';
import './App.css';

function App() {
  // Store the current planning result in app state
  const [planningResult, setPlanningResult] = useState<PlanningResult | null>(null);

  const handlePlanGenerated = (result: PlanningResult) => {
    setPlanningResult(result);
  };

  return (
    <Router>
      <div className="app">
        <Header />
        <main className="main-content">
          <Routes>
            <Route 
              path="/" 
              element={<DeviceForm onPlanGenerated={handlePlanGenerated} />} 
            />
            <Route 
              path="/results" 
              element={<PlanningResults result={planningResult} />} 
            />
            <Route 
              path="/explain" 
              element={<ExplainPlan result={planningResult} />} 
            />
            <Route 
              path="/admin" 
              element={<AdminView />} 
            />
          </Routes>
        </main>
        <footer className="footer">
          <div className="container footer-content">
            <p className="footer-text">
              MDR Regulatory Planning Assistant — Research Prototype
            </p>
            <p className="footer-disclaimer">
              ⚠️ Not legal or regulatory advice. For research and educational purposes only.
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
}

export default App;

