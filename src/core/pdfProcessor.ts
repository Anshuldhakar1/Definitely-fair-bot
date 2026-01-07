import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { tmpdir } from 'os';
import fs from 'fs/promises';
import type { Character } from '../types/characterTypes';

const execAsync = promisify(exec);

const MAX_PDF_SIZE = 10 * 1024 * 1024; // 10MB
const DOWNLOAD_TIMEOUT = 30000; // 30 seconds
const PROCESS_TIMEOUT = 60000; // 60 seconds

/**
 * Downloads a PDF from a URL to a temporary file
 */
export async function downloadPdf(url: string): Promise<string> {
  try {
    // Validate URL
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new Error('Invalid URL format');
    }
    
    // Download the file
    const response = await fetch(url, {
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT)
    });
    
    if (!response.ok) {
      throw new Error(`Failed to download PDF: ${response.status} ${response.statusText}`);
    }
    
    // Check content type
    const contentType = response.headers.get('content-type');
    if (contentType && !contentType.includes('pdf') && !contentType.includes('application/octet-stream')) {
      throw new Error('URL does not point to a PDF file');
    }
    
    // Check content length
    const contentLength = response.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_PDF_SIZE) {
      throw new Error(`PDF file too large (max ${MAX_PDF_SIZE / 1024 / 1024}MB)`);
    }
    
    // Read the file
    const arrayBuffer = await response.arrayBuffer();
    
    if (arrayBuffer.byteLength > MAX_PDF_SIZE) {
      throw new Error(`PDF file too large (max ${MAX_PDF_SIZE / 1024 / 1024}MB)`);
    }
    
    // Save to temp file
    const tempPath = path.join(tmpdir(), `pdf_${Date.now()}_${Math.random().toString(36).substring(7)}.pdf`);
    await fs.writeFile(tempPath, Buffer.from(arrayBuffer));
    
    // Verify it's actually a PDF by checking magic bytes
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 4 || buffer.toString('ascii', 0, 4) !== '%PDF') {
      await fs.unlink(tempPath).catch(() => {});
      throw new Error('Downloaded file is not a valid PDF');
    }
    
    return tempPath;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Download timeout - file took too long to download');
    }
    throw error;
  }
}

/**
 * Processes a PDF file using the PDF ingestion program
 */
export async function processPdf(pdfPath: string): Promise<Character> {
  const jsonPath = path.join(tmpdir(), `character_${Date.now()}_${Math.random().toString(36).substring(7)}.json`);
  
  // Get the path to the PDF ingestion program
  // Assuming it's in pdf-ingestion directory relative to bot root
  const ingestionProgramPath = path.join(process.cwd(), 'pdf-ingestion', 'dist', 'main.js');
  
  // Check if program exists
  try {
    await fs.access(ingestionProgramPath);
  } catch {
    throw new Error('PDF ingestion program not found. Please build it first: cd pdf-ingestion && npm run build');
  }
  
  // Execute PDF ingestion program
  const command = `node "${ingestionProgramPath}" "${pdfPath}" --output "${jsonPath}"`;
  
  try {
    const { stdout, stderr } = await execAsync(command, { 
      timeout: PROCESS_TIMEOUT,
      maxBuffer: 10 * 1024 * 1024 // 10MB buffer
    });
    
    // Check for errors in stderr (warnings are okay)
    if (stderr && !stderr.toLowerCase().includes('warning')) {
      throw new Error(`PDF processing failed: ${stderr}`);
    }
    
    // Read and parse JSON
    const jsonData = await fs.readFile(jsonPath, 'utf-8');
    const character = JSON.parse(jsonData) as Character;
    
    // Clean up temp JSON file
    await fs.unlink(jsonPath).catch(() => {});
    
    return character;
  } catch (error) {
    // Clean up on error
    await fs.unlink(jsonPath).catch(() => {});
    
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        throw new Error('PDF processing timeout - file took too long to process');
      }
      throw new Error(`PDF processing failed: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Cleans up a temporary PDF file
 */
export async function cleanupTempFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore errors when cleaning up
  }
}
