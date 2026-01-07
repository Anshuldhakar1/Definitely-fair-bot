// Re-export character types (can be shared with pdf-ingestion or defined here)
// For now, defining here to keep bot independent

export interface CharacterMetadata {
  version: string;
  created: string;
  lastModified: string;
  userId: string;
  characterName: string;
  playerName?: string;
}

export interface BasicInfo {
  name: string;
  level: number;
  experiencePoints: number;
  alignment: string;
  background: string;
  age?: number;
  height?: string;
  weight?: string;
  eyes?: string;
  skin?: string;
  hair?: string;
}

export interface Race {
  name: string;
  subrace?: string;
  traits: string[];
}

export interface CharacterClass {
  name: string;
  level: number;
  subclass?: string;
  hitDice: string;
  hitDiceUsed: number;
  spellcastingAbility?: string;
  spellSaveDC?: number;
  spellAttackBonus?: number;
}

export interface AbilityScore {
  base: number;
  modifier: number;
  savingThrow: {
    proficient: boolean;
    modifier: number;
  };
}

export interface AbilityScores {
  STR: AbilityScore;
  DEX: AbilityScore;
  CON: AbilityScore;
  INT: AbilityScore;
  WIS: AbilityScore;
  CHA: AbilityScore;
}

export interface Skill {
  ability: string;
  proficient: boolean;
  expertise: boolean;
  modifier: number;
  passive: number;
}

export interface Skills {
  [key: string]: Skill;
}

export interface Proficiencies {
  armor: string[];
  weapons: string[];
  tools: string[];
  languages: string[];
  savingThrows: string[];
}

export interface HitPoints {
  current: number;
  max: number;
  temporary: number;
}

export interface HitDice {
  total: number;
  available: number;
  type: string;
}

export interface ArmorClass {
  base: number;
  armor: number;
  shield: number;
  dexModifier: number;
  misc: number;
  total: number;
}

export interface Speed {
  base: number;
  armor: number;
  misc: number;
  total: number;
  swim?: number;
  fly?: number;
  climb?: number;
  burrow?: number;
}

export interface DeathSaves {
  successes: number;
  failures: number;
}

export interface Combat {
  hitPoints: HitPoints;
  hitDice: HitDice;
  armorClass: ArmorClass;
  initiative: {
    modifier: number;
    total: number;
  };
  speed: Speed;
  deathSaves: DeathSaves;
  exhaustion: number;
  conditions: string[];
}

export interface Feature {
  name: string;
  source: "class" | "subclass" | "race" | "subrace" | "feat" | "background";
  sourceName: string;
  level: number;
  description: string;
}

export interface SpellSlots {
  [level: string]: {
    total: number;
    used: number;
  };
}

export interface KnownSpells {
  cantrips: string[];
  [level: string]: string[];
}

export interface PreparedSpells {
  [level: string]: string[];
}

export interface Spells {
  spellcastingAbility?: string;
  spellSaveDC?: number;
  spellAttackBonus?: number;
  slots: SpellSlots;
  known: KnownSpells;
  prepared: PreparedSpells;
  ritualCasting?: boolean;
}

export interface Weapon {
  name: string;
  type: string;
  damage: string;
  damageType: string;
  properties: string[];
  proficient: boolean;
  attackBonus: number;
  damageBonus: number;
  equipped: boolean;
}

export interface Armor {
  name: string;
  type: string;
  ac: number;
  stealth?: string;
  equipped: boolean;
}

export interface Item {
  name: string;
  quantity: number;
  weight: number;
  description?: string;
}

export interface Currency {
  cp: number;
  sp: number;
  ep: number;
  gp: number;
  pp: number;
}

export interface Attunement {
  slots: number;
  used: number;
  items: string[];
}

export interface CarryingCapacity {
  current: number;
  max: number;
  encumbered: boolean;
  heavilyEncumbered: boolean;
}

export interface Equipment {
  currency: Currency;
  weapons: Weapon[];
  armor: Armor[];
  shield?: {
    name: string;
    ac: number;
    equipped: boolean;
  };
  items: Item[];
  attunement: Attunement;
  carryingCapacity: CarryingCapacity;
}

export interface Personality {
  traits: string[];
  ideals: string[];
  bonds: string[];
  flaws: string[];
}

export interface Character {
  metadata: CharacterMetadata;
  basicInfo: BasicInfo;
  race: Race;
  classes: CharacterClass[];
  abilityScores: AbilityScores;
  proficiencyBonus: number;
  skills: Skills;
  proficiencies: Proficiencies;
  combat: Combat;
  features: Feature[];
  spells: Spells;
  equipment: Equipment;
  personality: Personality;
  backstory?: string;
  notes?: string;
  inspiration: boolean;
  exhaustion: number;
}
