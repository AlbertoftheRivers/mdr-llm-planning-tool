/**
 * Safety Layer Middleware
 * 
 * Ensures all API responses include appropriate disclaimers
 * and safety notices as required for a research prototype.
 */

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

// Standard disclaimer that must be included in all regulatory planning responses
export const STANDARD_DISCLAIMER = `
⚠️ RESEARCH PROTOTYPE DISCLAIMER

This tool is an AI-assisted research prototype developed for academic and educational purposes only.

• This is NOT legal or regulatory advice
• This is NOT a substitute for professional regulatory affairs expertise  
• Suggestions may be incomplete, outdated, or incorrect
• Always consult qualified regulatory professionals and official regulatory texts
• Final decisions must be made by competent regulatory experts
• The developers assume no liability for regulatory decisions based on this output

Relevant regulations evolve frequently. Always verify against current official sources:
- EU MDR 2017/745
- EU IVDR 2017/746  
- EU AI Act (Regulation 2024/1689)
`.trim();

/**
 * Middleware to add safety headers to all responses
 */
export function safetyHeaders(req: Request, res: Response, next: NextFunction): void {
  // Add custom header indicating this is a research tool
  res.setHeader('X-Research-Prototype', 'true');
  res.setHeader('X-Not-Legal-Advice', 'true');
  next();
}

/**
 * Wrapper to ensure API responses include disclaimer
 * Use this when sending planning results
 */
export function wrapResponseWithDisclaimer<T>(data: T, additionalDisclaimer?: string): {
  success: boolean;
  data: T;
  disclaimer: string;
  meta: {
    isResearchPrototype: boolean;
    notLegalAdvice: boolean;
    generatedAt: string;
  };
} {
  const fullDisclaimer = additionalDisclaimer 
    ? `${STANDARD_DISCLAIMER}\n\n${additionalDisclaimer}`
    : STANDARD_DISCLAIMER;

  return {
    success: true,
    data,
    disclaimer: fullDisclaimer,
    meta: {
      isResearchPrototype: true,
      notLegalAdvice: true,
      generatedAt: new Date().toISOString(),
    },
  };
}

/**
 * Middleware to log all requests for audit purposes
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  // Log request
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.info('Request completed', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs: duration,
    });
  });

  next();
}

/**
 * Error response wrapper with disclaimer
 */
export function wrapErrorResponse(error: string, statusCode: number = 500): {
  success: false;
  error: string;
  disclaimer: string;
  statusCode: number;
} {
  return {
    success: false,
    error,
    disclaimer: 'Even in error states: This tool is a research prototype and not legal/regulatory advice.',
    statusCode,
  };
}

