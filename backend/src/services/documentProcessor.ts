/**
 * Document Processor Service
 * 
 * Handles loading and processing of MDR/IVDR regulatory documents.
 * Extracts text from PDFs and chunks them for vector storage.
 */

import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import { logger } from '../utils/logger';

export interface DocumentChunk {
  id: string;
  content: string;
  metadata: {
    source: string;
    page?: number;
    section?: string;
    article?: string;
    annex?: string;
    chunkIndex: number;
  };
}

export interface ProcessingResult {
  success: boolean;
  chunks: DocumentChunk[];
  totalPages: number;
  totalChunks: number;
  error?: string;
}

/**
 * Process MDR PDF document into chunks suitable for vector storage
 */
export async function processMDRDocument(pdfPath: string): Promise<ProcessingResult> {
  try {
    logger.info('Starting MDR document processing', { path: pdfPath });

    // Check if file exists
    if (!fs.existsSync(pdfPath)) {
      throw new Error(`PDF file not found: ${pdfPath}`);
    }

    // Read PDF file
    const dataBuffer = fs.readFileSync(pdfPath);
    const pdfData = await pdf(dataBuffer);

    logger.info('PDF loaded', { 
      pages: pdfData.numpages, 
      textLength: pdfData.text.length 
    });

    // Extract and clean text
    const cleanedText = cleanText(pdfData.text);

    // Split into chunks with metadata
    const chunks = createChunks(cleanedText, pdfPath);

    logger.info('Document processing complete', { 
      totalChunks: chunks.length,
      totalPages: pdfData.numpages
    });

    return {
      success: true,
      chunks,
      totalPages: pdfData.numpages,
      totalChunks: chunks.length,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to process MDR document', { error: errorMessage });
    
    return {
      success: false,
      chunks: [],
      totalPages: 0,
      totalChunks: 0,
      error: errorMessage,
    };
  }
}

/**
 * Clean extracted PDF text
 */
function cleanText(text: string): string {
  return text
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    // Remove page numbers and headers
    .replace(/\d+\s*Official Journal of the European Union\s*L \d+\/\d+/gi, '')
    // Remove excessive line breaks
    .replace(/\n{3,}/g, '\n\n')
    // Trim
    .trim();
}

/**
 * Create chunks from document text with smart splitting
 */
function createChunks(text: string, sourcePath: string): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const sourceName = path.basename(sourcePath);
  
  // Configuration
  const CHUNK_SIZE = 1500;  // Characters per chunk
  const CHUNK_OVERLAP = 200; // Overlap between chunks
  
  // Try to split by Articles first
  const articlePattern = /Article\s+(\d+)\s*\n([^]*?)(?=Article\s+\d+\s*\n|ANNEX|$)/gi;
  const annexPattern = /ANNEX\s+([IVXLC]+)\s*\n([^]*?)(?=ANNEX\s+[IVXLC]+|$)/gi;
  
  let match;
  let chunkIndex = 0;
  
  // Extract Articles
  const articles: { num: string; content: string }[] = [];
  const articleRegex = new RegExp(articlePattern);
  while ((match = articleRegex.exec(text)) !== null) {
    articles.push({
      num: match[1],
      content: match[0],
    });
  }
  
  // Process Articles into chunks
  for (const article of articles) {
    const articleChunks = splitIntoChunks(article.content, CHUNK_SIZE, CHUNK_OVERLAP);
    
    for (const chunkContent of articleChunks) {
      chunks.push({
        id: `mdr-art${article.num}-chunk${chunkIndex}`,
        content: chunkContent,
        metadata: {
          source: sourceName,
          article: `Article ${article.num}`,
          section: 'Articles',
          chunkIndex: chunkIndex++,
        },
      });
    }
  }
  
  // Extract Annexes
  const annexes: { num: string; content: string }[] = [];
  const annexRegex = new RegExp(annexPattern);
  text = text.substring(text.indexOf('ANNEX') || 0); // Start from first annex
  while ((match = annexRegex.exec(text)) !== null) {
    annexes.push({
      num: match[1],
      content: match[0],
    });
  }
  
  // Process Annexes into chunks
  for (const annex of annexes) {
    const annexChunks = splitIntoChunks(annex.content, CHUNK_SIZE, CHUNK_OVERLAP);
    
    for (const chunkContent of annexChunks) {
      chunks.push({
        id: `mdr-annex${annex.num}-chunk${chunkIndex}`,
        content: chunkContent,
        metadata: {
          source: sourceName,
          annex: `Annex ${annex.num}`,
          section: 'Annexes',
          chunkIndex: chunkIndex++,
        },
      });
    }
  }
  
  // If we didn't find structured content, fall back to simple chunking
  if (chunks.length === 0) {
    logger.warn('No structured content found, using simple chunking');
    const simpleChunks = splitIntoChunks(text, CHUNK_SIZE, CHUNK_OVERLAP);
    
    for (const chunkContent of simpleChunks) {
      chunks.push({
        id: `mdr-chunk${chunkIndex}`,
        content: chunkContent,
        metadata: {
          source: sourceName,
          section: 'General',
          chunkIndex: chunkIndex++,
        },
      });
    }
  }
  
  return chunks;
}

/**
 * Split text into overlapping chunks
 */
function splitIntoChunks(text: string, chunkSize: number, overlap: number): string[] {
  const chunks: string[] = [];
  
  if (text.length <= chunkSize) {
    chunks.push(text);
    return chunks;
  }
  
  let start = 0;
  while (start < text.length) {
    let end = start + chunkSize;
    
    // Try to break at a sentence boundary
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);
      
      if (breakPoint > start + chunkSize / 2) {
        end = breakPoint + 1;
      }
    }
    
    chunks.push(text.substring(start, end).trim());
    start = end - overlap;
  }
  
  return chunks;
}

/**
 * Get classification rules from MDR Annex VIII
 */
export function extractClassificationRules(chunks: DocumentChunk[]): DocumentChunk[] {
  return chunks.filter(chunk => 
    chunk.metadata.annex === 'Annex VIII' ||
    chunk.content.toLowerCase().includes('classification rule') ||
    chunk.content.toLowerCase().includes('rule ') && chunk.content.toLowerCase().includes('class')
  );
}


