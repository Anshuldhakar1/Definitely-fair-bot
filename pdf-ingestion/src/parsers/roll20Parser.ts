import type { Character } from '../types/characterTypes.js';
import type { PdfData } from '../utils/pdfReader.js';
import type { Parser } from './baseParser.js';
import { GenericParser } from './genericParser.js';

/**
 * Parser for Roll20 exported PDFs
 */
export class Roll20Parser implements Parser {
  private genericParser: GenericParser;

  constructor() {
    this.genericParser = new GenericParser();
  }

  canParse(pdfData: PdfData): boolean {
    const text = pdfData.text.toLowerCase();
    return text.includes('roll20') || 
           pdfData.metadata?.Producer?.toLowerCase().includes('roll20');
  }

  parse(pdfData: PdfData): Character {
    // Start with generic parsing as base
    const character = this.genericParser.parse(pdfData);
    
    // Roll20 specific enhancements
    this.enhanceRoll20Data(pdfData.text, character);
    
    return character;
  }

  private enhanceRoll20Data(text: string, character: Character): void {
    // Roll20 specific parsing enhancements
    // Roll20 PDFs may have different formatting than D&D Beyond
    
    // Additional parsing logic specific to Roll20 format would go here
  }
}
