/**
 * Vector Store Service
 * 
 * Simple in-memory vector store using OpenAI embeddings.
 * Stores embeddings locally in JSON for persistence.
 */

import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';
import { DocumentChunk } from './documentProcessor';
import { config } from '../config/env';
import { logger } from '../utils/logger';

// In-memory store
interface StoredDocument {
  id: string;
  content: string;
  embedding: number[];
  metadata: Record<string, string | number>;
}

let documents: StoredDocument[] = [];
let openai: OpenAI | null = null;
let initialized = false;

const STORE_PATH = path.join(__dirname, '../../data/vectorstore.json');

/**
 * Initialize the vector store
 */
export async function initializeVectorStore(): Promise<boolean> {
  try {
    logger.info('Initializing vector store...');

    if (!config.openaiApiKey) {
      logger.warn('No OpenAI API key, vector store disabled');
      return false;
    }

    openai = new OpenAI({ apiKey: config.openaiApiKey });

    // Load existing documents from disk
    if (fs.existsSync(STORE_PATH)) {
      const data = fs.readFileSync(STORE_PATH, 'utf-8');
      documents = JSON.parse(data);
      logger.info('Loaded existing vector store', { documentCount: documents.length });
    }

    initialized = true;
    logger.info('Vector store initialized', { documentCount: documents.length });

    return true;
  } catch (error) {
    logger.error('Failed to initialize vector store', { error });
    return false;
  }
}

/**
 * Generate embedding for text using OpenAI
 */
async function generateEmbedding(text: string): Promise<number[]> {
  if (!openai) throw new Error('OpenAI not initialized');
  
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.substring(0, 8000), // Limit input size
  });
  
  return response.data[0].embedding;
}

/**
 * Add document chunks to the vector store
 */
export async function addDocuments(chunks: DocumentChunk[]): Promise<boolean> {
  if (!openai) {
    logger.error('Vector store not initialized');
    return false;
  }

  try {
    logger.info('Adding documents to vector store', { count: chunks.length });

    // Process in batches to avoid rate limits
    const BATCH_SIZE = 20;
    
    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);
      
      // Generate embeddings for batch
      const embeddings = await Promise.all(
        batch.map(chunk => generateEmbedding(chunk.content))
      );
      
      // Store documents with embeddings
      for (let j = 0; j < batch.length; j++) {
        documents.push({
          id: batch[j].id,
          content: batch[j].content,
          embedding: embeddings[j],
          metadata: {
            source: batch[j].metadata.source,
            section: batch[j].metadata.section || '',
            article: batch[j].metadata.article || '',
            annex: batch[j].metadata.annex || '',
            chunkIndex: batch[j].metadata.chunkIndex,
          },
        });
      }

      logger.info(`Processed batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(chunks.length / BATCH_SIZE)}`);
      
      // Small delay to avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Save to disk
    const dataDir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(documents));
    
    logger.info('Documents added and saved', { totalCount: documents.length });

    return true;
  } catch (error) {
    logger.error('Failed to add documents', { error });
    return false;
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Search for relevant documents
 */
export async function searchDocuments(
  query: string, 
  topK: number = 10,
  filter?: Record<string, string>
): Promise<SearchResult[]> {
  if (!openai || documents.length === 0) {
    logger.warn('Vector store not ready, returning empty results');
    return [];
  }

  try {
    // Generate query embedding
    const queryEmbedding = await generateEmbedding(query);
    
    // Calculate similarities
    let results = documents.map(doc => ({
      ...doc,
      similarity: cosineSimilarity(queryEmbedding, doc.embedding),
    }));
    
    // Apply filter if provided
    if (filter) {
      results = results.filter(doc => {
        for (const [key, value] of Object.entries(filter)) {
          if (doc.metadata[key] !== value) return false;
        }
        return true;
      });
    }
    
    // Sort by similarity and take top K
    results.sort((a, b) => b.similarity - a.similarity);
    const topResults = results.slice(0, topK);

    logger.debug('Search completed', { 
      query: query.substring(0, 50), 
      resultsCount: topResults.length 
    });

    return topResults.map(r => ({
      content: r.content,
      metadata: r.metadata as Record<string, string>,
      distance: 1 - r.similarity, // Convert similarity to distance
      id: r.id,
    }));
  } catch (error) {
    logger.error('Search failed', { error });
    return [];
  }
}

/**
 * Search result type
 */
export interface SearchResult {
  content: string;
  metadata: Record<string, string>;
  distance: number;
  id: string;
}

/**
 * Search for classification-related content
 */
export async function searchClassificationRules(
  deviceDescription: string,
  topK: number = 8
): Promise<SearchResult[]> {
  const query = `MDR Annex VIII classification rules for medical device: ${deviceDescription}`;
  return searchDocuments(query, topK);
}

/**
 * Search for documentation requirements
 */
export async function searchDocumentationRequirements(
  riskClass: string,
  deviceType: string,
  topK: number = 10
): Promise<SearchResult[]> {
  const query = `MDR technical documentation requirements clinical evaluation for Class ${riskClass} ${deviceType} medical device`;
  return searchDocuments(query, topK);
}

/**
 * Get vector store statistics
 */
export async function getVectorStoreStats(): Promise<{
  initialized: boolean;
  documentCount: number;
  collectionName: string;
}> {
  return {
    initialized,
    documentCount: documents.length,
    collectionName: 'mdr_regulations',
  };
}

/**
 * Clear the vector store
 */
export async function clearVectorStore(): Promise<boolean> {
  try {
    documents = [];
    if (fs.existsSync(STORE_PATH)) {
      fs.unlinkSync(STORE_PATH);
    }
    logger.info('Vector store cleared');
    return true;
  } catch (error) {
    logger.error('Failed to clear vector store', { error });
    return false;
  }
}

/**
 * Check if vector store is ready
 */
export function isVectorStoreReady(): boolean {
  return initialized && documents.length > 0;
}

