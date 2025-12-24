import { useState, useEffect } from 'react';
import { 
  getAdminSessions, 
  getAdminStatistics, 
  AdminSessionView, 
  Statistics 
} from '../services/api';
import Disclaimer from '../components/Disclaimer';
import './AdminView.css';

export default function AdminView() {
  const [sessions, setSessions] = useState<AdminSessionView | null>(null);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [sessionsRes, statsRes] = await Promise.all([
          getAdminSessions(50, 0),
          getAdminStatistics(),
        ]);

        if (sessionsRes.success && sessionsRes.data) {
          setSessions(sessionsRes.data);
        }
        if (statsRes.success && statsRes.data) {
          setStatistics(statsRes.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  if (isLoading) {
    return (
      <div className="admin-page">
        <div className="container">
          <div className="page-loading">
            <div className="spinner"></div>
            <p>Loading admin data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="container">
        {/* Header */}
        <div className="admin-header animate-slide-up">
          <h1>Admin Dashboard</h1>
          <p>Anonymous session analysis for research evaluation</p>
        </div>

        <Disclaimer variant="inline" />

        {error && (
          <div className="admin-error">
            ⚠️ {error}
          </div>
        )}

        {/* Statistics Cards */}
        {statistics && (
          <div className="stats-grid animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="stat-card">
              <span className="stat-icon">📊</span>
              <div className="stat-content">
                <span className="stat-value">{statistics.totalSessions}</span>
                <span className="stat-label">Total Sessions</span>
              </div>
            </div>

            <div className="stat-card">
              <span className="stat-icon">⚡</span>
              <div className="stat-content">
                <span className="stat-value">{statistics.avgProcessingTimeMs}ms</span>
                <span className="stat-label">Avg. Processing Time</span>
              </div>
            </div>

            <div className="stat-card">
              <span className="stat-icon">🎯</span>
              <div className="stat-content">
                <span className="stat-value">{Object.keys(statistics.byRiskClass).length}</span>
                <span className="stat-label">Risk Classes Used</span>
              </div>
            </div>

            <div className="stat-card">
              <span className="stat-icon">🔧</span>
              <div className="stat-content">
                <span className="stat-value">{Object.keys(statistics.byDeviceType).length}</span>
                <span className="stat-label">Device Types</span>
              </div>
            </div>
          </div>
        )}

        {/* Distribution Charts */}
        {statistics && (
          <div className="distribution-section animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div className="distribution-card">
              <h3>Sessions by Risk Class</h3>
              <div className="distribution-bars">
                {Object.entries(statistics.byRiskClass).map(([riskClass, count]) => (
                  <div key={riskClass} className="distribution-item">
                    <div className="distribution-label">
                      <span className={`risk-indicator risk-${riskClass.toLowerCase()}`}>
                        Class {riskClass}
                      </span>
                      <span className="distribution-count">{count}</span>
                    </div>
                    <div className="distribution-bar-wrapper">
                      <div 
                        className={`distribution-bar bar-${riskClass.toLowerCase()}`}
                        style={{ 
                          width: `${(count / statistics.totalSessions) * 100}%` 
                        }}
                      />
                    </div>
                  </div>
                ))}
                {Object.keys(statistics.byRiskClass).length === 0 && (
                  <p className="no-data">No data available</p>
                )}
              </div>
            </div>

            <div className="distribution-card">
              <h3>Sessions by Device Type</h3>
              <div className="distribution-bars">
                {Object.entries(statistics.byDeviceType).map(([type, count]) => (
                  <div key={type} className="distribution-item">
                    <div className="distribution-label">
                      <span className="type-label">{formatDeviceType(type)}</span>
                      <span className="distribution-count">{count}</span>
                    </div>
                    <div className="distribution-bar-wrapper">
                      <div 
                        className="distribution-bar bar-type"
                        style={{ 
                          width: `${(count / statistics.totalSessions) * 100}%` 
                        }}
                      />
                    </div>
                  </div>
                ))}
                {Object.keys(statistics.byDeviceType).length === 0 && (
                  <p className="no-data">No data available</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sessions Table */}
        {sessions && (
          <div className="sessions-section animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <div className="sessions-header">
              <h2>Recent Sessions</h2>
              <span className="sessions-count">
                Showing {sessions.sessions.length} of {sessions.totalCount}
              </span>
            </div>

            {sessions.sessions.length > 0 ? (
              <div className="sessions-table-wrapper">
                <table className="sessions-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Device Type</th>
                      <th>Invasiveness</th>
                      <th>AI/ML</th>
                      <th>Risk Class</th>
                      <th>Processing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.sessions.map(session => (
                      <tr key={session.id}>
                        <td className="timestamp-cell">
                          {new Date(session.timestamp).toLocaleString()}
                        </td>
                        <td>{formatDeviceType(session.deviceType)}</td>
                        <td>{formatInvasiveness(session.invasiveness)}</td>
                        <td>
                          <span className={`ai-badge ${session.hasAiMl ? 'has-ai' : 'no-ai'}`}>
                            {session.hasAiMl ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td>
                          <span className={`risk-badge risk-${session.suggestedRiskClass.toLowerCase()}`}>
                            {session.suggestedRiskClass}
                          </span>
                        </td>
                        <td className="processing-cell">{session.processingTimeMs}ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="no-sessions">
                <span className="no-sessions-icon">📭</span>
                <p>No sessions recorded yet</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function formatDeviceType(type: string): string {
  const types: Record<string, string> = {
    hardware: 'Hardware',
    software: 'Software',
    samd: 'SaMD',
    combination: 'Combination',
  };
  return types[type] || type;
}

function formatInvasiveness(level: string): string {
  const levels: Record<string, string> = {
    'non-invasive': 'Non-Invasive',
    'invasive-body-orifice': 'Body Orifice',
    'surgically-invasive': 'Surgical',
    'implantable': 'Implantable',
  };
  return levels[level] || level;
}

