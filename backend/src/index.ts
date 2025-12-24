/**
 * MDR Regulatory Planning Assistant - Backend Server
 * 
 * Main entry point for the Express.js API server.
 */

import express from 'express';
import cors from 'cors';
import { config } from './config/env';
import { logger } from './utils/logger';
import { databaseService } from './services/database';
import { initializeVectorStore, getVectorStoreStats } from './services/vectorStore';
import { safetyHeaders, requestLogger } from './middleware/safetyLayer';

// Import routes
import planningRoutes from './routes/planning';
import exportRoutes from './routes/export';
import adminRoutes from './routes/admin';

const app = express();
const PORT = config.port;

// ============================================================================
// Middleware
// ============================================================================

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

// Body parsing
app.use(express.json({ limit: '1mb' }));

// Safety headers for all responses
app.use(safetyHeaders);

// Request logging
app.use(requestLogger);

// ============================================================================
// Routes
// ============================================================================

// API routes
app.use('/api/planning', planningRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/admin', adminRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'MDR Regulatory Planning Assistant API',
    version: '1.0.0',
    status: 'running',
    disclaimer: 'This is a research prototype. Not legal or regulatory advice.',
    endpoints: {
      planning: '/api/planning/generate',
      options: '/api/planning/options',
      exportMarkdown: '/api/export/markdown',
      exportJson: '/api/export/json',
      adminSessions: '/api/admin/sessions',
      adminStats: '/api/admin/statistics',
      health: '/api/admin/health',
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    disclaimer: 'This is a research prototype. Not legal or regulatory advice.',
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    disclaimer: 'This is a research prototype. Not legal or regulatory advice.',
  });
});

// ============================================================================
// Server Initialization
// ============================================================================

async function startServer(): Promise<void> {
  try {
    // Initialize database
    databaseService.initialize();

    // Initialize vector store if OpenAI key is configured
    if (config.openaiApiKey) {
      logger.info('🔧 Initializing vector store...');
      const vsInitialized = await initializeVectorStore();
      
      if (vsInitialized) {
        const stats = await getVectorStoreStats();
        logger.info(`✅ Vector store ready with ${stats.documentCount} documents`);
        
        if (stats.documentCount === 0) {
          logger.warn('⚠️  Vector store is empty. Run "npm run init-vectordb" to populate it with MDR documents.');
        }
      } else {
        logger.warn('⚠️  Vector store initialization failed. Using mock planning engine.');
      }
    } else {
      logger.info('ℹ️  No OpenAI API key configured. Using mock planning engine.');
      logger.info('   To enable RAG, set OPENAI_API_KEY in your .env file.');
    }

    // Start server - bind to 0.0.0.0 for Docker compatibility
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 MDR Planning API Server running on port ${PORT}`);
      logger.info(`📋 API Documentation: http://localhost:${PORT}/`);
      logger.info('⚠️  This is a research prototype - not legal/regulatory advice');
      
      if (config.openaiApiKey) {
        logger.info('🤖 RAG Planning Engine: ENABLED');
      } else {
        logger.info('🤖 Planning Engine: MOCK (deterministic rules)');
      }
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      logger.info('SIGTERM received, shutting down gracefully');
      databaseService.close();
      process.exit(0);
    });

    process.on('SIGINT', () => {
      logger.info('SIGINT received, shutting down gracefully');
      databaseService.close();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
}

startServer();

