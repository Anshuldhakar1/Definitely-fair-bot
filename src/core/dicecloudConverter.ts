/**
 * DiceCloud to Character Schema Converter
 * Converts DiceCloud API response to our character schema
 */

import type { Character } from '../types/characterTypes';
import type { DiceCloudCharacter } from './dicecloudClient';

/**
 * Creates a default/empty character structure
 */
function createDefaultCharacter(characterName: string = 'Unknown'): Character {
  const now = new Date().toISOString();
  
  // Create default skills structure
  const skillNames = [
    'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception',
    'History', 'Insight', 'Intimidation', 'Investigation', 'Medicine',
    'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion',
    'Sleight of Hand', 'Stealth', 'Survival'
  ];
  
  const skillAbilities: { [key: string]: string } = {
    'Acrobatics': 'DEX', 'Animal Handling': 'WIS', 'Arcana': 'INT', 'Athletics': 'STR',
    'Deception': 'CHA', 'History': 'INT', 'Insight': 'WIS', 'Intimidation': 'CHA',
    'Investigation': 'INT', 'Medicine': 'WIS', 'Nature': 'INT', 'Perception': 'WIS',
    'Performance': 'CHA', 'Persuasion': 'CHA', 'Religion': 'INT', 'Sleight of Hand': 'DEX',
    'Stealth': 'DEX', 'Survival': 'WIS'
  };
  
  const skills: Character['skills'] = {};
  for (const skillName of skillNames) {
    skills[skillName] = {
      ability: skillAbilities[skillName],
      proficient: false,
      expertise: false,
      modifier: 0,
      passive: 10
    };
  }
  
  return {
    metadata: {
      version: '1.0',
      created: now,
      lastModified: now,
      userId: '',
      characterName: characterName
    },
    basicInfo: {
      name: characterName,
      level: 1,
      experiencePoints: 0,
      alignment: '',
      background: ''
    },
    race: {
      name: '',
      traits: []
    },
    classes: [],
    abilityScores: {
      STR: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } },
      DEX: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } },
      CON: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } },
      INT: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } },
      WIS: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } },
      CHA: { base: 10, modifier: 0, savingThrow: { proficient: false, modifier: 0 } }
    },
    proficiencyBonus: 2,
    skills: skills,
    proficiencies: {
      armor: [],
      weapons: [],
      tools: [],
      languages: [],
      savingThrows: []
    },
    combat: {
      hitPoints: { current: 0, max: 0, temporary: 0 },
      hitDice: { total: 0, available: 0, type: 'd8' },
      armorClass: { base: 10, armor: 0, shield: 0, dexModifier: 0, misc: 0, total: 10 },
      initiative: { modifier: 0, total: 0 },
      speed: { base: 30, armor: 0, misc: 0, total: 30 },
      deathSaves: { successes: 0, failures: 0 },
      exhaustion: 0,
      conditions: []
    },
    features: [],
    spells: {
      slots: {},
      known: { cantrips: [] },
      prepared: {}
    },
    equipment: {
      currency: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
      weapons: [],
      armor: [],
      items: [],
      attunement: { slots: 3, used: 0, items: [] },
      carryingCapacity: { current: 0, max: 0, encumbered: false, heavilyEncumbered: false }
    },
    personality: {
      traits: [],
      ideals: [],
      bonds: [],
      flaws: []
    },
    inspiration: false,
    exhaustion: 0
  };
}

/**
 * Calculates ability modifier from score
 */
function calculateModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Converts DiceCloud character data to our character schema
 */
export function convertDiceCloudToCharacter(
  dicecloudData: DiceCloudCharacter,
  userId: string
): Character {
  const character = createDefaultCharacter(dicecloudData.name || 'Unknown');
  
  // Update metadata
  character.metadata.userId = userId;
  character.metadata.characterName = dicecloudData.name || 'Unknown';
  character.metadata.created = new Date().toISOString();
  character.metadata.lastModified = new Date().toISOString();
  
  // Basic Info
  if (dicecloudData.name) character.basicInfo.name = dicecloudData.name;
  if (dicecloudData.level !== undefined) character.basicInfo.level = dicecloudData.level;
  if (dicecloudData.xp !== undefined) character.basicInfo.experiencePoints = dicecloudData.xp;
  if (dicecloudData.alignment) character.basicInfo.alignment = dicecloudData.alignment;
  if (dicecloudData.background) character.basicInfo.background = dicecloudData.background;
  if (dicecloudData.age) character.basicInfo.age = dicecloudData.age;
  if (dicecloudData.height) character.basicInfo.height = dicecloudData.height;
  if (dicecloudData.weight) character.basicInfo.weight = dicecloudData.weight;
  if (dicecloudData.eyes) character.basicInfo.eyes = dicecloudData.eyes;
  if (dicecloudData.skin) character.basicInfo.skin = dicecloudData.skin;
  if (dicecloudData.hair) character.basicInfo.hair = dicecloudData.hair;
  
  // Race
  if (dicecloudData.race) {
    character.race.name = dicecloudData.race.name || dicecloudData.race;
    if (dicecloudData.race.subrace) {
      character.race.subrace = dicecloudData.race.subrace;
    }
    if (dicecloudData.race.traits && Array.isArray(dicecloudData.race.traits)) {
      character.race.traits = dicecloudData.race.traits.map((t: any) => 
        typeof t === 'string' ? t : t.name || t.description || String(t)
      );
    }
  }
  
  // Classes
  if (dicecloudData.classes && Array.isArray(dicecloudData.classes)) {
    character.classes = dicecloudData.classes.map((cls: any) => ({
      name: cls.name || cls.class || String(cls),
      level: cls.level || cls.levels || 1,
      subclass: cls.subclass || cls.subClass || undefined,
      hitDice: cls.hitDice || getHitDiceForClass(cls.name || cls.class),
      hitDiceUsed: cls.hitDiceUsed || 0,
      spellcastingAbility: cls.spellcastingAbility || undefined,
      spellSaveDC: cls.spellSaveDC || undefined,
      spellAttackBonus: cls.spellAttackBonus || undefined,
    }));
    
    // Calculate total level
    const totalLevel = character.classes.reduce((sum, cls) => sum + cls.level, 0);
    character.basicInfo.level = totalLevel;
  }
  
  // Ability Scores
  const abilityMap: { [key: string]: 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA' } = {
    'str': 'STR', 'strength': 'STR',
    'dex': 'DEX', 'dexterity': 'DEX',
    'con': 'CON', 'constitution': 'CON',
    'int': 'INT', 'intelligence': 'INT',
    'wis': 'WIS', 'wisdom': 'WIS',
    'cha': 'CHA', 'charisma': 'CHA',
  };
  
  if (dicecloudData.stats || dicecloudData.abilities || dicecloudData.abilityScores) {
    const abilities = dicecloudData.stats || dicecloudData.abilities || dicecloudData.abilityScores;
    
    for (const [key, value] of Object.entries(abilities)) {
      const abilityKey = abilityMap[key.toLowerCase()];
      if (abilityKey) {
        const score = typeof value === 'number' ? value : 
                     (value as any)?.value || (value as any)?.base || 
                     (typeof value === 'object' ? (value as any).score : parseInt(String(value), 10));
        
        if (score && score >= 1 && score <= 30) {
          const modifier = calculateModifier(score);
          character.abilityScores[abilityKey].base = score;
          character.abilityScores[abilityKey].modifier = modifier;
          
          // Check for saving throw proficiency
          const saveProf = (value as any)?.saveProficient || (value as any)?.savingThrowProficient || false;
          character.abilityScores[abilityKey].savingThrow.proficient = saveProf;
          character.abilityScores[abilityKey].savingThrow.modifier = modifier + (saveProf ? character.proficiencyBonus : 0);
        }
      }
    }
  }
  
  // Proficiency Bonus
  if (dicecloudData.profBonus !== undefined) {
    character.proficiencyBonus = dicecloudData.profBonus;
  } else if (character.basicInfo.level) {
    // Calculate from level
    character.proficiencyBonus = Math.ceil(character.basicInfo.level / 4) + 1;
  }
  
  // Skills
  if (dicecloudData.skills && Array.isArray(dicecloudData.skills)) {
    for (const skill of dicecloudData.skills) {
      const skillName = skill.name || skill.skill || String(skill);
      if (character.skills[skillName]) {
        const ability = skill.ability || character.skills[skillName].ability;
        const proficient = skill.proficient || skill.prof || false;
        const expertise = skill.expertise || false;
        const modifier = skill.modifier || skill.mod || 0;
        
        character.skills[skillName] = {
          ability: ability,
          proficient: proficient,
          expertise: expertise,
          modifier: modifier,
          passive: 10 + modifier,
        };
      }
    }
  }
  
  // Proficiencies
  if (dicecloudData.proficiencies) {
    if (dicecloudData.proficiencies.armor) {
      character.proficiencies.armor = Array.isArray(dicecloudData.proficiencies.armor) 
        ? dicecloudData.proficiencies.armor 
        : [];
    }
    if (dicecloudData.proficiencies.weapons) {
      character.proficiencies.weapons = Array.isArray(dicecloudData.proficiencies.weapons)
        ? dicecloudData.proficiencies.weapons
        : [];
    }
    if (dicecloudData.proficiencies.tools) {
      character.proficiencies.tools = Array.isArray(dicecloudData.proficiencies.tools)
        ? dicecloudData.proficiencies.tools
        : [];
    }
    if (dicecloudData.proficiencies.languages) {
      character.proficiencies.languages = Array.isArray(dicecloudData.proficiencies.languages)
        ? dicecloudData.proficiencies.languages
        : [];
    }
  }
  
  // Combat Stats
  if (dicecloudData.hp) {
    character.combat.hitPoints.current = dicecloudData.hp.current || dicecloudData.hp.value || 0;
    character.combat.hitPoints.max = dicecloudData.hp.max || dicecloudData.hp.maximum || dicecloudData.hp.current || 0;
    character.combat.hitPoints.temporary = dicecloudData.hp.temp || dicecloudData.hp.temporary || 0;
  }
  
  if (dicecloudData.hitDice) {
    character.combat.hitDice.total = dicecloudData.hitDice.total || dicecloudData.hitDice.available || 0;
    character.combat.hitDice.available = dicecloudData.hitDice.available || dicecloudData.hitDice.total || 0;
    character.combat.hitDice.type = dicecloudData.hitDice.type || 'd8';
  }
  
  if (dicecloudData.ac !== undefined) {
    character.combat.armorClass.total = dicecloudData.ac;
  }
  
  if (dicecloudData.speed !== undefined) {
    character.combat.speed.total = dicecloudData.speed;
    character.combat.speed.base = dicecloudData.speed;
  }
  
  if (dicecloudData.initiative !== undefined) {
    character.combat.initiative.modifier = dicecloudData.initiative;
    character.combat.initiative.total = dicecloudData.initiative;
  }
  
  // Features
  if (dicecloudData.features && Array.isArray(dicecloudData.features)) {
    character.features = dicecloudData.features.map((feat: any) => ({
      name: feat.name || String(feat),
      source: feat.source || 'class',
      sourceName: feat.sourceName || feat.class || 'Unknown',
      level: feat.level || 1,
      description: feat.description || feat.desc || '',
    }));
  }
  
  // Spells
  if (dicecloudData.spells) {
    if (dicecloudData.spells.spellcastingAbility) {
      character.spells.spellcastingAbility = dicecloudData.spells.spellcastingAbility;
    }
    if (dicecloudData.spells.spellSaveDC) {
      character.spells.spellSaveDC = dicecloudData.spells.spellSaveDC;
    }
    if (dicecloudData.spells.spellAttackBonus) {
      character.spells.spellAttackBonus = dicecloudData.spells.spellAttackBonus;
    }
    
    // Spell slots
    if (dicecloudData.spells.slots) {
      for (const [level, slotData] of Object.entries(dicecloudData.spells.slots)) {
        const slots = slotData as any;
        character.spells.slots[level] = {
          total: slots.total || slots.max || 0,
          used: slots.used || slots.current || 0,
        };
      }
    }
    
    // Known spells
    if (dicecloudData.spells.known) {
      if (dicecloudData.spells.known.cantrips) {
        character.spells.known.cantrips = dicecloudData.spells.known.cantrips;
      }
      for (const [level, spells] of Object.entries(dicecloudData.spells.known)) {
        if (level !== 'cantrips' && Array.isArray(spells)) {
          character.spells.known[level] = spells;
        }
      }
    }
    
    // Prepared spells
    if (dicecloudData.spells.prepared) {
      for (const [level, spells] of Object.entries(dicecloudData.spells.prepared)) {
        if (Array.isArray(spells)) {
          character.spells.prepared[level] = spells;
        }
      }
    }
  }
  
  // Equipment
  if (dicecloudData.equipment) {
    if (dicecloudData.equipment.currency) {
      character.equipment.currency = {
        cp: dicecloudData.equipment.currency.cp || 0,
        sp: dicecloudData.equipment.currency.sp || 0,
        ep: dicecloudData.equipment.currency.ep || 0,
        gp: dicecloudData.equipment.currency.gp || 0,
        pp: dicecloudData.equipment.currency.pp || 0,
      };
    }
    
    if (dicecloudData.equipment.weapons && Array.isArray(dicecloudData.equipment.weapons)) {
      character.equipment.weapons = dicecloudData.equipment.weapons.map((weapon: any) => ({
        name: weapon.name || String(weapon),
        type: weapon.type || 'Simple Melee',
        damage: weapon.damage || '1d4',
        damageType: weapon.damageType || 'Bludgeoning',
        properties: weapon.properties || [],
        proficient: weapon.proficient || false,
        attackBonus: weapon.attackBonus || 0,
        damageBonus: weapon.damageBonus || 0,
        equipped: weapon.equipped !== undefined ? weapon.equipped : true,
      }));
    }
    
    if (dicecloudData.equipment.armor && Array.isArray(dicecloudData.equipment.armor)) {
      character.equipment.armor = dicecloudData.equipment.armor.map((armor: any) => ({
        name: armor.name || String(armor),
        type: armor.type || 'Light Armor',
        ac: armor.ac || 10,
        stealth: armor.stealth || undefined,
        equipped: armor.equipped !== undefined ? armor.equipped : true,
      }));
    }
  }
  
  // Personality
  if (dicecloudData.personality) {
    if (dicecloudData.personality.traits) {
      character.personality.traits = Array.isArray(dicecloudData.personality.traits)
        ? dicecloudData.personality.traits
        : [];
    }
    if (dicecloudData.personality.ideals) {
      character.personality.ideals = Array.isArray(dicecloudData.personality.ideals)
        ? dicecloudData.personality.ideals
        : [];
    }
    if (dicecloudData.personality.bonds) {
      character.personality.bonds = Array.isArray(dicecloudData.personality.bonds)
        ? dicecloudData.personality.bonds
        : [];
    }
    if (dicecloudData.personality.flaws) {
      character.personality.flaws = Array.isArray(dicecloudData.personality.flaws)
        ? dicecloudData.personality.flaws
        : [];
    }
  }
  
  // Backstory and notes
  if (dicecloudData.backstory) character.backstory = dicecloudData.backstory;
  if (dicecloudData.notes) character.notes = dicecloudData.notes;
  if (dicecloudData.inspiration !== undefined) character.inspiration = dicecloudData.inspiration;
  if (dicecloudData.exhaustion !== undefined) character.exhaustion = dicecloudData.exhaustion;
  
  return character;
}

/**
 * Gets hit dice type for a class
 */
function getHitDiceForClass(className: string): string {
  const classNameLower = className?.toLowerCase() || '';
  if (classNameLower.includes('barbarian')) return 'd12';
  if (classNameLower.includes('fighter') || classNameLower.includes('paladin') || classNameLower.includes('ranger')) return 'd10';
  if (classNameLower.includes('bard') || classNameLower.includes('cleric') || classNameLower.includes('druid') || 
      classNameLower.includes('monk') || classNameLower.includes('rogue') || classNameLower.includes('warlock')) return 'd8';
  if (classNameLower.includes('sorcerer') || classNameLower.includes('wizard')) return 'd6';
  return 'd8'; // Default
}
