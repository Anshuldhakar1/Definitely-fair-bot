/**
 * Test script for DiceCloud API integration
 * Run with: bun run test_dicecloud_api.ts
 */

import { fetchDiceCloudCharacter, extractCharacterIdFromUrl } from './src/core/dicecloudClient';

async function testAPI() {
  console.log('Testing DiceCloud API integration...');
  console.log('='.repeat(80));
  
  // Test with a known character ID (you can replace this with a real one)
  const testCharacterId = 'qwZXT9Gw25ge6LvrC'; // Example from the old test
  
  try {
    console.log(`\n1. Fetching character data for ID: ${testCharacterId}`);
    console.log('   (This will use the authenticated API endpoint)');
    
    const startTime = Date.now();
    const characterData = await fetchDiceCloudCharacter(testCharacterId);
    const endTime = Date.now();
    
    console.log(`   ✓ Success! (took ${endTime - startTime}ms)`);
    console.log(`\n2. Character data received:`);
    console.log(`   - ID: ${characterData._id}`);
    console.log(`   - Name: ${characterData.name}`);
    console.log(`   - User ID: ${characterData.userId}`);
    
    console.log('\n✓ API integration test completed successfully!');
    console.log('\nThe implementation is ready to use in Discord!');
    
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

testAPI();
