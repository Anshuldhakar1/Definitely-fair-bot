import type { Character } from '../types/characterTypes.js';
import type { PdfData } from '../utils/pdfReader.js';

/**
 * Base interface for PDF parsers
 */
export interface Parser {
  /**
   * Parse PDF data and extract character information
   */
  parse(pdfData: PdfData): Character;
  
  /**
   * Check if this parser can handle the given PDF
   */
  canParse(pdfData: PdfData): boolean;
}
