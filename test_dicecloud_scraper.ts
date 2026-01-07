/**
 * Test script for DiceCloud web scraper
 * Run with: bun run test_dicecloud_scraper.ts
 */

import { fetchDiceCloudCharacter, extractCharacterIdFromUrl } from './src/core/dicecloudClient';

async function testScraper() {
  console.log('Starting test...');
  const testUrl = 'https://dicecloud.com/character/qwZXT9Gw25ge6LvrC/Galahad';
  
  console.log('Testing DiceCloud scraper with URL:', testUrl);
  console.log('='.repeat(80));
  
  try {
    // Test URL extraction
    console.log('\n1. Extracting character ID from URL...');
    const characterId = extractCharacterIdFromUrl(testUrl);
    console.log(`   Character ID: ${characterId}`);
    
    // Test scraping
    console.log('\n2. Fetching character data (this may take 10-30 seconds)...');
    const startTime = Date.now();
    const characterData = await fetchDiceCloudCharacter(characterId);
    const endTime = Date.now();
    
    console.log(`   Success! (took ${endTime - startTime}ms)`);
    console.log('\n3. Character data:');
    console.log(JSON.stringify(characterData, null, 2));
    
    // Verify required fields
    console.log('\n4. Verifying required fields...');
    if (characterData._id) {
      console.log(`   ✓ _id: ${characterData._id}`);
    } else {
      console.log('   ✗ Missing _id');
    }
    
    if (characterData.name) {
      console.log(`   ✓ name: ${characterData.name}`);
    } else {
      console.log('   ✗ Missing name');
    }
    
    if (characterData.userId) {
      console.log(`   ✓ userId: ${characterData.userId}`);
    } else {
      console.log('   ✗ Missing userId');
    }
    
    console.log('\n✓ Test completed successfully!');
    
  } catch (error) {
    console.error('\n✗ Test failed:');
    console.error(error instanceof Error ? error.message : String(error));
    if (error instanceof Error && error.stack) {
      console.error('\nStack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

testScraper();
