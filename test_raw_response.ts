/**
 * Test script to output raw DiceCloud API response
 * This will help understand the data structure
 */

import { getAuthHeader } from './src/core/dicecloudAuth';
import { extractCharacterIdFromUrl } from './src/core/dicecloudClient';

async function testRawResponse() {
  const testUrl = 'https://dicecloud.com/character/qwZXT9Gw25ge6LvrC/Galahad';
  const DICECLOUD_API_BASE = 'https://beta.dicecloud.com/api';
  
  console.log('Fetching Raw DiceCloud API Response');
  console.log('='.repeat(80));
  console.log(`URL: ${testUrl}\n`);
  
  try {
    // Extract character ID
    const characterId = extractCharacterIdFromUrl(testUrl);
    console.log(`Character ID: ${characterId}\n`);
    
    // Get auth header
    const authHeader = await getAuthHeader();
    const apiUrl = `${DICECLOUD_API_BASE}/creature/${characterId}`;
    
    console.log(`API Endpoint: ${apiUrl}\n`);
    console.log('Making API request...\n');
    
    // Make the API request
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
      },
    });
    
    console.log(`Response Status: ${response.status} ${response.statusText}\n`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error Response:');
      console.error(errorText);
      process.exit(1);
    }
    
    // Get the raw response
    const rawResponse = await response.json();
    
    // Output the full response as formatted JSON
    console.log('='.repeat(80));
    console.log('RAW API RESPONSE:');
    console.log('='.repeat(80));
    console.log(JSON.stringify(rawResponse, null, 2));
    console.log('='.repeat(80));
    
    // Also output some summary info
    console.log('\nResponse Summary:');
    console.log(`- Has 'creatures' array: ${Array.isArray(rawResponse.creatures)}`);
    if (Array.isArray(rawResponse.creatures)) {
      console.log(`- Creatures count: ${rawResponse.creatures.length}`);
      if (rawResponse.creatures.length > 0) {
        console.log(`- First creature keys: ${Object.keys(rawResponse.creatures[0]).join(', ')}`);
      }
    }
    console.log(`- Has 'creatureProperties' array: ${Array.isArray(rawResponse.creatureProperties)}`);
    if (Array.isArray(rawResponse.creatureProperties)) {
      console.log(`- CreatureProperties count: ${rawResponse.creatureProperties.length}`);
      if (rawResponse.creatureProperties.length > 0) {
        console.log(`- First property keys: ${Object.keys(rawResponse.creatureProperties[0]).join(', ')}`);
        console.log(`- First property type: ${rawResponse.creatureProperties[0].type || 'N/A'}`);
        console.log(`- First property name: ${rawResponse.creatureProperties[0].name || 'N/A'}`);
      }
    }
    
    // Save to file for easier inspection
    const fs = await import('fs/promises');
    const outputFile = 'dicecloud_raw_response.json';
    await fs.writeFile(outputFile, JSON.stringify(rawResponse, null, 2), 'utf-8');
    console.log(`\n✓ Full response saved to: ${outputFile}`);
    
  } catch (error) {
    console.error('\n✗ Error:');
    console.error(error instanceof Error ? error.message : String(error));
    if (error instanceof Error && error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

testRawResponse();
