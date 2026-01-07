import type { PdfData } from '../utils/pdfReader.js';
import type { Parser } from './baseParser.js';
import { DndBeyondParser } from './dndBeyondParser.js';
import { Roll20Parser } from './roll20Parser.js';
import { GenericParser } from './genericParser.js';

export type ParserType = 'dndbeyond' | 'roll20' | 'generic' | 'auto';

/**
 * Factory for creating appropriate parser based on PDF format
 */
export function createParser(format: ParserType, pdfData?: PdfData): Parser {
  if (format === 'auto' && pdfData) {
    // Auto-detect format
    const dndBeyondParser = new DndBeyondParser();
    if (dndBeyondParser.canParse(pdfData)) {
      return dndBeyondParser;
    }
    
    const roll20Parser = new Roll20Parser();
    if (roll20Parser.canParse(pdfData)) {
      return roll20Parser;
    }
    
    return new GenericParser();
  }
  
  switch (format) {
    case 'dndbeyond':
      return new DndBeyondParser();
    case 'roll20':
      return new Roll20Parser();
    case 'generic':
    default:
      return new GenericParser();
  }
}
