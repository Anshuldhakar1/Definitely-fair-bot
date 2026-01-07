import pdfParse from 'pdf-parse';
import fs from 'fs/promises';

export interface PdfData {
  text: string;
  numPages: number;
  info: any;
  metadata: any;
}

/**
 * Reads a PDF file and extracts text content
 */
export async function readPdf(filePath: string): Promise<PdfData> {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    
    return {
      text: data.text,
      numPages: data.numpages,
      info: data.info,
      metadata: data.metadata
    };
  } catch (error) {
    throw new Error(`Failed to read PDF file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Detects PDF format based on text content and metadata
 */
export function detectPdfFormat(pdfData: PdfData): 'dndbeyond' | 'roll20' | 'generic' {
  const text = pdfData.text.toLowerCase();
  const metadata = pdfData.metadata || {};
  
  // Check for D&D Beyond indicators
  if (text.includes('d&d beyond') || text.includes('dndbeyond') || 
      metadata.Producer?.toLowerCase().includes('dndbeyond')) {
    return 'dndbeyond';
  }
  
  // Check for Roll20 indicators
  if (text.includes('roll20') || metadata.Producer?.toLowerCase().includes('roll20')) {
    return 'roll20';
  }
  
  // Default to generic
  return 'generic';
}
