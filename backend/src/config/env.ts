/**
 * Environment Configuration
 * 
 * Loads and validates environment variables.
 * Create a .env file in the backend folder with your values.
 * 
 * Supports both OpenAI (paid) and Groq (FREE) as LLM providers.
 */

import dotenv from 'dotenv';
import path from 'path';

// Load .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  // LLM Provider: 'groq' (FREE) or 'openai' (paid)
  llmProvider: (process.env.LLM_PROVIDER || 'groq') as 'groq' | 'openai',
  
  // Groq (FREE!)
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.1-70b-versatile',
  
  // OpenAI (paid)
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4',
  
  // Server
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  
  // Database
  dbPath: process.env.DB_PATH || './data/sessions.db',
  
  // Vector Store
  chromaCollectionName: process.env.CHROMA_COLLECTION_NAME || 'mdr_regulations',
  chromaPersistDir: process.env.CHROMA_PERSIST_DIR || './data/chroma',
  
  // MDR Document
  mdrPdfPath: process.env.MDR_PDF_PATH || '',
  
  // Feature flags
  useRealLLM: process.env.USE_REAL_LLM === 'true',
};

/**
 * Get the active API key based on provider
 */
export function getActiveApiKey(): string {
  if (config.llmProvider === 'groq') {
    return config.groqApiKey;
  }
  return config.openaiApiKey;
}

/**
 * Check if LLM is configured
 */
export function isLLMConfigured(): boolean {
  const apiKey = getActiveApiKey();
  return config.useRealLLM && apiKey.length > 0;
}

/**
 * Validate required environment variables
 */
export function validateConfig(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (config.useRealLLM) {
    if (config.llmProvider === 'groq' && !config.groqApiKey) {
      errors.push('GROQ_API_KEY is required when LLM_PROVIDER=groq');
    }
    if (config.llmProvider === 'openai' && !config.openaiApiKey) {
      errors.push('OPENAI_API_KEY is required when LLM_PROVIDER=openai');
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}


