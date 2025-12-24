/**
 * Planning API Routes
 * 
 * Handles device description submission and regulatory planning generation.
 */

import { Router, Request, Response } from 'express';
import { planningEngine, PlanningEngineInterface } from '../services/planningEngine';
import { ragPlanningEngine } from '../services/ragPlanningEngine';
import { isVectorStoreReady } from '../services/vectorStore';
import { databaseService } from '../services/database';
import { wrapResponseWithDisclaimer, wrapErrorResponse } from '../middleware/safetyLayer';
import { DeviceDescription, PlanningRequest, SessionLog } from '../models/types';
import { config } from '../config/env';
import { logger } from '../utils/logger';

const router = Router();

/**
 * Get the appropriate planning engine based on configuration
 */
function getActivePlanningEngine(): PlanningEngineInterface {
  // Use RAG engine if:
  // 1. USE_REAL_LLM is enabled OR OpenAI key is set
  // 2. Vector store is ready (has been initialized with documents)
  const useRealLLM = config.useRealLLM || (config.openaiApiKey && isVectorStoreReady());
  
  if (useRealLLM && config.openaiApiKey) {
    logger.debug('Using RAG Planning Engine');
    return ragPlanningEngine;
  }
  
  logger.debug('Using Mock Planning Engine');
  return planningEngine;
}

/**
 * POST /api/planning/generate
 * 
 * Generate a regulatory planning recommendation based on device description.
 * 
 * Request body: DeviceDescription
 * Response: PlanningResult wrapped with disclaimer
 */
router.post('/generate', async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    const deviceDescription: DeviceDescription = req.body;

    // Validate required fields
    const validationErrors = validateDeviceDescription(deviceDescription);
    if (validationErrors.length > 0) {
      logger.warn('Invalid device description', { errors: validationErrors });
      return res.status(400).json(wrapErrorResponse(
        `Invalid device description: ${validationErrors.join(', ')}`,
        400
      ));
    }

    logger.info('Generating planning recommendation', {
      deviceType: deviceDescription.deviceType,
      hasAiMl: deviceDescription.hasAiMl,
    });

    // Get the active planning engine (RAG or Mock)
    const activeEngine = getActivePlanningEngine();
    
    // Generate planning result
    const planningResult = await activeEngine.generatePlan(deviceDescription);

    const processingTimeMs = Date.now() - startTime;

    // Log session for evaluation (anonymized - no intended purpose or detailed info)
    const sessionLog: SessionLog = {
      id: planningResult.sessionId,
      timestamp: planningResult.timestamp,
      deviceType: deviceDescription.deviceType,
      invasiveness: deviceDescription.invasiveness,
      hasAiMl: deviceDescription.hasAiMl,
      suggestedRiskClass: planningResult.suggestedRiskClass,
      processingTimeMs,
    };
    databaseService.logSession(sessionLog);

    logger.info('Planning recommendation generated', {
      sessionId: planningResult.sessionId,
      riskClass: planningResult.suggestedRiskClass,
      processingTimeMs,
    });

    // Return result with safety disclaimer
    res.json(wrapResponseWithDisclaimer(planningResult));

  } catch (error) {
    logger.error('Error generating planning recommendation', { error });
    res.status(500).json(wrapErrorResponse(
      'Failed to generate planning recommendation. Please try again.',
      500
    ));
  }
});

/**
 * GET /api/planning/options
 * 
 * Get available options for form fields (device types, invasiveness levels, etc.)
 */
router.get('/options', (req: Request, res: Response) => {
  const options = {
    deviceTypes: [
      { value: 'hardware', label: 'Hardware Device' },
      { value: 'software', label: 'Standalone Software' },
      { value: 'samd', label: 'Software as Medical Device (SaMD)' },
      { value: 'combination', label: 'Combination Product' },
    ],
    invasivenessLevels: [
      { value: 'non-invasive', label: 'Non-Invasive' },
      { value: 'invasive-body-orifice', label: 'Invasive (Body Orifice)' },
      { value: 'surgically-invasive', label: 'Surgically Invasive' },
      { value: 'implantable', label: 'Implantable' },
    ],
    durationsOfUse: [
      { value: 'transient', label: 'Transient (<60 minutes)' },
      { value: 'short-term', label: 'Short-Term (<30 days)' },
      { value: 'long-term', label: 'Long-Term (>30 days)' },
    ],
    targetPopulations: [
      { value: 'general', label: 'General Population' },
      { value: 'pediatric', label: 'Pediatric' },
      { value: 'geriatric', label: 'Geriatric' },
      { value: 'vulnerable', label: 'Vulnerable Populations' },
      { value: 'specific-condition', label: 'Specific Medical Condition' },
    ],
    commonRiskFactors: [
      'Diagnosis support',
      'Therapeutic decision support',
      'Life-sustaining function',
      'Life-supporting function',
      'Cardiac applications',
      'Neural/CNS applications',
      'Blood contact',
      'Drug delivery',
      'Radiation emission',
      'Energy delivery to patient',
      'Imaging/visualization',
      'Patient monitoring',
      'Data transmission/connectivity',
    ],
  };

  res.json(wrapResponseWithDisclaimer(options));
});

/**
 * Validate device description input
 */
function validateDeviceDescription(device: DeviceDescription): string[] {
  const errors: string[] = [];

  if (!device.intendedPurpose || device.intendedPurpose.trim().length < 10) {
    errors.push('Intended purpose must be at least 10 characters');
  }

  const validDeviceTypes = ['hardware', 'software', 'samd', 'combination'];
  if (!validDeviceTypes.includes(device.deviceType)) {
    errors.push('Invalid device type');
  }

  const validInvasiveness = ['non-invasive', 'invasive-body-orifice', 'surgically-invasive', 'implantable'];
  if (!validInvasiveness.includes(device.invasiveness)) {
    errors.push('Invalid invasiveness level');
  }

  const validDurations = ['transient', 'short-term', 'long-term'];
  if (!validDurations.includes(device.durationOfUse)) {
    errors.push('Invalid duration of use');
  }

  if (typeof device.hasAiMl !== 'boolean') {
    errors.push('AI/ML flag must be a boolean');
  }

  const validPopulations = ['general', 'pediatric', 'geriatric', 'vulnerable', 'specific-condition'];
  if (!validPopulations.includes(device.targetPopulation)) {
    errors.push('Invalid target population');
  }

  if (!Array.isArray(device.riskFactors)) {
    errors.push('Risk factors must be an array');
  }

  return errors;
}

export default router;

