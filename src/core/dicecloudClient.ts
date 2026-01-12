/**
 * DiceCloud API Client
 * Fetches character data from DiceCloud using authenticated API calls
 */

import fs from 'fs/promises';
import path from 'path';
import { getAuthHeader } from './dicecloudAuth';

const LOG_DIR = path.join(process.cwd(), 'data', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'dicecloud_responses.log');
const DICECLOUD_API_BASE = 'https://beta.dicecloud.com/api';

export interface DiceCloudCharacter {
    _id: string;
    name: string;
    userId: string;
    [key: string]: any; // DiceCloud has many fields, we'll handle them in the converter
}

interface DiceCloudRawCreature {
    _id: string;
    name: string;
    owner?: string;
    userId?: string;
    denormalizedStats?: {
        milestoneLevels?: number;
        xp?: number;
    };
    level?: number;
    xp?: number;
    [key: string]: any;
}

interface DiceCloudResponse {
    creatures: DiceCloudRawCreature[];
    creatureProperties: Record<string, any>[];
    creatureVariables: Record<string, any>[];       
}

/**
 * Logs API attempts and results to a file
 */
async function logApiAttempt(characterId: string, logData: any): Promise<void> {
    try {
        // Ensure log directory exists
        await fs.mkdir(LOG_DIR, { recursive: true });
        
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            characterId,
            ...logData,
        };
        
        const logLine = JSON.stringify(logEntry, null, 2) + '\n' + '='.repeat(80) + '\n\n';
        
        // Append to log file
        await fs.appendFile(LOG_FILE, logLine, 'utf-8');
    } catch (error) {
        // Don't throw - logging failures shouldn't break the main functionality
        console.error('Failed to log DiceCloud API attempt:', error);
    }
}

/**
 * Fetches a character from DiceCloud by character ID using authenticated API calls
 * @param characterId - The DiceCloud character ID (from URL like dicecloud.com/character/ID)
 * @returns Character data from DiceCloud
 */
export async function fetchDiceCloudCharacter(characterId: string): Promise<DiceCloudCharacter> {
    return await fetchDiceCloudCharacterFromAPI(characterId);
}

/**
 * Fetches character data from DiceCloud API using authenticated requests
 * @param characterId - The DiceCloud character ID
 * @param retryOnAuthError - Internal flag to prevent infinite retry loops
 * @returns Character data from DiceCloud
 */
async function fetchDiceCloudCharacterFromAPI(
    characterId: string,
    retryOnAuthError: boolean = true
): Promise<DiceCloudCharacter> {
    const apiUrl = `${DICECLOUD_API_BASE}/creature/${characterId}`;
  
    try {
        // Get authentication header (will auto-login if needed)
        const authHeader = await getAuthHeader();
        
        // Log API request
        await logApiAttempt(characterId, {
            method: 'API Request',
            url: apiUrl,
            note: 'Making authenticated API request'
        });
    
        // Make the API request
        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Authorization': authHeader,
            },
        });
    
        // Handle different response status codes
        if (response.status === 200) {
            const apiResponse = await response.json() as DiceCloudResponse;

            // DiceCloud API returns: { creatures: [...], creatureProperties: [...] }
            // We need to extract the character from the creatures array
            if (!apiResponse.creatures || !Array.isArray(apiResponse.creatures) || apiResponse.creatures.length === 0) {
                await logApiAttempt(characterId, {
                    method: 'API Request',
                    status: response.status,
                    error: 'Invalid response format - creatures array is missing or empty',
                    response: apiResponse
                });
                throw new Error(`Invalid character data received from DiceCloud API. The response does not contain a creatures array.`);
            }
            
            // Find the character with matching ID (should be first, but check to be safe)
            const characterData = apiResponse.creatures.find((creature) => creature._id === characterId);
            
            if (!characterData) {
                await logApiAttempt(characterId, {
                    method: 'API Request',
                    status: response.status,
                    error: 'Character not found in creatures array',
                    response: apiResponse
                });
                throw new Error(`Character with ID "${characterId}" not found in API response.`);
            }
            
            // Validate required fields
            if (!characterData._id || !characterData.name) {
                await logApiAttempt(characterId, {
                    method: 'API Request',
                    status: response.status,
                    error: 'Invalid response format - missing required fields',
                    response: characterData
                });
                throw new Error(`Invalid character data received from DiceCloud API. The response is missing required fields.`);
            }
            
            // Map DiceCloud API fields to expected structure
            // The API returns 'owner' but converter expects 'userId'
            // The API returns level in denormalizedStats.milestoneLevels
            const characterWithProperties: DiceCloudCharacter = {
                ...characterData,
                userId: characterData.owner || characterData.userId || '',
                level: characterData.denormalizedStats?.milestoneLevels || characterData.level,
                xp: characterData.denormalizedStats?.xp || characterData.xp,
                creatureProperties: apiResponse.creatureProperties || [],
                creatureVariables: apiResponse.creatureVariables || []
            };
            
            // Log success
            await logApiAttempt(characterId, {
                method: 'API Request',
                status: response.status,
                note: 'Successfully fetched character data',
                characterName: characterData.name
            });
            
            return characterWithProperties;

        } else if (response.status === 401) {

            // Unauthorized - token may have expired
            await logApiAttempt(characterId, {
                method: 'API Request',
                status: response.status,
                error: 'Unauthorized - token may be expired',
                note: retryOnAuthError ? 'Attempting to refresh token and retry' : 'Token refresh already attempted'
            });
            
            if (retryOnAuthError) {
                // Force token refresh and retry once
                const newAuthHeader = await getAuthHeader(true);
                return await fetchDiceCloudCharacterFromAPI(characterId, false);
            } else {
                const errorText = await response.text().catch(() => 'Unauthorized');
                throw new Error(
                    `Authentication failed. Please check your DiceCloud credentials. ` +
                    `The character ID "${characterId}" may require authentication or your token may be invalid.`
                );
            }

        } else if (response.status === 403) {

            // Forbidden - character is private or user lacks permission
            await logApiAttempt(characterId, {
                method: 'API Request',
                status: response.status,
                error: 'Forbidden - character is private or user lacks permission'
            });
            throw new Error(
                `Access denied. The character ID "${characterId}" is private or you don't have permission to view it.`
            );

        } else if (response.status === 404) {

            // Not found - character doesn't exist
            await logApiAttempt(characterId, {
                method: 'API Request',
                status: response.status,
                error: 'Character not found'
            });
            throw new Error(
                `Character not found. The character ID "${characterId}" does not exist.`
            );

        } else {

            // Other error status
            const errorText = await response.text().catch(() => 'Unknown error');
            await logApiAttempt(characterId, {
                method: 'API Request',
                status: response.status,
                error: `API error: ${errorText}`
            });
            throw new Error(
                `Failed to fetch character from DiceCloud API. Status: ${response.status} ${response.statusText}. ${errorText}`
            );
        }
    } catch (error) {
        // Handle network errors and other exceptions
        if (error instanceof Error) {
            // If it's already our formatted error, re-throw it
            if (error.message.includes('Character not found') || 
                error.message.includes('Access denied') || 
                error.message.includes('Authentication failed') ||
                error.message.includes('Invalid character data')) {
                    throw error;
            }
            
            // Network or other errors
            await logApiAttempt(characterId, {
                method: 'API Request',
                error: error.message,
                errorType: error.name
            });
            throw new Error(
                `Failed to fetch character from DiceCloud API: ${error.message}. ` +
                `Please check your internet connection and try again.`
            );
        }
        
        // Unknown error type
        await logApiAttempt(characterId, {
            method: 'API Request',
            error: 'Unknown error occurred',
            errorData: String(error)
        });
        throw new Error(`Failed to fetch character from DiceCloud API: Unknown error occurred.`);
    }
}

/**
 * Extracts character ID from a DiceCloud URL
 * @param url - DiceCloud character URL (e.g., https://dicecloud.com/character/qwZXT9Gw25ge6LvrC)
 * @returns Character ID
 */
export function extractCharacterIdFromUrl(url: string): string {
    try {

        if (url.startsWith('https://dicecloud.com/character/')) {
            const pathParts = url.split('/').filter(part => part.length > 0);
            if (pathParts.length >= 2 && pathParts[1]) {
                return pathParts[1];
            }
        }

        // this means the user entered an ID
        if(url.length === 17) {
            return url;
        }

        throw new Error('Invalid DiceCloud URL format');

    } catch (error) {
        throw new Error(`Invalid DiceCloud URL or character ID "${url}"`);
    }
}
