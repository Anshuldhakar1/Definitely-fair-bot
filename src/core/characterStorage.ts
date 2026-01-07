import fs from 'fs/promises';
import path from 'path';
import type { Character } from '../types/characterTypes';

const CHARACTERS_DIR = path.join(process.cwd(), 'data', 'characters');

/**
 * Ensure characters directory exists
 */
async function ensureCharactersDir(): Promise<void> {
  try {
    await fs.mkdir(CHARACTERS_DIR, { recursive: true });
  } catch (error) {
    throw new Error(`Failed to create characters directory: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get character file path for a character name
 */
function getCharacterFilePath(characterName: string): string {
  // Sanitize character name for filename
  const sanitizedName = characterName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return path.join(CHARACTERS_DIR, `${sanitizedName}.json`);
}

/**
 * Save character to file
 */
export async function saveCharacter(character: Character): Promise<void> {
  await ensureCharactersDir();
  
  const filePath = getCharacterFilePath(character.metadata.characterName || character.basicInfo.name);
  
  try {
    const jsonData = JSON.stringify(character, null, 2);
    await fs.writeFile(filePath, jsonData, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to save character: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Load character from file
 */
export async function loadCharacter(characterName: string): Promise<Character | null> {
  const filePath = getCharacterFilePath(characterName);
  
  try {
    const jsonData = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(jsonData) as Character;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null; // File doesn't exist
    }
    throw new Error(`Failed to load character: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * List all characters
 */
export async function listCharacters(): Promise<string[]> {
  await ensureCharactersDir();
  
  try {
    const files = await fs.readdir(CHARACTERS_DIR);
    const characterFiles = files.filter(file => file.endsWith('.json'));
    
    return characterFiles.map(file => {
      // Extract character name from filename: charactername.json -> charactername
      return file.replace('.json', '').replace(/_/g, ' ');
    });
  } catch (error) {
    throw new Error(`Failed to list characters: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete character file
 */
export async function deleteCharacter(characterName: string): Promise<boolean> {
  const filePath = getCharacterFilePath(characterName);
  
  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return false; // File doesn't exist
    }
    throw new Error(`Failed to delete character: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
