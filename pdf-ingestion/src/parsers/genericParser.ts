import type { Character } from '../types/characterTypes.js';
import type { PdfData } from '../utils/pdfReader.js';
import type { Parser } from './baseParser.js';
import { createDefaultCharacter, calculateModifier } from '../utils/characterBuilder.js';
import { extractNumber, extractAbilityScore, findValueAfterLabel, extractHP, extractClassLevel } from '../utils/textExtractor.js';

/**
 * Generic parser for standard D&D 5e character sheets
 * Attempts to extract data using common patterns
 */
export class GenericParser implements Parser {
  canParse(pdfData: PdfData): boolean {
    // Generic parser can always attempt to parse
    return true;
  }

  parse(pdfData: PdfData): Character {
    const text = pdfData.text || '';
    const character = createDefaultCharacter();
    
    // Check if PDF has extractable text
    const textLength = text.trim().length;
    if (textLength < 50) {
      // Very little text - likely scanned/image-based PDF
      // Try to extract from PDF metadata/title
      const title = pdfData.info?.Title;
      if (title) {
        // Try to extract character name from title (e.g., "Print Galahad" -> "Galahad")
        if (title.toLowerCase().includes('print')) {
          const parts = title.split(/\s+/);
          // Find the part after "Print" or "Print to PDF"
          const printIndex = parts.findIndex((p: string) => p.toLowerCase() === 'print');
          if (printIndex >= 0 && printIndex < parts.length - 1) {
            character.basicInfo.name = parts.slice(printIndex + 1).join(' ');
            character.metadata.characterName = character.basicInfo.name;
          } else {
            // Fallback: use title as-is if it doesn't look like a print command
            character.basicInfo.name = title;
            character.metadata.characterName = title;
          }
        } else {
          character.basicInfo.name = title;
          character.metadata.characterName = title;
        }
      } else if (pdfData.info?.Author) {
        // Use author as fallback if title is generic
        character.basicInfo.name = pdfData.info.Author;
        character.metadata.characterName = pdfData.info.Author;
      }
      
      // Add warning note
      character.notes = 'Warning: PDF appears to be image-based with no extractable text. Only basic information could be extracted. Consider using OCR or a text-based PDF.';
      
      return character;
    }
    
    // Extract basic info
    this.extractBasicInfo(text, character);
    
    // Extract ability scores
    this.extractAbilityScores(text, character);
    
    // Extract class and level
    this.extractClassAndLevel(text, character);
    
    // Extract race
    this.extractRace(text, character);
    
    // Extract combat stats
    this.extractCombatStats(text, character);
    
    // Extract skills
    this.extractSkills(text, character);
    
    // Update metadata
    if (character.basicInfo.name === 'Unknown') {
      // Try to get name from PDF title
      const title = pdfData.info?.Title;
      if (title && !title.toLowerCase().includes('print')) {
        character.basicInfo.name = title;
        character.metadata.characterName = title;
      }
    }
    
    return character;
  }

  private extractBasicInfo(text: string, character: Character): void {
    // For OCR text, prioritize OCR patterns over label-based extraction
    const lines = text.split(/\r?\n/).filter(line => line.trim().length > 2);
    let nameMatch: string | null = null;
    
    // First, try OCR pattern on first few lines (most reliable for OCR'd PDFs)
    if (lines.length > 0) {
      // Check first line for OCR pattern like "KAIGalahad"
      const firstLine = lines[0].trim();
      const ocrNameMatch = firstLine.match(/^([A-Z]{2,4})([A-Z][a-z]{3,})$/);
      if (ocrNameMatch && ocrNameMatch[2]) {
        nameMatch = ocrNameMatch[2];
      } else {
        // Try broader OCR pattern in first few lines
        for (let i = 0; i < Math.min(5, lines.length); i++) {
          const line = lines[i].trim();
          const match = line.match(/([A-Z]{2,4})([A-Z][a-z]{3,})/);
          if (match && match[2] && 
              !['Custom', 'Background', 'Female', 'Male', 'Level', 'Total', 'Save', 'Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'].includes(match[2])) {
            nameMatch = match[2];
            break;
          }
        }
      }
      
      // Fallback: clean first line manually
      if (!nameMatch && firstLine.length > 3) {
        // Remove leading uppercase artifact (2-4 chars) if followed by capitalized word
        const cleaned = firstLine.replace(/^([A-Z]{2,4})([A-Z][a-z]+)$/, '$2');
        if (cleaned !== firstLine && cleaned.length > 3 && cleaned.length < 30 &&
            !['Custom', 'Background', 'Female', 'Male'].includes(cleaned)) {
          nameMatch = cleaned;
        }
      }
    }
    
    // If OCR pattern didn't work, try label-based extraction
    if (!nameMatch) {
      nameMatch = findValueAfterLabel(text, 'character name|name');
    }
    
    if (nameMatch) {
      character.basicInfo.name = nameMatch;
    }
    
    // Extract level
    const levelMatch = findValueAfterLabel(text, 'level|character level');
    if (levelMatch) {
      const level = extractNumber(levelMatch);
      if (level) {
        character.basicInfo.level = level;
      }
    }
    
    // Extract background
    const backgroundMatch = findValueAfterLabel(text, 'background');
    if (backgroundMatch) {
      character.basicInfo.background = backgroundMatch;
    }
    
    // Extract alignment
    const alignmentMatch = findValueAfterLabel(text, 'alignment');
    if (alignmentMatch) {
      character.basicInfo.alignment = alignmentMatch;
    }
  }

  private extractAbilityScores(text: string, character: Character): void {
    const abilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const;
    const abilityNames = ['STRENGTH', 'DEXTERITY', 'CONSTITUTION', 'INTELLIGENCE', 'WISDOM', 'CHARISMA'];
    
    for (let i = 0; i < abilities.length; i++) {
      const ability = abilities[i];
      const abilityName = abilityNames[i];
      
      // Try OCR pattern first (most reliable for OCR'd PDFs): look for "TOTAL:XX" near ability name
      // Pattern: ability name, then any chars (including newlines), then "TOTAL:XX"
      const totalPattern = new RegExp(`${abilityName}[\\s\\S]{0,200}?TOTAL[^:]*:(\\d+)`, 'i');
      let match = text.match(totalPattern);
      let scoreExtracted = false;
      
      if (match && match[1]) {
        const score = parseInt(match[1], 10);
        if (score >= 1 && score <= 30) {
          character.abilityScores[ability].base = score;
          const modifier = Math.floor((score - 10) / 2);
          character.abilityScores[ability].modifier = modifier;
          character.abilityScores[ability].savingThrow.modifier = modifier;
          scoreExtracted = true;
        }
      }
      
      // If OCR pattern didn't work, try label-based extraction
      if (!scoreExtracted) {
        let abilityText = findValueAfterLabel(text, abilityName);
        if (!abilityText) {
          // Fallback to abbreviation
          abilityText = findValueAfterLabel(text, ability);
        }
        
        if (abilityText) {
          const extracted = extractAbilityScore(abilityText);
          if (extracted) {
            character.abilityScores[ability].base = extracted.score;
            character.abilityScores[ability].modifier = extracted.modifier;
            character.abilityScores[ability].savingThrow.modifier = extracted.modifier;
            scoreExtracted = true;
          }
        }
      }
      
      // Last resort: try simpler pattern - look for 2-digit numbers (10-30) near ability name
      if (!scoreExtracted) {
        // Look for ability name, then find the first 2-digit number (10-30) within 20 lines
        const abilityIndex = text.indexOf(abilityName);
        if (abilityIndex >= 0) {
          const afterAbility = text.substring(abilityIndex);
          const twoDigitMatch = afterAbility.match(/\b(1[0-9]|2[0-9]|30)\b/);
          if (twoDigitMatch && twoDigitMatch[1]) {
            const score = parseInt(twoDigitMatch[1], 10);
            if (score >= 10 && score <= 30) {
              character.abilityScores[ability].base = score;
              const modifier = Math.floor((score - 10) / 2);
              character.abilityScores[ability].modifier = modifier;
              character.abilityScores[ability].savingThrow.modifier = modifier;
            }
          }
        }
      }
    }
  }

  private extractClassAndLevel(text: string, character: Character): void {
    // Try OCR format like "Level1Fighter" or "Level 1 Fighter"
    const ocrClassMatch = text.match(/level\s*(\d+)\s*([a-z]+)/i);
    if (ocrClassMatch) {
      const level = parseInt(ocrClassMatch[1], 10);
      const className = ocrClassMatch[2].charAt(0).toUpperCase() + ocrClassMatch[2].slice(1).toLowerCase();
      character.classes.push({
        name: className,
        level: level,
        hitDice: this.getHitDiceForClass(className),
        hitDiceUsed: 0
      });
      character.basicInfo.level = level;
      return;
    }
    
    const classMatch = findValueAfterLabel(text, 'class|classes');
    if (classMatch) {
      const classLevel = extractClassLevel(classMatch);
      if (classLevel) {
        character.classes.push({
          name: classLevel.className,
          level: classLevel.level,
          hitDice: this.getHitDiceForClass(classLevel.className),
          hitDiceUsed: 0
        });
        character.basicInfo.level = classLevel.level;
      }
    }
  }
  
  private getHitDiceForClass(className: string): string {
    const classNameLower = className.toLowerCase();
    if (classNameLower.includes('barbarian')) return 'd12';
    if (classNameLower.includes('fighter') || classNameLower.includes('paladin') || classNameLower.includes('ranger')) return 'd10';
    if (classNameLower.includes('bard') || classNameLower.includes('cleric') || classNameLower.includes('druid') || 
        classNameLower.includes('monk') || classNameLower.includes('rogue') || classNameLower.includes('warlock')) return 'd8';
    if (classNameLower.includes('sorcerer') || classNameLower.includes('wizard')) return 'd6';
    return 'd8'; // Default
  }

  private extractRace(text: string, character: Character): void {
    // Try OCR format like "Femalehuman" or "Human"
    const ocrRaceMatch = text.match(/(?:male|female)?([a-z]+human|[a-z]+elf|[a-z]+dwarf|[a-z]+halfling|[a-z]+gnome|[a-z]+tiefling|[a-z]+dragonborn|[a-z]+half-orc)/i);
    if (ocrRaceMatch) {
      let raceName = ocrRaceMatch[1];
      // Clean up - remove gender prefix if present
      raceName = raceName.replace(/^(male|female)/i, '');
      character.race.name = raceName.charAt(0).toUpperCase() + raceName.slice(1).toLowerCase();
      return;
    }
    
    const raceMatch = findValueAfterLabel(text, 'race');
    if (raceMatch) {
      character.race.name = raceMatch.split(/\s+/)[0]; // Take first word
    }
  }

  private extractCombatStats(text: string, character: Character): void {
    // Extract HP
    const hpMatch = findValueAfterLabel(text, 'hit points|hp');
    if (hpMatch) {
      const hp = extractHP(hpMatch);
      if (hp) {
        character.combat.hitPoints.current = hp.current;
        character.combat.hitPoints.max = hp.max;
      }
    }
    
    // Extract AC
    const acMatch = findValueAfterLabel(text, 'armor class|ac');
    if (acMatch) {
      const ac = extractNumber(acMatch);
      if (ac) {
        character.combat.armorClass.total = ac;
      }
    }
    
    // Extract speed
    const speedMatch = findValueAfterLabel(text, 'speed');
    if (speedMatch) {
      const speed = extractNumber(speedMatch);
      if (speed) {
        character.combat.speed.total = speed;
        character.combat.speed.base = speed;
      }
    }
  }

  private extractSkills(text: string, character: Character): void {
    // This is a simplified extraction - would need more sophisticated parsing
    // for actual skill proficiency detection
    const skillNames = Object.keys(character.skills);
    
    for (const skillName of skillNames) {
      // Try to find skill in text
      const skillLine = text.split('\n').find(line => 
        line.toLowerCase().includes(skillName.toLowerCase())
      );
      
      if (skillLine) {
        // Check for proficiency indicator
        if (skillLine.match(/[✓x•1]/i)) {
          character.skills[skillName].proficient = true;
        }
        
        // Try to extract modifier
        const modifierMatch = skillLine.match(/([+-]?\d+)/);
        if (modifierMatch) {
          character.skills[skillName].modifier = parseInt(modifierMatch[1], 10);
          character.skills[skillName].passive = 10 + character.skills[skillName].modifier;
        }
      }
    }
  }
}
