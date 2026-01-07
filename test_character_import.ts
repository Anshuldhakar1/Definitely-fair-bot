/**
 * Test script to import a character from DiceCloud
 * Tests the full import pipeline: API fetch -> conversion -> display
 */

import { fetchDiceCloudCharacter, extractCharacterIdFromUrl } from './src/core/dicecloudClient';
import { convertDiceCloudToCharacter } from './src/core/dicecloudConverter';

async function testCharacterImport() {
  const testUrl = 'https://dicecloud.com/character/2LzuGyXTxWc4vahjH/Schlep';
  
  console.log('Testing DiceCloud Character Import');
  console.log('='.repeat(80));
  console.log(`URL: ${testUrl}\n`);
  
  try {
    // Step 1: Extract character ID
    console.log('1. Extracting character ID from URL...');
    const characterId = extractCharacterIdFromUrl(testUrl);
    console.log(`   ✓ Character ID: ${characterId}\n`);
    
    // Step 2: Fetch from API
    console.log('2. Fetching character data from DiceCloud API...');
    const startTime = Date.now();
    const dicecloudData = await fetchDiceCloudCharacter(characterId);
    const fetchTime = Date.now() - startTime;
    console.log(`   ✓ Fetched in ${fetchTime}ms`);
    console.log(`   - Name: ${dicecloudData.name}`);
    console.log(`   - ID: ${dicecloudData._id}`);
    console.log(`   - User ID: ${dicecloudData.userId || 'N/A'}`);
    console.log(`   - Level: ${dicecloudData.level || 'N/A'}`);
    console.log(`   - Has creatureProperties: ${Array.isArray(dicecloudData.creatureProperties) ? `Yes (${dicecloudData.creatureProperties.length} items)` : 'No'}\n`);
    
    // Step 3: Convert to our format
    console.log('3. Converting to bot character format...');
    const convertedCharacter = convertDiceCloudToCharacter(dicecloudData, 'test-user-id');
    console.log(`   ✓ Conversion complete\n`);
    
    // Step 4: Display converted character info
    console.log('4. Converted Character Data:');
    console.log('   Basic Info:');
    console.log(`   - Name: ${convertedCharacter.basicInfo.name}`);
    console.log(`   - Level: ${convertedCharacter.basicInfo.level}`);
    console.log(`   - XP: ${convertedCharacter.basicInfo.experiencePoints}`);
    console.log(`   - Alignment: ${convertedCharacter.basicInfo.alignment || 'N/A'}`);
    console.log(`   - Background: ${convertedCharacter.basicInfo.background || 'N/A'}`);
    
    console.log('\n   Race:');
    console.log(`   - Name: ${convertedCharacter.race.name || 'N/A'}`);
    console.log(`   - Traits: ${convertedCharacter.race.traits.length} trait(s)`);
    
    console.log('\n   Classes:');
    if (convertedCharacter.classes.length > 0) {
      convertedCharacter.classes.forEach((cls, idx) => {
        console.log(`   - ${idx + 1}. ${cls.name} (Level ${cls.level})`);
      });
    } else {
      console.log('   - No classes found');
    }
    
    console.log('\n   Ability Scores:');
    const abilities = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
    abilities.forEach(ability => {
      const score = convertedCharacter.abilityScores[ability];
      console.log(`   - ${ability}: ${score.base} (mod: ${score.modifier})`);
    });
    
    console.log('\n   Combat:');
    console.log(`   - HP: ${convertedCharacter.combat.hitPoints.current}/${convertedCharacter.combat.hitPoints.max}`);
    console.log(`   - AC: ${convertedCharacter.combat.armorClass.total}`);
    console.log(`   - Speed: ${convertedCharacter.combat.speed.total} ft`);
    
    console.log('\n   Skills:');
    const proficientSkills = Object.entries(convertedCharacter.skills)
      .filter(([_, skill]) => skill.proficient)
      .map(([name, _]) => name);
    console.log(`   - Proficient: ${proficientSkills.length > 0 ? proficientSkills.join(', ') : 'None'}`);
    
    // Step 5: Save character
    console.log('\n5. Saving character...');
    const { saveCharacter } = await import('./src/core/characterStorage');
    await saveCharacter(convertedCharacter);
    console.log(`   ✓ Character saved as: ${convertedCharacter.basicInfo.name.toLowerCase().replace(/[^a-z0-9]/gi, '_')}.json`);
    
    console.log('\n✓ Character import test completed successfully!');
    console.log('\nThe character data has been successfully fetched, converted, and saved.');
    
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

testCharacterImport();
