/**
 * Utility functions for extracting structured data from PDF text
 */

/**
 * Extracts a number from text, handling various formats
 */
export function extractNumber(text: string): number | null {
  const match = text.match(/-?\d+/);
  return match ? parseInt(match[0], 10) : null;
}

/**
 * Extracts ability score and modifier from text like "16 (+3)" or "16 / +3"
 */
export function extractAbilityScore(text: string): { score: number; modifier: number } | null {
  const match = text.match(/(\d+)\s*[\(/]?\s*([+-]?\d+)?/);
  if (!match) return null;
  
  const score = parseInt(match[1], 10);
  const modifier = match[2] ? parseInt(match[2], 10) : Math.floor((score - 10) / 2);
  
  return { score, modifier };
}

/**
 * Extracts skill proficiency indicator (checkmark, X, etc.)
 */
export function hasProficiency(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return normalized === '✓' || normalized === 'x' || normalized === 'yes' || 
         normalized === 'true' || normalized === '1' || normalized === '•';
}

/**
 * Extracts class level from text like "Fighter 5" or "Level 5 Fighter"
 */
export function extractClassLevel(text: string): { className: string; level: number } | null {
  // Try "Fighter 5" format
  let match = text.match(/(\w+)\s+(\d+)/i);
  if (match) {
    return { className: match[1], level: parseInt(match[2], 10) };
  }
  
  // Try "Level 5 Fighter" format
  match = text.match(/level\s+(\d+)\s+(\w+)/i);
  if (match) {
    return { className: match[2], level: parseInt(match[1], 10) };
  }
  
  return null;
}

/**
 * Finds a value after a label in text
 */
export function findValueAfterLabel(text: string | undefined | null, label: string): string | null {
  if (!text) return null;
  const regex = new RegExp(`${label}\\s*[:]?\\s*([^\\n\\r]+)`, 'i');
  const match = text.match(regex);
  return match && match[1] ? match[1].trim() : null;
}

/**
 * Extracts all lines containing a specific label
 */
export function findLinesWithLabel(text: string, label: string): string[] {
  const lines = text.split(/\r?\n/);
  return lines.filter(line => line.toLowerCase().includes(label.toLowerCase()));
}

/**
 * Extracts HP information from text
 */
export function extractHP(text: string): { current: number; max: number } | null {
  // Try "45/50" format
  let match = text.match(/(\d+)\s*\/\s*(\d+)/);
  if (match) {
    return {
      current: parseInt(match[1], 10),
      max: parseInt(match[2], 10)
    };
  }
  
  // Try "Current: 45 Max: 50" format
  match = text.match(/current[:\s]+(\d+).*max[:\s]+(\d+)/i);
  if (match) {
    return {
      current: parseInt(match[1], 10),
      max: parseInt(match[2], 10)
    };
  }
  
  return null;
}
