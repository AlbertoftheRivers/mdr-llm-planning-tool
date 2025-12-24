/**
 * Core types for the MDR Regulatory Planning Assistant
 */

// ============================================================================
// Device Description Input Types
// ============================================================================

export type DeviceType = 'hardware' | 'software' | 'samd' | 'combination';
export type InvasivenessLevel = 'non-invasive' | 'invasive-body-orifice' | 'surgically-invasive' | 'implantable';
export type DurationOfUse = 'transient' | 'short-term' | 'long-term';
export type TargetPopulation = 'general' | 'pediatric' | 'geriatric' | 'vulnerable' | 'specific-condition';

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

// ============================================================================
// Planning Result Types
// ============================================================================

export type RiskClass = 'I' | 'IIa' | 'IIb' | 'III';

export interface RegulatoryArea {
  id: string;
  name: string;
  regulation: 'MDR' | 'IVDR' | 'AI_ACT';
  relevanceLevel: 'high' | 'medium' | 'low';
  description: string;
}

export type LifecycleStage = 
  | 'design-development'
  | 'pre-market'
  | 'market-access'
  | 'post-market'
  | 'end-of-life';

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

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  disclaimer: string;
}

export interface PlanningRequest {
  deviceDescription: DeviceDescription;
}

export interface ExportRequest {
  sessionId: string;
  format: 'json' | 'markdown';
}

// ============================================================================
// Session/Logging Types
// ============================================================================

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

