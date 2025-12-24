/**
 * Logger Utility
 * 
 * Centralized logging using Winston for structured logging.
 */

import winston from 'winston';
import fs from 'fs';
import path from 'path';

const logLevel = process.env.LOG_LEVEL || 'info';

export const logger = winston.createLogger({
  level: logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'mdr-planner' },
  transports: [
    // Console output with colors for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          const metaStr = Object.keys(meta).length > 1 
            ? ` ${JSON.stringify(meta)}` 
            : '';
          return `${timestamp} [${level}]: ${message}${metaStr}`;
        })
      ),
    }),
  ],
});

// Add file transport in production (only if logs directory is writable)
if (process.env.NODE_ENV === 'production') {
  const logsDir = process.env.LOGS_DIR || '/app/logs';
  
  try {
    // Check if logs directory exists and is writable
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    
    // Test write access
    fs.accessSync(logsDir, fs.constants.W_OK);
    
    logger.add(
      new winston.transports.File({ 
        filename: path.join(logsDir, 'error.log'), 
        level: 'error' 
      })
    );
    logger.add(
      new winston.transports.File({ 
        filename: path.join(logsDir, 'combined.log') 
      })
    );
  } catch (err) {
    // If we can't write to logs directory, just use console logging
    console.warn('File logging disabled: cannot write to logs directory');
  }
}

