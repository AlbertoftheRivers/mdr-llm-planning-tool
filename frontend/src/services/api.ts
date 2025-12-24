/**
 * API Service
 * 
 * Handles all communication with the backend API.
 */

const API_BASE = '/api';

// ============================================================================
// Types
// ============================================================================

export type DeviceType = 'hardware' | 'software' | 'samd' | 'combination';
export type InvasivenessLevel = 'non-invasive' | 'invasive-body-orifice' | 'surgically-invasive' | 'implantable';
export type DurationOfUse = 'transient' | 'short-term' | 'long-term';
export type TargetPopulation = 'general' | 'pediatric' | 'geriatric' | 'vulnerable' | 'specific-condition';
export type RiskClass = 'I' | 'IIa' | 'IIb' | 'III';
export type LifecycleStage = 'design-development' | 'pre-market' | 'market-access' | 'post-market' | 'end-of-life';

export interface DeviceDescription {
  intendedPurpose: string;
  deviceType: DeviceType;
  invasiveness: InvasivenessLevel;
  durationOfUse: DurationOfUse;
  hasAiMl: boolean;
  targetPopulation: TargetPopulation;
  riskFactors: string[];
  additionalNotes?: string;
}

export interface RegulatoryArea {
  id: string;
  name: string;
  regulation: 'MDR' | 'IVDR' | 'AI_ACT';
  relevanceLevel: 'high' | 'medium' | 'low';
  description: string;
}

export interface DocumentationItem {
  id: string;
  title: string;
  description: string;
  lifecycleStage: LifecycleStage;
  priority: 'required' | 'recommended' | 'optional';
  category: string;
  sourceReference?: string;
  notes?: string;
}

export interface DocumentationGroup {
  stage: LifecycleStage;
  stageLabel: string;
  items: DocumentationItem[];
  rationale: string;
}

export interface PlanningResult {
  sessionId: string;
  timestamp: string;
  suggestedRiskClass: RiskClass;
  riskClassRationale: string;
  regulatoryAreas: RegulatoryArea[];
  documentationGroups: DocumentationGroup[];
  disclaimer: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  disclaimer: string;
  meta?: {
    isResearchPrototype: boolean;
    notLegalAdvice: boolean;
    generatedAt: string;
  };
}

export interface FormOptions {
  deviceTypes: { value: string; label: string }[];
  invasivenessLevels: { value: string; label: string }[];
  durationsOfUse: { value: string; label: string }[];
  targetPopulations: { value: string; label: string }[];
  commonRiskFactors: string[];
}

export interface SessionLog {
  id: string;
  timestamp: string;
  deviceType: DeviceType;
  invasiveness: InvasivenessLevel;
  hasAiMl: boolean;
  suggestedRiskClass: RiskClass;
  processingTimeMs: number;
}

export interface AdminSessionView {
  sessions: SessionLog[];
  totalCount: number;
  dateRange: {
    from: string;
    to: string;
  };
}

export interface Statistics {
  totalSessions: number;
  byDeviceType: Record<string, number>;
  byRiskClass: Record<string, number>;
  avgProcessingTimeMs: number;
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Generate regulatory planning recommendation
 */
export async function generatePlan(device: DeviceDescription): Promise<ApiResponse<PlanningResult>> {
  const response = await fetch(`${API_BASE}/planning/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(device),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to generate plan');
  }
  
  return response.json();
}

/**
 * Get form options for device description
 */
export async function getFormOptions(): Promise<ApiResponse<FormOptions>> {
  const response = await fetch(`${API_BASE}/planning/options`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch form options');
  }
  
  return response.json();
}

/**
 * Export plan as Markdown
 */
export async function exportAsMarkdown(planningResult: PlanningResult): Promise<string> {
  const response = await fetch(`${API_BASE}/export/markdown`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(planningResult),
  });
  
  if (!response.ok) {
    throw new Error('Failed to export as Markdown');
  }
  
  return response.text();
}

/**
 * Export plan as JSON
 */
export async function exportAsJson(planningResult: PlanningResult): Promise<Blob> {
  const response = await fetch(`${API_BASE}/export/json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(planningResult),
  });
  
  if (!response.ok) {
    throw new Error('Failed to export as JSON');
  }
  
  return response.blob();
}

/**
 * Get admin sessions view
 */
export async function getAdminSessions(limit = 100, offset = 0): Promise<ApiResponse<AdminSessionView>> {
  const response = await fetch(`${API_BASE}/admin/sessions?limit=${limit}&offset=${offset}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch sessions');
  }
  
  return response.json();
}

/**
 * Get admin statistics
 */
export async function getAdminStatistics(): Promise<ApiResponse<Statistics>> {
  const response = await fetch(`${API_BASE}/admin/statistics`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch statistics');
  }
  
  return response.json();
}

/**
 * Download file helper
 */
export function downloadFile(content: string | Blob, filename: string, type: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

