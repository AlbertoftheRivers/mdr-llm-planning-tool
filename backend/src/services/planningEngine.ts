/**
 * Planning Engine Service
 * 
 * This is the core service that generates regulatory planning recommendations.
 * Currently implements MOCK/DETERMINISTIC logic for development and testing.
 * 
 * ============================================================================
 * INTEGRATION POINT FOR REAL LLM/RAG SERVICE
 * ============================================================================
 * 
 * To integrate a real LLM/RAG service:
 * 1. Replace the deterministic logic in `generatePlan()` with LLM API calls
 * 2. Implement the `LLMServiceInterface` below
 * 3. The RAG component should retrieve relevant MDR/IVDR/AI Act passages
 * 4. The LLM should synthesize these into structured recommendations
 * 
 * Example integration pattern:
 * ```
 * import { OpenAI } from 'openai';
 * import { VectorStore } from './vectorStore';
 * 
 * class RealPlanningEngine implements PlanningEngineInterface {
 *   private llm: OpenAI;
 *   private vectorStore: VectorStore;
 *   
 *   async generatePlan(device: DeviceDescription): Promise<PlanningResult> {
 *     // 1. Retrieve relevant regulatory passages
 *     const context = await this.vectorStore.search(device.intendedPurpose);
 *     
 *     // 2. Construct prompt with device info and context
 *     const prompt = this.buildPrompt(device, context);
 *     
 *     // 3. Call LLM for structured output
 *     const response = await this.llm.chat.completions.create({...});
 *     
 *     // 4. Parse and validate response
 *     return this.parseResponse(response);
 *   }
 * }
 * ```
 * ============================================================================
 */

import { v4 as uuidv4 } from 'uuid';
import {
  DeviceDescription,
  PlanningResult,
  RiskClass,
  RegulatoryArea,
  DocumentationGroup,
  DocumentationItem,
  LifecycleStage,
} from '../models/types';

// Standard disclaimer prepended to all responses
const SAFETY_DISCLAIMER = `
IMPORTANT DISCLAIMER: This tool is a RESEARCH PROTOTYPE developed for academic purposes. 
It does NOT constitute legal, regulatory, or professional advice. The suggestions provided 
are generated algorithmically and may not reflect the complete or current state of 
EU MDR 2017/745, IVDR 2017/746, or AI Act requirements. 

Final regulatory decisions MUST be made by qualified regulatory affairs professionals 
with expertise in European medical device regulations. Always consult official regulatory 
texts, notified bodies, and competent authorities for definitive guidance.

This output is for informational and educational purposes only.
`.trim();

/**
 * Interface for the planning engine - implement this for real LLM integration
 */
export interface PlanningEngineInterface {
  generatePlan(device: DeviceDescription): Promise<PlanningResult>;
  getDisclaimer(): string;
}

/**
 * Mock Planning Engine with deterministic logic
 * Replace this class with a real LLM-based implementation
 */
export class MockPlanningEngine implements PlanningEngineInterface {
  
  getDisclaimer(): string {
    return SAFETY_DISCLAIMER;
  }

  async generatePlan(device: DeviceDescription): Promise<PlanningResult> {
    // Simulate processing time (remove in production)
    await this.simulateProcessingDelay();

    const sessionId = uuidv4();
    const timestamp = new Date().toISOString();

    // Determine risk class using deterministic rules
    const { riskClass, rationale } = this.determineRiskClass(device);

    // Identify relevant regulatory areas
    const regulatoryAreas = this.identifyRegulatoryAreas(device);

    // Generate documentation checklist grouped by lifecycle stage
    const documentationGroups = this.generateDocumentationGroups(device, riskClass);

    return {
      sessionId,
      timestamp,
      suggestedRiskClass: riskClass,
      riskClassRationale: rationale,
      regulatoryAreas,
      documentationGroups,
      disclaimer: SAFETY_DISCLAIMER,
    };
  }

  /**
   * Deterministic risk classification based on MDR Annex VIII rules
   * This is a SIMPLIFIED approximation for demonstration purposes
   */
  private determineRiskClass(device: DeviceDescription): { riskClass: RiskClass; rationale: string } {
    let riskClass: RiskClass = 'I';
    const factors: string[] = [];

    // Rule: Implantable devices are typically Class IIb or III
    if (device.invasiveness === 'implantable') {
      riskClass = 'III';
      factors.push('Implantable device (long-term tissue contact)');
    }
    // Rule: Surgically invasive for long-term use
    else if (device.invasiveness === 'surgically-invasive' && device.durationOfUse === 'long-term') {
      riskClass = 'IIb';
      factors.push('Surgically invasive with long-term use');
    }
    // Rule: Surgically invasive short-term/transient
    else if (device.invasiveness === 'surgically-invasive') {
      riskClass = 'IIa';
      factors.push('Surgically invasive device');
    }
    // Rule: Invasive via body orifice long-term
    else if (device.invasiveness === 'invasive-body-orifice' && device.durationOfUse === 'long-term') {
      riskClass = 'IIa';
      factors.push('Invasive (body orifice) with extended duration');
    }

    // SaMD-specific rules (MDR Rule 11)
    if (device.deviceType === 'samd' || device.deviceType === 'software') {
      if (device.riskFactors.some(r => r.toLowerCase().includes('diagnosis') || r.toLowerCase().includes('therapeutic'))) {
        if (riskClass === 'I') riskClass = 'IIa';
        if (device.riskFactors.some(r => r.toLowerCase().includes('life-threatening') || r.toLowerCase().includes('critical'))) {
          riskClass = 'III';
        }
        factors.push('Software providing diagnostic/therapeutic information');
      }
    }

    // AI/ML considerations (increased scrutiny)
    if (device.hasAiMl) {
      if (riskClass === 'I') riskClass = 'IIa';
      factors.push('Contains AI/ML components requiring additional oversight');
    }

    // Vulnerable population considerations
    if (device.targetPopulation === 'pediatric' || device.targetPopulation === 'vulnerable') {
      if (riskClass === 'I') riskClass = 'IIa';
      factors.push('Intended for vulnerable population');
    }

    // Check for high-risk factors in free text
    const highRiskKeywords = ['life-sustaining', 'life-supporting', 'cardiac', 'neural', 'blood', 'central nervous'];
    if (device.riskFactors.some(r => highRiskKeywords.some(k => r.toLowerCase().includes(k)))) {
      if (riskClass !== 'III') riskClass = 'IIb';
      factors.push('Involves critical body systems or life-sustaining functions');
    }

    const rationale = factors.length > 0 
      ? `Risk classification based on: ${factors.join('; ')}.`
      : 'Default Class I classification for non-invasive, non-measuring device with no elevated risk factors.';

    return { riskClass, rationale };
  }

  /**
   * Identify relevant regulatory areas based on device characteristics
   */
  private identifyRegulatoryAreas(device: DeviceDescription): RegulatoryArea[] {
    const areas: RegulatoryArea[] = [];

    // MDR is always relevant for medical devices
    areas.push({
      id: 'mdr-core',
      name: 'MDR Core Requirements',
      regulation: 'MDR',
      relevanceLevel: 'high',
      description: 'General Safety and Performance Requirements (Annex I)',
    });

    areas.push({
      id: 'mdr-tech-doc',
      name: 'Technical Documentation',
      regulation: 'MDR',
      relevanceLevel: 'high',
      description: 'Technical documentation requirements (Annexes II & III)',
    });

    areas.push({
      id: 'mdr-clinical',
      name: 'Clinical Evaluation',
      regulation: 'MDR',
      relevanceLevel: 'high',
      description: 'Clinical evaluation and investigation requirements (Articles 61-82)',
    });

    areas.push({
      id: 'mdr-pms',
      name: 'Post-Market Surveillance',
      regulation: 'MDR',
      relevanceLevel: 'high',
      description: 'PMS, vigilance, and PMCF requirements (Articles 83-92)',
    });

    // Software-specific
    if (device.deviceType === 'software' || device.deviceType === 'samd') {
      areas.push({
        id: 'mdr-software',
        name: 'Software Requirements',
        regulation: 'MDR',
        relevanceLevel: 'high',
        description: 'Software lifecycle and validation (Annex I, Section 17)',
      });
    }

    // AI Act relevance
    if (device.hasAiMl) {
      areas.push({
        id: 'ai-act-high-risk',
        name: 'AI Act High-Risk AI Systems',
        regulation: 'AI_ACT',
        relevanceLevel: 'high',
        description: 'Medical devices with AI are classified as high-risk AI systems',
      });

      areas.push({
        id: 'ai-act-transparency',
        name: 'AI Act Transparency Requirements',
        regulation: 'AI_ACT',
        relevanceLevel: 'medium',
        description: 'Transparency and explainability obligations for AI systems',
      });

      areas.push({
        id: 'ai-act-data',
        name: 'AI Act Data Governance',
        regulation: 'AI_ACT',
        relevanceLevel: 'medium',
        description: 'Training data quality and governance requirements',
      });
    }

    // UDI requirements
    areas.push({
      id: 'mdr-udi',
      name: 'UDI System',
      regulation: 'MDR',
      relevanceLevel: 'medium',
      description: 'Unique Device Identification requirements (Articles 27-28)',
    });

    return areas;
  }

  /**
   * Generate documentation checklist grouped by lifecycle stage
   */
  private generateDocumentationGroups(device: DeviceDescription, riskClass: RiskClass): DocumentationGroup[] {
    const groups: DocumentationGroup[] = [];

    // Design & Development Phase
    groups.push({
      stage: 'design-development',
      stageLabel: 'Design & Development',
      rationale: 'Foundation documentation establishing intended use, design requirements, and risk management framework.',
      items: this.getDesignDevelopmentItems(device, riskClass),
    });

    // Pre-Market Phase
    groups.push({
      stage: 'pre-market',
      stageLabel: 'Pre-Market Activities',
      rationale: 'Technical file compilation, conformity assessment preparation, and clinical evidence generation.',
      items: this.getPreMarketItems(device, riskClass),
    });

    // Market Access Phase
    groups.push({
      stage: 'market-access',
      stageLabel: 'Market Access',
      rationale: 'Regulatory submissions, notified body interactions, and CE marking procedures.',
      items: this.getMarketAccessItems(device, riskClass),
    });

    // Post-Market Phase
    groups.push({
      stage: 'post-market',
      stageLabel: 'Post-Market Activities',
      rationale: 'Ongoing surveillance, vigilance, and continuous improvement activities.',
      items: this.getPostMarketItems(device, riskClass),
    });

    // End-of-Life Phase
    groups.push({
      stage: 'end-of-life',
      stageLabel: 'End-of-Life Management',
      rationale: 'Lifecycle conclusion planning and regulatory notification requirements.',
      items: this.getEndOfLifeItems(device, riskClass),
    });

    return groups;
  }

  private getDesignDevelopmentItems(device: DeviceDescription, riskClass: RiskClass): DocumentationItem[] {
    const items: DocumentationItem[] = [
      {
        id: 'dd-001',
        title: 'Device Description & Intended Purpose',
        description: 'Comprehensive description of the device, its variants, and clearly defined intended purpose.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Technical Documentation',
        sourceReference: 'MDR Annex II, Section 1',
      },
      {
        id: 'dd-002',
        title: 'Risk Management Plan',
        description: 'Risk management process documentation per ISO 14971 including risk analysis, evaluation, and control measures.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Risk Management',
        sourceReference: 'MDR Annex I, Chapter I',
      },
      {
        id: 'dd-003',
        title: 'Design Requirements Specification',
        description: 'Documented design inputs derived from user needs and intended use.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Design Controls',
        sourceReference: 'ISO 13485:2016, Section 7.3',
      },
      {
        id: 'dd-004',
        title: 'Essential Requirements Checklist',
        description: 'Mapping of General Safety and Performance Requirements to design elements.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Technical Documentation',
        sourceReference: 'MDR Annex I',
      },
    ];

    // Add software-specific items
    if (device.deviceType === 'software' || device.deviceType === 'samd') {
      items.push({
        id: 'dd-005',
        title: 'Software Development Plan',
        description: 'Software lifecycle plan per IEC 62304 including architecture, risk classification, and development activities.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Software Documentation',
        sourceReference: 'IEC 62304',
      });
      items.push({
        id: 'dd-006',
        title: 'Software Requirements Specification',
        description: 'Detailed software requirements including functional, performance, and interface requirements.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'Software Documentation',
        sourceReference: 'IEC 62304, Section 5.2',
      });
    }

    // Add AI/ML-specific items
    if (device.hasAiMl) {
      items.push({
        id: 'dd-007',
        title: 'AI/ML Development Documentation',
        description: 'Algorithm design, training data documentation, and model development records.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'AI/ML Documentation',
        sourceReference: 'AI Act Article 11, IMDRF AI/ML guidance',
        notes: 'Include data governance, bias assessment, and explainability considerations',
      });
      items.push({
        id: 'dd-008',
        title: 'Algorithm Change Protocol',
        description: 'Pre-specified approach for managing AI/ML model updates and performance drift.',
        lifecycleStage: 'design-development',
        priority: 'required',
        category: 'AI/ML Documentation',
        sourceReference: 'FDA AI/ML GMLP, AI Act requirements',
      });
    }

    return items;
  }

  private getPreMarketItems(device: DeviceDescription, riskClass: RiskClass): DocumentationItem[] {
    const items: DocumentationItem[] = [
      {
        id: 'pm-001',
        title: 'Technical Documentation (Technical File)',
        description: 'Complete technical file per MDR Annex II & III requirements.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'Technical Documentation',
        sourceReference: 'MDR Annex II',
      },
      {
        id: 'pm-002',
        title: 'Clinical Evaluation Report',
        description: 'Systematic assessment of clinical data to confirm safety and performance.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'Clinical Evidence',
        sourceReference: 'MDR Article 61, Annex XIV',
      },
      {
        id: 'pm-003',
        title: 'Benefit-Risk Analysis',
        description: 'Documented demonstration that benefits outweigh residual risks.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'Risk Management',
        sourceReference: 'MDR Annex I, Section 1',
      },
      {
        id: 'pm-004',
        title: 'Labeling & Instructions for Use',
        description: 'Complete labeling package including IFU in required languages.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'Labeling',
        sourceReference: 'MDR Annex I, Chapter III',
      },
      {
        id: 'pm-005',
        title: 'Biocompatibility Assessment',
        description: 'Biological safety evaluation per ISO 10993 series.',
        lifecycleStage: 'pre-market',
        priority: device.invasiveness !== 'non-invasive' ? 'required' : 'optional',
        category: 'Testing & Validation',
        sourceReference: 'ISO 10993-1',
      },
    ];

    // Add items based on risk class
    if (riskClass === 'IIb' || riskClass === 'III') {
      items.push({
        id: 'pm-006',
        title: 'Clinical Investigation Plan',
        description: 'Protocol for clinical investigation if required for the device class.',
        lifecycleStage: 'pre-market',
        priority: riskClass === 'III' ? 'required' : 'recommended',
        category: 'Clinical Evidence',
        sourceReference: 'MDR Articles 62-81',
      });
    }

    // Usability
    items.push({
      id: 'pm-007',
      title: 'Usability Engineering File',
      description: 'Human factors engineering documentation per IEC 62366-1.',
      lifecycleStage: 'pre-market',
      priority: 'required',
      category: 'Design Controls',
      sourceReference: 'IEC 62366-1',
    });

    // Software verification/validation
    if (device.deviceType === 'software' || device.deviceType === 'samd') {
      items.push({
        id: 'pm-008',
        title: 'Software Verification & Validation Report',
        description: 'Comprehensive V&V documentation including test protocols and results.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'Software Documentation',
        sourceReference: 'IEC 62304, Section 5.7',
      });
    }

    // AI/ML validation
    if (device.hasAiMl) {
      items.push({
        id: 'pm-009',
        title: 'AI/ML Performance Validation',
        description: 'Validation of algorithm performance including sensitivity, specificity, and subgroup analyses.',
        lifecycleStage: 'pre-market',
        priority: 'required',
        category: 'AI/ML Documentation',
        sourceReference: 'AI Act Article 9',
      });
    }

    return items;
  }

  private getMarketAccessItems(device: DeviceDescription, riskClass: RiskClass): DocumentationItem[] {
    const items: DocumentationItem[] = [
      {
        id: 'ma-001',
        title: 'EU Declaration of Conformity',
        description: 'Declaration stating compliance with applicable requirements.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'Regulatory Submission',
        sourceReference: 'MDR Article 19, Annex IV',
      },
      {
        id: 'ma-002',
        title: 'EUDAMED Registration',
        description: 'Device and UDI registration in the European database.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'Regulatory Submission',
        sourceReference: 'MDR Articles 26-28',
      },
    ];

    // Notified Body involvement for Class IIa and above
    if (riskClass !== 'I') {
      items.push({
        id: 'ma-003',
        title: 'Notified Body Application',
        description: 'Submission to notified body for conformity assessment.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'Regulatory Submission',
        sourceReference: 'MDR Article 52',
      });
      items.push({
        id: 'ma-004',
        title: 'QMS Certification (ISO 13485)',
        description: 'Quality management system certification for regulatory compliance.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'QMS',
        sourceReference: 'MDR Annex IX',
      });
    }

    // Summary of Safety and Clinical Performance for Class III and implantables
    if (riskClass === 'III' || device.invasiveness === 'implantable') {
      items.push({
        id: 'ma-005',
        title: 'Summary of Safety and Clinical Performance (SSCP)',
        description: 'Publicly available summary document for EUDAMED.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'Clinical Evidence',
        sourceReference: 'MDR Article 32',
      });
    }

    // AI Act registration
    if (device.hasAiMl) {
      items.push({
        id: 'ma-006',
        title: 'AI System Registration',
        description: 'Registration in the EU AI database for high-risk AI systems.',
        lifecycleStage: 'market-access',
        priority: 'required',
        category: 'AI Regulatory',
        sourceReference: 'AI Act Article 60',
      });
    }

    return items;
  }

  private getPostMarketItems(device: DeviceDescription, riskClass: RiskClass): DocumentationItem[] {
    const items: DocumentationItem[] = [
      {
        id: 'pms-001',
        title: 'Post-Market Surveillance Plan',
        description: 'Proactive plan for collecting and analyzing post-market data.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'PMS',
        sourceReference: 'MDR Article 84',
      },
      {
        id: 'pms-002',
        title: 'Periodic Safety Update Report (PSUR)',
        description: 'Regular safety reporting for Class IIa, IIb, and III devices.',
        lifecycleStage: 'post-market',
        priority: riskClass === 'I' ? 'optional' : 'required',
        category: 'PMS',
        sourceReference: 'MDR Article 86',
      },
      {
        id: 'pms-003',
        title: 'Vigilance Procedures',
        description: 'Procedures for incident reporting and field safety corrective actions.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'Vigilance',
        sourceReference: 'MDR Articles 87-92',
      },
      {
        id: 'pms-004',
        title: 'Complaint Handling Procedure',
        description: 'System for receiving, investigating, and trending complaints.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'QMS',
        sourceReference: 'ISO 13485 Section 8.2.2',
      },
      {
        id: 'pms-005',
        title: 'Clinical Evaluation Update',
        description: 'Continuous update of clinical evaluation with post-market data.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'Clinical Evidence',
        sourceReference: 'MDR Article 61(11)',
      },
    ];

    // PMCF for higher risk classes
    if (riskClass === 'IIa' || riskClass === 'IIb' || riskClass === 'III') {
      items.push({
        id: 'pms-006',
        title: 'Post-Market Clinical Follow-up (PMCF) Plan',
        description: 'Active clinical follow-up plan to confirm long-term safety and performance.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'Clinical Evidence',
        sourceReference: 'MDR Annex XIV, Part B',
      });
    }

    // AI/ML monitoring
    if (device.hasAiMl) {
      items.push({
        id: 'pms-007',
        title: 'AI Performance Monitoring',
        description: 'Continuous monitoring of AI algorithm performance and drift detection.',
        lifecycleStage: 'post-market',
        priority: 'required',
        category: 'AI/ML Documentation',
        sourceReference: 'AI Act Article 61',
      });
    }

    return items;
  }

  private getEndOfLifeItems(device: DeviceDescription, riskClass: RiskClass): DocumentationItem[] {
    return [
      {
        id: 'eol-001',
        title: 'Device Discontinuation Plan',
        description: 'Plan for phasing out the device including notification timelines.',
        lifecycleStage: 'end-of-life',
        priority: 'recommended',
        category: 'Lifecycle Management',
        notes: 'Consider spare parts availability and service support duration.',
      },
      {
        id: 'eol-002',
        title: 'Regulatory Notification',
        description: 'Notification to competent authorities and notified body of discontinuation.',
        lifecycleStage: 'end-of-life',
        priority: 'required',
        category: 'Regulatory',
        sourceReference: 'MDR Article 10(14)',
      },
      {
        id: 'eol-003',
        title: 'Document Retention',
        description: 'Ensure documentation retention for required period post-discontinuation.',
        lifecycleStage: 'end-of-life',
        priority: 'required',
        category: 'QMS',
        sourceReference: 'MDR Article 10(8)',
        notes: 'Minimum 10-15 years depending on device type.',
      },
    ];
  }

  private async simulateProcessingDelay(): Promise<void> {
    // Simulate LLM processing time (200-500ms)
    const delay = 200 + Math.random() * 300;
    return new Promise(resolve => setTimeout(resolve, delay));
  }
}

// Export singleton instance
export const planningEngine = new MockPlanningEngine();

