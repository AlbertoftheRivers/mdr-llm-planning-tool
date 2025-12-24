/**
 * Admin API Routes
 * 
 * Handles admin views for analyzing past sessions.
 * In production, this should be protected with authentication.
 */

import { Router, Request, Response } from 'express';
import { databaseService } from '../services/database';
import { wrapResponseWithDisclaimer, wrapErrorResponse } from '../middleware/safetyLayer';
import { logger } from '../utils/logger';

const router = Router();

/**
 * GET /api/admin/sessions
 * 
 * Get list of past anonymous sessions for analysis.
 * Query params: limit (default 100), offset (default 0)
 */
router.get('/sessions', (req: Request, res: Response) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 500);
    const offset = parseInt(req.query.offset as string) || 0;

    const sessionsView = databaseService.getSessions(limit, offset);

    logger.info('Admin sessions view accessed', { limit, offset, count: sessionsView.sessions.length });

    res.json(wrapResponseWithDisclaimer(sessionsView, 
      'Session data is anonymized and used only for research evaluation purposes.'));

  } catch (error) {
    logger.error('Error fetching admin sessions', { error });
    res.status(500).json(wrapErrorResponse('Failed to fetch sessions', 500));
  }
});

/**
 * GET /api/admin/statistics
 * 
 * Get aggregated statistics for analysis.
 */
router.get('/statistics', (req: Request, res: Response) => {
  try {
    const statistics = databaseService.getStatistics();

    logger.info('Admin statistics accessed', { totalSessions: statistics.totalSessions });

    res.json(wrapResponseWithDisclaimer(statistics,
      'Statistics are derived from anonymized session data.'));

  } catch (error) {
    logger.error('Error fetching statistics', { error });
    res.status(500).json(wrapErrorResponse('Failed to fetch statistics', 500));
  }
});

/**
 * GET /api/admin/health
 * 
 * Health check endpoint for monitoring.
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    isResearchPrototype: true,
  });
});

export default router;

