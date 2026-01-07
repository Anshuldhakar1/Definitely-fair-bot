/**
 * DiceCloud Web Scraper
 * Fetches character data from DiceCloud by scraping the character page
 */

import fs from 'fs/promises';
import path from 'path';

const LOG_DIR = path.join(process.cwd(), 'data', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'dicecloud_responses.log');

export interface DiceCloudCharacter {
  _id: string;
  name: string;
  userId: string;
  [key: string]: any; // DiceCloud has many fields, we'll handle them in the converter
}

/**
 * Logs scraping attempts and results to a file
 */
async function logScrapeAttempt(characterId: string, logData: any): Promise<void> {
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
    console.error('Failed to log DiceCloud scrape attempt:', error);
  }
}

/**
 * Fetches a character from DiceCloud by character ID using web scraping
 * @param characterId - The DiceCloud character ID (from URL like dicecloud.com/character/ID)
 * @returns Character data from DiceCloud
 */
export async function fetchDiceCloudCharacter(characterId: string): Promise<DiceCloudCharacter> {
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
    await logScrapeAttempt(characterId, { 
      method: 'Web scraper',
      error: 'Puppeteer not installed. Run: npm install puppeteer',
      installHint: 'npm install puppeteer'
    });
    throw new Error('Web scraper requires Puppeteer. Please install it: npm install puppeteer');
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu'
    ]
  });

  try {
    const page = await browser.newPage();
    const pageUrl = `https://dicecloud.com/character/${characterId}`;
    
    // Set a reasonable timeout
    page.setDefaultTimeout(30000);
    
    // Track network requests for character data
    const networkData: any[] = [];
    
    // Enable request interception to capture API calls and block unnecessary resources
    await page.setRequestInterception(true);
    page.on('request', (request: any) => {
      const resourceType = request.resourceType();
      const url = request.url();
      
      // Block unnecessary resources to improve performance
      if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
        request.abort();
        return;
      }
      
      // Allow all other requests
      request.continue();
    });
    
    // Intercept responses to capture character data from API calls
    page.on('response', async (response: any) => {
      const url = response.url();
      const contentType = response.headers()['content-type'] || '';
      
      // Check if this might be an API response with character data
      if (contentType.includes('application/json') || url.includes('/api/') || url.includes('/graphql')) {
        try {
          const text = await response.text();
          if (text && text.includes(characterId)) {
            try {
              const data = JSON.parse(text);
              networkData.push({ url, data });
            } catch (e) {
              // Not JSON, skip
            }
          }
        } catch (e) {
          // Failed to read response, skip
        }
      }
    });
    
    // Navigate to the page
    await page.goto(pageUrl, { 
      waitUntil: 'networkidle0',
      timeout: 60000 
    });

    // Wait for page to be interactive and data to load
    try {
      // Wait for common indicators that the page has loaded
      await Promise.race([
        page.waitForSelector('body', { timeout: 10000 }).catch(() => null),
        new Promise(resolve => setTimeout(resolve, 2000))
      ]);
    } catch (e) {
      // Continue even if selector wait fails
    }

    // Wait for Meteor/React apps to hydrate and load data (longer wait for dynamic content)
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Try to wait for any character-related elements or data to appear
    try {
      // Wait a bit more for any async data loading
      await page.waitForFunction(
        () => {
          const windowAny = window as any;
          return windowAny.Meteor || document.body.innerText.length > 100;
        },
        { timeout: 10000 }
      ).catch(() => null);
    } catch (e) {
      // Continue even if wait fails
    }
    
    // Get page info for logging
    const pageTitle = await page.title();
    const pageContent = await page.content();
    
    // Log page info for debugging
    await logScrapeAttempt(characterId, {
      method: 'Web scraper (Puppeteer)',
      note: 'Page loaded, attempting to extract character data',
      pageTitle,
      url: pageUrl
    });

    // Method 1: Check network responses first (fastest and most reliable)
    for (const networkItem of networkData) {
      try {
        const data = networkItem.data;
        // Look for character data in network response
        if (data && typeof data === 'object') {
          // Check if it's the character directly
          if (data._id === characterId && data.name) {
            await logScrapeAttempt(characterId, {
              method: 'Network interception',
              note: 'Successfully extracted character data from network request',
              sourceUrl: networkItem.url,
              data: data
            });
            return data;
          }
          
          // Check nested structures
          const findCharacter = (obj: any): any => {
            if (!obj || typeof obj !== 'object') return null;
            if (obj._id === characterId && obj.name) return obj;
            if (Array.isArray(obj)) {
              for (const item of obj) {
                const found = findCharacter(item);
                if (found) return found;
              }
            } else {
              for (const key in obj) {
                if (obj[key] && typeof obj[key] === 'object') {
                  const found = findCharacter(obj[key]);
                  if (found) return found;
                }
              }
            }
            return null;
          };
          
          const found = findCharacter(data);
          if (found) {
            await logScrapeAttempt(characterId, {
              method: 'Network interception',
              note: 'Successfully extracted character data from network request (nested)',
              sourceUrl: networkItem.url,
              data: found
            });
            return found;
          }
        }
      } catch (e) {
        // Continue to next network item
        continue;
      }
    }

    // Method 2: Extract from page using multiple strategies
    const characterData = await page.evaluate((charId) => {
      // Helper function to recursively search for character data
      const findCharacter = (obj: any, targetId: string): any => {
        if (!obj || typeof obj !== 'object') return null;
        if (obj._id === targetId && obj.name) return obj;
        if (Array.isArray(obj)) {
          for (const item of obj) {
            const found = findCharacter(item, targetId);
            if (found) return found;
          }
        } else {
          for (const key in obj) {
            if (obj[key] && typeof obj[key] === 'object') {
              const found = findCharacter(obj[key], targetId);
              if (found) return found;
            }
          }
        }
        return null;
      };

      const windowAny = window as any;
      
      // Strategy 1: Check window variables (Meteor, React state, etc.)
      const possibleVars = [
        '__INITIAL_STATE__',
        '__PRELOADED_STATE__',
        '__APOLLO_STATE__',
        '__NEXT_DATA__',
        'character',
        'characterData',
        '__CHARACTER__',
        'Meteor',
        '__meteor_runtime_config__',
        'appState',
        'initialState',
        'store'
      ];

      for (const varName of possibleVars) {
        if (windowAny[varName]) {
          try {
            const data = windowAny[varName];
            const parsed = typeof data === 'string' ? JSON.parse(data) : data;
            const found = findCharacter(parsed, charId);
            if (found) return { source: `window.${varName}`, data: found };
          } catch (e) {
            // Continue to next variable
            continue;
          }
        }
      }

      // Strategy 2: Check Meteor collections if available
      if (windowAny.Meteor) {
        try {
          // Check Meteor connection stores
          if (windowAny.Meteor.connection && windowAny.Meteor.connection._stores) {
            for (const storeKey in windowAny.Meteor.connection._stores) {
              const store = windowAny.Meteor.connection._stores[storeKey];
              if (store && store._docs && store._docs._map) {
                for (const docId in store._docs._map) {
                  const doc = store._docs._map[docId];
                  if (doc && doc._id === charId && doc.name) {
                    return { source: `Meteor.connection._stores.${storeKey}`, data: doc };
                  }
                }
              }
            }
          }
          
          // Check for Meteor collections directly
          if (windowAny.Meteor.Collection) {
            const collections = windowAny.Meteor.Collection._collections || {};
            for (const collName in collections) {
              const collection = collections[collName];
              if (collection && collection._collection) {
                const docs = collection._collection._docs._map || {};
                for (const docId in docs) {
                  const doc = docs[docId];
                  if (doc && doc._id === charId && doc.name) {
                    return { source: `Meteor.Collection.${collName}`, data: doc };
                  }
                }
              }
            }
          }
          
          // Try to find character in any Meteor reactive data
          const findInMeteor = (obj: any, depth = 0): any => {
            if (depth > 5) return null; // Prevent infinite recursion
            if (!obj || typeof obj !== 'object') return null;
            if (obj._id === charId && obj.name) return obj;
            for (const key in obj) {
              if (key.startsWith('_') && depth > 0) continue; // Skip internal Meteor properties at depth
              try {
                const found = findInMeteor(obj[key], depth + 1);
                if (found) return found;
              } catch (e) {
                // Skip circular references
              }
            }
            return null;
          };
          
          const meteorFound = findInMeteor(windowAny.Meteor);
          if (meteorFound) {
            return { source: 'Meteor (deep search)', data: meteorFound };
          }
        } catch (e) {
          // Continue
        }
      }

      // Strategy 3: Check script tags with JSON data
      const scripts = document.querySelectorAll('script[type="application/json"], script[id*="data"], script');
      for (const script of Array.from(scripts)) {
        const content = script.textContent || script.innerHTML;
        if (content && content.includes(charId) && content.includes('_id')) {
          // Try to find JSON objects containing the character ID
          try {
            // Look for JSON objects
            const jsonMatches = content.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g);
            if (jsonMatches) {
              for (const match of jsonMatches) {
                try {
                  const data = JSON.parse(match);
                  const found = findCharacter(data, charId);
                  if (found) return { source: 'script tag', data: found };
                } catch (e) {
                  // Continue
                }
              }
            }
          } catch (e) {
            // Continue
          }
        }
      }

      // Strategy 4: Check data attributes
      const dataElements = document.querySelectorAll('[data-character], [data-id], [data-json]');
      for (const elem of Array.from(dataElements)) {
        const htmlElem = elem as HTMLElement;
        const dataChar = htmlElem.dataset.character;
        const dataId = htmlElem.dataset.id;
        const dataJson = htmlElem.dataset.json;
        
        for (const dataStr of [dataChar, dataId, dataJson]) {
          if (dataStr && dataStr.includes(charId)) {
            try {
              const data = JSON.parse(dataStr);
              const found = findCharacter(data, charId);
              if (found) return { source: 'data attribute', data: found };
            } catch (e) {
              // Continue
            }
          }
        }
      }

      // Strategy 5: Check localStorage and sessionStorage
      try {
        for (const storage of [localStorage, sessionStorage]) {
          for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            if (key) {
              try {
                const value = storage.getItem(key);
                if (value && value.includes(charId)) {
                  const data = JSON.parse(value);
                  const found = findCharacter(data, charId);
                  if (found) return { source: `storage.${key}`, data: found };
                }
              } catch (e) {
                // Continue
              }
            }
          }
        }
      } catch (e) {
        // Storage access may be blocked, continue
      }

      return null;
    }, characterId);

    // Process extracted data
    if (characterData && characterData.data) {
      await logScrapeAttempt(characterId, {
        method: 'Web scraper (Puppeteer)',
        note: `Successfully extracted character data from page using ${characterData.source}`,
        extractionMethod: characterData.source,
        data: characterData.data
      });
      return characterData.data;
    }

    // Debug: Check what's actually available on the page
    const debugInfo = await page.evaluate(() => {
      const windowAny = window as any;
      const bodyText = document.body ? document.body.innerText : '';
      return {
        hasMeteor: !!windowAny.Meteor,
        meteorKeys: windowAny.Meteor ? Object.keys(windowAny.Meteor).slice(0, 20) : [],
        windowKeys: Object.keys(windowAny).filter(k => !k.startsWith('webkit') && !k.startsWith('chrome')).slice(0, 30),
        bodyTextLength: bodyText.length,
        bodyTextPreview: bodyText.substring(0, 200),
        scriptCount: document.querySelectorAll('script').length,
        hasCharacterNotFound: bodyText.toLowerCase().includes('character not found') || bodyText.toLowerCase().includes('does not exist') || bodyText.toLowerCase().includes('permission to view')
      };
    });
    
    // Check if the page indicates the character is not found or private
    if (debugInfo.hasCharacterNotFound) {
      await logScrapeAttempt(characterId, {
        method: 'Web scraper (Puppeteer)',
        note: 'Character not found or private (detected from page content)',
        pageTitle,
        url: pageUrl,
        debugInfo
      });
      throw new Error(`Character not found or is private. The character ID "${characterId}" either does not exist or you don't have permission to view it. Please ensure the character is publicly accessible.`);
    }

    // If no data found, log the page content for debugging
    const html = await page.content();
    await logScrapeAttempt(characterId, {
      method: 'Web scraper (Puppeteer)',
      note: 'Could not extract character data from page',
      pageTitle,
      url: pageUrl,
      networkDataCount: networkData.length,
      debugInfo,
      htmlPreview: html.substring(0, 2000)
    });

    throw new Error(
      `Could not extract character data from DiceCloud page. ` +
      `The character may be private, the page structure may have changed, or the character ID "${characterId}" may be invalid. ` +
      `Please check the log file at ${LOG_FILE} for details.`
    );

  } finally {
    await browser.close();
  }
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
