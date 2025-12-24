/**
 * Vector Store Initialization Script
 * 
 * Processes the MDR PDF document and populates the vector store.
 * Run this once before using the RAG planning engine.
 * 
 * Usage: npm run init-vectordb
 */

import { config } from '../config/env';
import { processMDRDocument } from '../services/documentProcessor';
import { initializeVectorStore, addDocuments, getVectorStoreStats, clearVectorStore } from '../services/vectorStore';
import { logger } from '../utils/logger';

async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║   MDR Regulatory Planning Assistant - Vector Store Setup   ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  // Check configuration
  if (!config.openaiApiKey) {
    console.error('❌ Error: OPENAI_API_KEY not set in environment');
    console.log('');
    console.log('Please create a .env file in the backend folder with:');
    console.log('  OPENAI_API_KEY=your-api-key-here');
    console.log('  MDR_PDF_PATH=path/to/mdr-document.pdf');
    process.exit(1);
  }

  if (!config.mdrPdfPath) {
    console.error('❌ Error: MDR_PDF_PATH not set in environment');
    console.log('');
    console.log('Please set MDR_PDF_PATH in your .env file');
    process.exit(1);
  }

  console.log('📋 Configuration:');
  console.log(`   - OpenAI API Key: ${config.openaiApiKey.substring(0, 10)}...`);
  console.log(`   - MDR PDF Path: ${config.mdrPdfPath}`);
  console.log(`   - Collection Name: ${config.chromaCollectionName}`);
  console.log('');

  // Step 1: Initialize vector store
  console.log('🔧 Step 1: Initializing vector store...');
  const vsInitialized = await initializeVectorStore();
  
  if (!vsInitialized) {
    console.error('❌ Failed to initialize vector store');
    process.exit(1);
  }
  console.log('   ✅ Vector store initialized');
  console.log('');

  // Check if already populated
  const stats = await getVectorStoreStats();
  if (stats.documentCount > 0) {
    console.log(`⚠️  Vector store already contains ${stats.documentCount} documents.`);
    console.log('   To repopulate, the existing data will be cleared.');
    console.log('');
    
    // Clear existing data
    console.log('🗑️  Clearing existing documents...');
    await clearVectorStore();
    await initializeVectorStore();
    console.log('   ✅ Cleared');
    console.log('');
  }

  // Step 2: Process MDR document
  console.log('📄 Step 2: Processing MDR PDF document...');
  console.log(`   Source: ${config.mdrPdfPath}`);
  
  const processingResult = await processMDRDocument(config.mdrPdfPath);
  
  if (!processingResult.success) {
    console.error(`❌ Failed to process document: ${processingResult.error}`);
    process.exit(1);
  }
  
  console.log(`   ✅ Extracted ${processingResult.totalChunks} chunks from ${processingResult.totalPages} pages`);
  console.log('');

  // Step 3: Add documents to vector store
  console.log('📥 Step 3: Adding documents to vector store...');
  console.log('   (This may take a few minutes as embeddings are generated)');
  console.log('');

  const addSuccess = await addDocuments(processingResult.chunks);
  
  if (!addSuccess) {
    console.error('❌ Failed to add documents to vector store');
    process.exit(1);
  }

  // Final stats
  const finalStats = await getVectorStoreStats();
  
  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                    Setup Complete! ✅                       ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  console.log('📊 Final Statistics:');
  console.log(`   - Collection: ${finalStats.collectionName}`);
  console.log(`   - Documents: ${finalStats.documentCount}`);
  console.log('');
  console.log('🚀 You can now start the server with: npm run dev');
  console.log('   The RAG planning engine will use the indexed MDR content.');
  console.log('');
}

// Run the script
main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});


