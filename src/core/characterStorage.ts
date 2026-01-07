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
 * Get character file path for a user and character name
 */
function getCharacterFilePath(userId: string, characterName: string): string {
  // Sanitize character name for filename
  const sanitizedName = characterName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return path.join(CHARACTERS_DIR, `${userId}_${sanitizedName}.json`);
}

/**
 * Save character to file
 */
export async function saveCharacter(character: Character): Promise<void> {
  await ensureCharactersDir();
  
  const filePath = getCharacterFilePath(character.metadata.userId, character.metadata.characterName);
  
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
export async function loadCharacter(userId: string, characterName: string): Promise<Character | null> {
  const filePath = getCharacterFilePath(userId, characterName);
  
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
 * List all characters for a user
 */
export async function listCharacters(userId: string): Promise<string[]> {
  await ensureCharactersDir();
  
  try {
    const files = await fs.readdir(CHARACTERS_DIR);
    const userFiles = files.filter(file => file.startsWith(`${userId}_`) && file.endsWith('.json'));
    
    return userFiles.map(file => {
      // Extract character name from filename: userId_charactername.json -> charactername
      const match = file.match(/^.+?_(.+)\.json$/);
      return match ? match[1].replace(/_/g, ' ') : file.replace('.json', '');
    });
  } catch (error) {
    throw new Error(`Failed to list characters: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete character file
 */
export async function deleteCharacter(userId: string, characterName: string): Promise<boolean> {
  const filePath = getCharacterFilePath(userId, characterName);
  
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
