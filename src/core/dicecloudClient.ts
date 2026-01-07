/**
 * DiceCloud API Client
 * Fetches character data from DiceCloud API
 */

import fs from 'fs/promises';
import path from 'path';

// DiceCloud API endpoints - trying multiple possible endpoints
const DICECLOUD_GRAPHQL_ENDPOINT = 'https://dicecloud.com/graphql';
const DICECLOUD_API_BASE = 'https://dicecloud.com/api/v2';
const DICECLOUD_METEOR_DDP = 'https://dicecloud.com/websocket'; // Meteor DDP endpoint
const LOG_DIR = path.join(process.cwd(), 'data', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'dicecloud_responses.log');

export interface DiceCloudCharacter {
  _id: string;
  name: string;
  userId: string;
  [key: string]: any; // DiceCloud has many fields, we'll handle them in the converter
}

/**
 * Logs the raw API response to a file
 */
async function logApiResponse(characterId: string, responseData: any, statusCode: number): Promise<void> {
  try {
    // Ensure log directory exists
    await fs.mkdir(LOG_DIR, { recursive: true });
    
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      characterId,
      statusCode,
      response: responseData,
    };
    
    const logLine = JSON.stringify(logEntry, null, 2) + '\n' + '='.repeat(80) + '\n\n';
    
    // Append to log file
    await fs.appendFile(LOG_FILE, logLine, 'utf-8');
  } catch (error) {
    // Don't throw - logging failures shouldn't break the main functionality
    console.error('Failed to log DiceCloud API response:', error);
  }
}

/**
 * Fetches a character from DiceCloud by character ID
 * Tries multiple endpoints since DiceCloud may not have a public REST API
 * @param characterId - The DiceCloud character ID (from URL like dicecloud.com/character/ID)
 * @returns Character data from DiceCloud API
 */
export async function fetchDiceCloudCharacter(characterId: string): Promise<DiceCloudCharacter> {
  // Try multiple possible API endpoints
  const endpoints = [
    // Try GraphQL endpoint
    {
      name: 'GraphQL',
      url: DICECLOUD_GRAPHQL_ENDPOINT,
      method: 'POST' as const,
      body: JSON.stringify({
        query: `query { character(_id: "${characterId}") { _id name userId } }`
      }),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      }
    },
    // Try REST API v2
    {
      name: 'REST v2',
      url: `${DICECLOUD_API_BASE}/characters/${characterId}`,
      method: 'GET' as const,
      headers: {
        'Accept': 'application/json',
      }
    },
    // Try REST API v1
    {
      name: 'REST v1',
      url: `https://dicecloud.com/api/v1/characters/${characterId}`,
      method: 'GET' as const,
      headers: {
        'Accept': 'application/json',
      }
    },
    // Try direct API endpoint
    {
      name: 'Direct API',
      url: `https://dicecloud.com/api/characters/${characterId}`,
      method: 'GET' as const,
      headers: {
        'Accept': 'application/json',
      }
    },
  ];

  // Try each endpoint
  for (const endpoint of endpoints) {
    try {
      const fetchOptions: RequestInit = {
        method: endpoint.method,
        headers: endpoint.headers,
      };
      
      if (endpoint.body) {
        fetchOptions.body = endpoint.body;
      }

      const response = await fetch(endpoint.url, fetchOptions);
      const responseText = await response.text();
      
      // Check if response is HTML (means we hit the web page, not API)
      if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
        await logApiResponse(characterId, { 
          endpoint: endpoint.name,
          url: endpoint.url,
          note: 'Received HTML instead of JSON - endpoint may not exist',
          responsePreview: responseText.substring(0, 200)
        }, response.status);
        continue; // Try next endpoint
      }

      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        await logApiResponse(characterId, { 
          endpoint: endpoint.name,
          url: endpoint.url,
          rawText: responseText.substring(0, 1000), 
          parseError: String(parseError) 
        }, response.status);
        continue; // Try next endpoint
      }

      // Log successful response
      await logApiResponse(characterId, { 
        endpoint: endpoint.name,
        url: endpoint.url,
        data 
      }, response.status);

      if (!response.ok) {
        if (response.status === 404) {
          continue; // Try next endpoint
        }
        throw new Error(`DiceCloud API error: ${response.status} ${response.statusText}`);
      }

      // Handle GraphQL response
      if (data.data && data.data.character) {
        return data.data.character;
      }

      // Handle REST response - check if it looks like character data
      if (data._id || data.name || (data.character && (data.character._id || data.character.name))) {
        return data.character || data;
      }

      // If we got JSON but it's not a character, log and continue
      await logApiResponse(characterId, { 
        endpoint: endpoint.name,
        url: endpoint.url,
        note: 'Received JSON but not character data',
        data 
      }, response.status);
      
    } catch (error) {
      // Log error and try next endpoint
      await logApiResponse(characterId, { 
        endpoint: endpoint.name,
        url: endpoint.url,
        error: error instanceof Error ? error.message : String(error)
      }, 0);
      continue;
    }
  }

  // Last resort: Use web scraper to extract data from the character page
  return await scrapeDiceCloudCharacter(characterId);
}

/**
 * Web scraper to extract character data from DiceCloud page
 * Uses Puppeteer to handle JavaScript-rendered content
 */
async function scrapeDiceCloudCharacter(characterId: string): Promise<DiceCloudCharacter> {
  let puppeteer: any;
  try {
    // Dynamic import to avoid loading puppeteer if not needed
    puppeteer = await import('puppeteer');
  } catch (error) {
    await logApiResponse(characterId, { 
      method: 'Web scraper',
      error: 'Puppeteer not installed. Run: npm install puppeteer',
      installHint: 'npm install puppeteer'
    }, 0);
    throw new Error('Web scraper requires Puppeteer. Please install it: npm install puppeteer');
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    const pageUrl = `https://dicecloud.com/character/${characterId}`;
    
    // Set a reasonable timeout
    page.setDefaultTimeout(30000);
    
    // Navigate to the page
    await page.goto(pageUrl, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });

    // Wait for the page to load (Meteor/React apps need time to render)
    await page.waitForTimeout(3000);

    // Try multiple methods to extract character data
    const characterData = await page.evaluate((charId) => {
      // Method 1: Check window variables (common in Meteor/React apps)
      const windowAny = window as any;
      
      // Check for various possible window variables
      const possibleVars = [
        '__INITIAL_STATE__',
        '__PRELOADED_STATE__',
        '__APOLLO_STATE__',
        'character',
        'characterData',
        '__CHARACTER__',
        'Meteor',
        '__meteor_runtime_config__'
      ];

      for (const varName of possibleVars) {
        if (windowAny[varName]) {
          try {
            const data = windowAny[varName];
            // If it's a string, try to parse it
            const parsed = typeof data === 'string' ? JSON.parse(data) : data;
            
            // Look for character data in the parsed object
            if (parsed && (parsed._id === charId || parsed.character?._id === charId || parsed.characters?.[charId])) {
              return parsed.character || parsed.characters?.[charId] || parsed;
            }
            
            // Check nested structures
            if (parsed && typeof parsed === 'object') {
              const findCharacter = (obj: any): any => {
                if (!obj || typeof obj !== 'object') return null;
                if (obj._id === charId) return obj;
                for (const key in obj) {
                  if (obj[key] && typeof obj[key] === 'object') {
                    const found = findCharacter(obj[key]);
                    if (found) return found;
                  }
                }
                return null;
              };
              
              const found = findCharacter(parsed);
              if (found) return found;
            }
          } catch (e) {
            // Continue to next variable
            continue;
          }
        }
      }

      // Method 2: Check for data in script tags
      const scripts = document.querySelectorAll('script');
      for (const script of Array.from(scripts)) {
        const content = script.textContent || script.innerHTML;
        if (content && content.includes(charId)) {
          // Try to find JSON in the script
          const jsonMatch = content.match(/({[^{}]*"_id"[^{}]*"name"[^{}]*})/);
          if (jsonMatch) {
            try {
              const data = JSON.parse(jsonMatch[1]);
              if (data._id === charId) return data;
            } catch (e) {
              // Continue
            }
          }
        }
      }

      // Method 3: Check for data attributes
      const dataElements = document.querySelectorAll('[data-character], [data-id]');
      for (const elem of Array.from(dataElements)) {
        const dataChar = (elem as HTMLElement).dataset.character;
        const dataId = (elem as HTMLElement).dataset.id;
        if (dataChar && dataChar.includes(charId)) {
          try {
            const data = JSON.parse(dataChar);
            if (data._id === charId) return data;
          } catch (e) {
            // Continue
          }
        }
        if (dataId === charId) {
          // Try to get data from parent or sibling elements
          const parent = elem.parentElement;
          if (parent) {
            const jsonData = parent.getAttribute('data-json') || parent.getAttribute('data-character');
            if (jsonData) {
              try {
                const data = JSON.parse(jsonData);
                if (data._id === charId) return data;
              } catch (e) {
                // Continue
              }
            }
          }
        }
      }

      // Method 4: Check for React/Meteor component state
      // This is a fallback - try to find any JSON-like structure with the character ID
      const bodyText = document.body.innerText || document.body.textContent || '';
      if (bodyText.includes(charId)) {
        // Look for JSON structures in the page
        const jsonPattern = new RegExp(`({[^{}]*"_id"\\s*:\\s*"${charId}"[^{}]*})`, 'g');
        const matches = bodyText.match(jsonPattern);
        if (matches) {
          for (const match of matches) {
            try {
              const data = JSON.parse(match);
              if (data._id === charId) return data;
            } catch (e) {
              // Continue
            }
          }
        }
      }

      return null;
    }, characterId);

    // Get page HTML for logging
    const html = await page.content();

    if (characterData) {
      await logApiResponse(characterId, { 
        method: 'Web scraper (Puppeteer)',
        note: 'Successfully extracted character data from page',
        data: characterData
      }, 200);
      return characterData;
    }

    // If no data found, log the page content for debugging
    await logApiResponse(characterId, { 
      method: 'Web scraper (Puppeteer)',
      note: 'Could not extract character data from page',
      pageTitle: await page.title(),
      url: pageUrl,
      htmlPreview: html.substring(0, 1000)
    }, 200);

    throw new Error(`Could not extract character data from DiceCloud page. The character may be private or the page structure has changed.`);

  } finally {
    await browser.close();
  }

  // If all methods failed, throw error with helpful message
  throw new Error(
    `Failed to fetch character from DiceCloud. ` +
    `DiceCloud does not appear to have a publicly accessible API endpoint. ` +
    `The character ID "${characterId}" may be valid, but the API requires authentication or doesn't exist. ` +
    `Please check the log file at ${LOG_FILE} for details on attempted endpoints. ` +
    `You may need to export the character manually from DiceCloud and use the PDF or JSON import instead.`
  );
}

/**
 * Extracts character ID from a DiceCloud URL
 * @param url - DiceCloud character URL (e.g., https://dicecloud.com/character/qwZXT9Gw25ge6LvrC)
 * @returns Character ID
 */
export function extractCharacterIdFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    
    // Handle different URL formats:
    // - dicecloud.com/character/ID
    // - dicecloud.com/character/ID/...
    const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
    
    if (pathParts.length >= 2 && pathParts[0] === 'character') {
      return pathParts[1];
    }
    
    // If URL is just the ID
    if (pathParts.length === 1 && pathParts[0].length > 10) {
      return pathParts[0];
    }
    
    throw new Error('Invalid DiceCloud URL format');
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid URL')) {
      // If it's not a URL, assume it's just the character ID
      if (url.length > 10) {
        return url;
      }
    }
    throw new Error(`Invalid DiceCloud URL or character ID: ${url}`);
  }
}
