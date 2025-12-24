import { Link } from 'react-router-dom';
import { PlanningResult, exportAsMarkdown, exportAsJson, downloadFile } from '../services/api';
import Checklist from '../components/Checklist';
import './PlanningResults.css';

interface PlanningResultsProps {
  result: PlanningResult | null;
}

const riskClassInfo: Record<string, { color: string; description: string }> = {
  'I': { 
    color: 'class-i', 
    description: 'Low risk devices with minimal regulatory burden' 
  },
  'IIa': { 
    color: 'class-iia', 
    description: 'Medium-low risk devices requiring notified body involvement' 
  },
  'IIb': { 
    color: 'class-iib', 
    description: 'Medium-high risk devices with increased scrutiny' 
  },
  'III': { 
    color: 'class-iii', 
    description: 'High risk devices requiring full conformity assessment' 
  },
};

export default function PlanningResults({ result }: PlanningResultsProps) {
  if (!result) {
    return (
      <div className="results-page">
        <div className="container">
          <div className="no-results">
            <span className="no-results-icon">📋</span>
            <h2>No Planning Results</h2>
            <p>Please complete the device description form to generate a regulatory plan.</p>
            <Link to="/" className="btn-primary">
              Go to Device Form
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleExportMarkdown = async () => {
    try {
      const markdown = await exportAsMarkdown(result);
      downloadFile(markdown, `mdr-plan-${result.sessionId}.md`, 'text/markdown');
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const handleExportJson = async () => {
    try {
      const blob = await exportAsJson(result);
      downloadFile(blob, `mdr-plan-${result.sessionId}.json`, 'application/json');
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const riskInfo = riskClassInfo[result.suggestedRiskClass];

  return (
    <div className="results-page">
      <div className="container">
        {/* Header */}
        <div className="results-header animate-slide-up">
          <div className="results-header-content">
            <h1>Regulatory Planning Results</h1>
            <p className="session-info">
              Session ID: <code>{result.sessionId}</code>
            </p>
          </div>
          
          <div className="results-actions">
            <button onClick={handleExportMarkdown} className="btn-secondary">
              📄 Export Markdown
            </button>
            <button onClick={handleExportJson} className="btn-secondary">
              📦 Export JSON
            </button>
            <Link to="/explain" className="btn-outline">
              📖 View Explanations
            </Link>
          </div>
        </div>

        {/* Risk Classification Card */}
        <div className="risk-class-card animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="risk-class-badge-wrapper">
            <div className={`risk-class-badge ${riskInfo.color}`}>
              Class {result.suggestedRiskClass}
            </div>
          </div>
          <div className="risk-class-content">
            <h2>Suggested Risk Classification</h2>
            <p className="risk-class-description">{riskInfo.description}</p>
            <div className="risk-class-rationale">
              <strong>Rationale:</strong> {result.riskClassRationale}
            </div>
          </div>
        </div>

        {/* Regulatory Areas */}
        <div className="regulatory-areas animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <h2>Relevant Regulatory Areas</h2>
          <div className="areas-grid">
            {result.regulatoryAreas.map(area => (
              <div key={area.id} className={`area-card relevance-${area.relevanceLevel}`}>
                <div className="area-header">
                  <span className="area-regulation">{area.regulation.replace('_', ' ')}</span>
                  <span className={`area-relevance badge-${area.relevanceLevel}`}>
                    {area.relevanceLevel}
                  </span>
                </div>
                <h3 className="area-name">{area.name}</h3>
                <p className="area-description">{area.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Documentation Checklist */}
        <div className="documentation-section animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <h2>Documentation & Lifecycle Activities</h2>
          <p className="section-description">
            Structured checklist of required documentation and activities organized by lifecycle stage.
          </p>
          <Checklist groups={result.documentationGroups} showSources={false} />
        </div>

        {/* CTA */}
        <div className="results-cta animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <Link to="/explain" className="btn-primary btn-large">
            View Detailed Explanations & Sources
            <span className="btn-arrow">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

