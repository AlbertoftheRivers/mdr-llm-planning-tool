import { Link } from 'react-router-dom';
import { PlanningResult } from '../services/api';
import Disclaimer from '../components/Disclaimer';
import Checklist from '../components/Checklist';
import './ExplainPlan.css';

interface ExplainPlanProps {
  result: PlanningResult | null;
}

export default function ExplainPlan({ result }: ExplainPlanProps) {
  if (!result) {
    return (
      <div className="explain-page">
        <div className="container">
          <div className="no-results">
            <span className="no-results-icon">📖</span>
            <h2>No Plan to Explain</h2>
            <p>Please complete the device description form first to generate a regulatory plan.</p>
            <Link to="/" className="btn-primary">
              Go to Device Form
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="explain-page">
      <div className="container">
        {/* Header */}
        <div className="explain-header animate-slide-up">
          <h1>Plan Explanation & Sources</h1>
          <p>Detailed breakdown of the regulatory planning recommendation with source references.</p>
        </div>

        {/* Important Disclaimer */}
        <div className="explain-disclaimer animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <Disclaimer />
        </div>

        {/* Classification Explanation */}
        <section className="explain-section animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <h2>🎯 Risk Classification Explanation</h2>
          
          <div className="explanation-card">
            <div className="explanation-header">
              <span className="explanation-label">Suggested Classification</span>
              <span className={`risk-badge risk-${result.suggestedRiskClass.toLowerCase()}`}>
                Class {result.suggestedRiskClass}
              </span>
            </div>
            
            <div className="explanation-content">
              <h3>How This Classification Was Determined</h3>
              <p>{result.riskClassRationale}</p>
              
              <div className="source-reference">
                <h4>📚 Relevant Sources</h4>
                <ul>
                  <li>
                    <strong>MDR Annex VIII</strong> - Classification Rules
                    <span className="source-note">Primary source for medical device classification criteria</span>
                  </li>
                  <li>
                    <strong>MDCG 2021-24</strong> - Classification Guidance
                    <span className="source-note">Guidance on classification of medical devices</span>
                  </li>
                  {result.suggestedRiskClass !== 'I' && (
                    <li>
                      <strong>MDR Article 52</strong> - Conformity Assessment Procedures
                      <span className="source-note">Requirements for notified body involvement</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Regulatory Areas Explanation */}
        <section className="explain-section animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <h2>📋 Regulatory Areas Breakdown</h2>
          
          {result.regulatoryAreas.map(area => (
            <div key={area.id} className="explanation-card">
              <div className="explanation-header">
                <div>
                  <span className="regulation-tag">{area.regulation.replace('_', ' ')}</span>
                  <h3>{area.name}</h3>
                </div>
                <span className={`relevance-indicator relevance-${area.relevanceLevel}`}>
                  {area.relevanceLevel} relevance
                </span>
              </div>
              
              <div className="explanation-content">
                <p>{area.description}</p>
                
                <div className="source-reference">
                  <h4>📚 Key References</h4>
                  <ul>
                    {area.regulation === 'MDR' && (
                      <>
                        <li>
                          <strong>EU MDR 2017/745</strong>
                          <span className="source-note">
                            <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32017R0745" 
                               target="_blank" 
                               rel="noopener noreferrer">
                              Official EUR-Lex Link ↗
                            </a>
                          </span>
                        </li>
                        <li>
                          <strong>MDCG Guidance Documents</strong>
                          <span className="source-note">
                            <a href="https://health.ec.europa.eu/medical-devices-sector/new-regulations/guidance-mdcg-endorsed-documents-and-other-guidance_en"
                               target="_blank"
                               rel="noopener noreferrer">
                              EC MDCG Documents ↗
                            </a>
                          </span>
                        </li>
                      </>
                    )}
                    {area.regulation === 'AI_ACT' && (
                      <>
                        <li>
                          <strong>EU AI Act 2024/1689</strong>
                          <span className="source-note">
                            <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689"
                               target="_blank"
                               rel="noopener noreferrer">
                              Official EUR-Lex Link ↗
                            </a>
                          </span>
                        </li>
                        <li>
                          <strong>High-Risk AI Systems</strong>
                          <span className="source-note">
                            Medical devices with AI are classified as high-risk under Annex III
                          </span>
                        </li>
                      </>
                    )}
                    {area.regulation === 'IVDR' && (
                      <li>
                        <strong>EU IVDR 2017/746</strong>
                        <span className="source-note">
                          <a href="https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32017R0746"
                             target="_blank"
                             rel="noopener noreferrer">
                            Official EUR-Lex Link ↗
                          </a>
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Documentation Checklist with Sources */}
        <section className="explain-section animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <h2>📑 Documentation Checklist with Sources</h2>
          <p className="section-intro">
            Each item includes source references and additional notes for guidance.
            Click the checkboxes to track your progress.
          </p>
          
          <Checklist groups={result.documentationGroups} showSources={true} />
        </section>

        {/* Additional Resources */}
        <section className="explain-section resources-section animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <h2>🔗 Additional Resources</h2>
          
          <div className="resources-grid">
            <a href="https://health.ec.europa.eu/medical-devices-sector_en" 
               target="_blank" 
               rel="noopener noreferrer"
               className="resource-card">
              <span className="resource-icon">🏛️</span>
              <h3>European Commission</h3>
              <p>Official EC medical devices sector page</p>
            </a>
            
            <a href="https://www.team-nb.org/" 
               target="_blank" 
               rel="noopener noreferrer"
               className="resource-card">
              <span className="resource-icon">🔍</span>
              <h3>Team-NB</h3>
              <p>Notified bodies coordination</p>
            </a>
            
            <a href="https://www.imdrf.org/" 
               target="_blank" 
               rel="noopener noreferrer"
               className="resource-card">
              <span className="resource-icon">🌍</span>
              <h3>IMDRF</h3>
              <p>International medical device regulators forum</p>
            </a>
            
            <a href="https://www.iso.org/standard/59752.html" 
               target="_blank" 
               rel="noopener noreferrer"
               className="resource-card">
              <span className="resource-icon">📘</span>
              <h3>ISO 13485</h3>
              <p>Quality management systems for medical devices</p>
            </a>
          </div>
        </section>

        {/* Footer Disclaimer */}
        <div className="explain-footer animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <Disclaimer variant="inline" />
          
          <div className="footer-actions">
            <Link to="/results" className="btn-secondary">
              ← Back to Results
            </Link>
            <Link to="/" className="btn-primary">
              Start New Assessment
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

