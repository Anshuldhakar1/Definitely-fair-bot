import type { Character, CharacterMetadata, BasicInfo, Race, CharacterClass, AbilityScores, Skills, Proficiencies, Combat, Equipment, Personality, Spells } from '../types/characterTypes.js';

/**
 * Creates a default/empty character structure
 */
export function createDefaultCharacter(characterName: string = 'Unknown'): Character {
  const now = new Date().toISOString();
  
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
    skills: createDefaultSkills(),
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
 * Creates default skills structure
 */
function createDefaultSkills(): Skills {
  const skillNames = [
    'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception',
    'History', 'Insight', 'Intimidation', 'Investigation', 'Medicine',
    'Nature', 'Perception', 'Performance', 'Persuasion', 'Religion',
    'Sleight of Hand', 'Stealth', 'Survival'
  ];
  
  const skillAbilities: { [key: string]: string } = {
    'Acrobatics': 'DEX',
    'Animal Handling': 'WIS',
    'Arcana': 'INT',
    'Athletics': 'STR',
    'Deception': 'CHA',
    'History': 'INT',
    'Insight': 'WIS',
    'Intimidation': 'CHA',
    'Investigation': 'INT',
    'Medicine': 'WIS',
    'Nature': 'INT',
    'Perception': 'WIS',
    'Performance': 'CHA',
    'Persuasion': 'CHA',
    'Religion': 'INT',
    'Sleight of Hand': 'DEX',
    'Stealth': 'DEX',
    'Survival': 'WIS'
  };
  
  const skills: Skills = {};
  for (const skillName of skillNames) {
    skills[skillName] = {
      ability: skillAbilities[skillName],
      proficient: false,
      expertise: false,
      modifier: 0,
      passive: 10
    };
  }
  
  return skills;
}

/**
 * Calculates ability modifier from score
 */
export function calculateModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Updates character metadata
 */
export function updateMetadata(character: Character, updates: Partial<CharacterMetadata>): void {
  character.metadata = { ...character.metadata, ...updates };
  character.metadata.lastModified = new Date().toISOString();
}
