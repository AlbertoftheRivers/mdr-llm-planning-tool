/**
 * Database Service
 * 
 * Handles logging of sessions for evaluation and analysis.
 * Uses SQLite for local development; can be swapped for PostgreSQL in production.
 */

import Database from 'better-sqlite3';
import path from 'path';
import { SessionLog, AdminSessionView, DeviceType, InvasivenessLevel, RiskClass } from '../models/types';
import { logger } from '../utils/logger';

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../data/sessions.db');

class DatabaseService {
  private db: Database.Database | null = null;

  /**
   * Initialize database connection and create tables
   */
  initialize(): void {
    try {
      // Ensure data directory exists
      const dataDir = path.dirname(DB_PATH);
      const fs = require('fs');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      this.db = new Database(DB_PATH);
      this.db.pragma('journal_mode = WAL');
      
      this.createTables();
      logger.info('Database initialized successfully', { path: DB_PATH });
    } catch (error) {
      logger.error('Failed to initialize database', { error });
      throw error;
    }
  }

  private createTables(): void {
    if (!this.db) throw new Error('Database not initialized');

    // Sessions table for anonymized logging
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        device_type TEXT NOT NULL,
        invasiveness TEXT NOT NULL,
        has_ai_ml INTEGER NOT NULL,
        suggested_risk_class TEXT NOT NULL,
        processing_time_ms INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Index for efficient querying
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_sessions_timestamp ON sessions(timestamp);
      CREATE INDEX IF NOT EXISTS idx_sessions_device_type ON sessions(device_type);
      CREATE INDEX IF NOT EXISTS idx_sessions_risk_class ON sessions(suggested_risk_class);
    `);

    logger.info('Database tables created/verified');
  }

  /**
   * Log a planning session (anonymized)
   */
  logSession(session: SessionLog): void {
    if (!this.db) {
      logger.warn('Database not initialized, skipping session logging');
      return;
    }

    try {
      const stmt = this.db.prepare(`
        INSERT INTO sessions (id, timestamp, device_type, invasiveness, has_ai_ml, suggested_risk_class, processing_time_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        session.id,
        session.timestamp,
        session.deviceType,
        session.invasiveness,
        session.hasAiMl ? 1 : 0,
        session.suggestedRiskClass,
        session.processingTimeMs
      );

      logger.debug('Session logged', { sessionId: session.id });
    } catch (error) {
      logger.error('Failed to log session', { error, sessionId: session.id });
    }
  }

  /**
   * Get all sessions for admin view
   */
  getSessions(limit: number = 100, offset: number = 0): AdminSessionView {
    if (!this.db) {
      return { sessions: [], totalCount: 0, dateRange: { from: '', to: '' } };
    }

    try {
      // Get total count
      const countStmt = this.db.prepare('SELECT COUNT(*) as count FROM sessions');
      const countResult = countStmt.get() as { count: number };

      // Get sessions
      const sessionsStmt = this.db.prepare(`
        SELECT id, timestamp, device_type, invasiveness, has_ai_ml, suggested_risk_class, processing_time_ms
        FROM sessions
        ORDER BY timestamp DESC
        LIMIT ? OFFSET ?
      `);
      const sessionsResult = sessionsStmt.all(limit, offset) as Array<{
        id: string;
        timestamp: string;
        device_type: string;
        invasiveness: string;
        has_ai_ml: number;
        suggested_risk_class: string;
        processing_time_ms: number;
      }>;

      // Get date range
      const dateRangeStmt = this.db.prepare(`
        SELECT MIN(timestamp) as min_date, MAX(timestamp) as max_date FROM sessions
      `);
      const dateRangeResult = dateRangeStmt.get() as { min_date: string | null; max_date: string | null };

      const sessions: SessionLog[] = sessionsResult.map(row => ({
        id: row.id,
        timestamp: row.timestamp,
        deviceType: row.device_type as DeviceType,
        invasiveness: row.invasiveness as InvasivenessLevel,
        hasAiMl: row.has_ai_ml === 1,
        suggestedRiskClass: row.suggested_risk_class as RiskClass,
        processingTimeMs: row.processing_time_ms,
      }));

      return {
        sessions,
        totalCount: countResult.count,
        dateRange: {
          from: dateRangeResult.min_date || '',
          to: dateRangeResult.max_date || '',
        },
      };
    } catch (error) {
      logger.error('Failed to get sessions', { error });
      return { sessions: [], totalCount: 0, dateRange: { from: '', to: '' } };
    }
  }

  /**
   * Get session statistics for analysis
   */
  getStatistics(): {
    totalSessions: number;
    byDeviceType: Record<string, number>;
    byRiskClass: Record<string, number>;
    avgProcessingTimeMs: number;
  } {
    if (!this.db) {
      return { totalSessions: 0, byDeviceType: {}, byRiskClass: {}, avgProcessingTimeMs: 0 };
    }

    try {
      const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM sessions');
      const totalResult = totalStmt.get() as { count: number };

      const deviceTypeStmt = this.db.prepare(`
        SELECT device_type, COUNT(*) as count FROM sessions GROUP BY device_type
      `);
      const deviceTypeResult = deviceTypeStmt.all() as Array<{ device_type: string; count: number }>;

      const riskClassStmt = this.db.prepare(`
        SELECT suggested_risk_class, COUNT(*) as count FROM sessions GROUP BY suggested_risk_class
      `);
      const riskClassResult = riskClassStmt.all() as Array<{ suggested_risk_class: string; count: number }>;

      const avgTimeStmt = this.db.prepare('SELECT AVG(processing_time_ms) as avg FROM sessions');
      const avgTimeResult = avgTimeStmt.get() as { avg: number | null };

      return {
        totalSessions: totalResult.count,
        byDeviceType: Object.fromEntries(deviceTypeResult.map(r => [r.device_type, r.count])),
        byRiskClass: Object.fromEntries(riskClassResult.map(r => [r.suggested_risk_class, r.count])),
        avgProcessingTimeMs: Math.round(avgTimeResult.avg || 0),
      };
    } catch (error) {
      logger.error('Failed to get statistics', { error });
      return { totalSessions: 0, byDeviceType: {}, byRiskClass: {}, avgProcessingTimeMs: 0 };
    }
  }

  /**
   * Close database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      logger.info('Database connection closed');
    }
  }
}

export const databaseService = new DatabaseService();

