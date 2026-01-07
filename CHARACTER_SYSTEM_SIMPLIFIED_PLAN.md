# Simplified D&D Character System - File-Based Approach

## Overview

Instead of managing characters entirely through Discord commands, this simplified approach focuses on:
1. **File import/export** - Characters managed externally, imported/exported via Discord
2. **Minimal Discord commands** - Just view, export, and import
3. **External management** - Use existing tools (D&D Beyond, Roll20, custom sheets) or simple JSON files

## Approach Options

### Option 1: JSON Import/Export (Simplest)
- **Export**: `.character export <name>` - Downloads character as JSON file
- **Import**: `.character import` - Upload JSON file as attachment, bot parses and stores
- **View**: `.character view <name>` - Quick view of stats in Discord
- **Pros**: Easy to parse, human-readable, can edit in any text editor
- **Cons**: Requires manual editing outside Discord

### Option 2: PDF Import/Export
- **Export**: `.character export <name>` - Generates PDF character sheet
- **Import**: `.character import` - Upload PDF, bot extracts data (complex parsing)
- **View**: `.character view <name>` - Quick view in Discord
- **Pros**: Familiar format, printable, works with D&D Beyond exports
- **Cons**: PDF parsing is complex, may need OCR or specific PDF format

### Option 3: Hybrid - JSON + Simple Web Interface
- **Discord**: View, export, import commands only
- **Web Interface**: Simple form-based character editor (optional)
- **Storage**: JSON files, synced between Discord and web
- **Pros**: Best UX, easy editing, still accessible from Discord
- **Cons**: Requires web server setup

## Recommended: Option 1 (JSON Import/Export)

### Why This JSON Structure is Comprehensive

The JSON schema below captures **all possible D&D 5e character data**:

✅ **Core Stats**: Ability scores, modifiers, saving throws, proficiency bonus  
✅ **Multiclassing**: Support for multiple classes with individual levels  
✅ **Skills**: All 18 skills with proficiency, expertise, and passive scores  
✅ **Combat**: HP, hit dice, AC calculation, initiative, speed variants, death saves  
✅ **Spellcasting**: Spell slots, known spells, prepared spells, ritual casting, multiple spellcasting classes  
✅ **Equipment**: Weapons, armor, items, currency, attunement, carrying capacity  
✅ **Features**: Complete feature tracking with source and level gained  
✅ **Race/Subrace**: Full race information with traits  
✅ **Background**: Personality traits, ideals, bonds, flaws  
✅ **Metadata**: Version tracking, timestamps, user association  
✅ **Extensibility**: Easy to add custom fields without breaking existing data  

This structure is **retainable** - it preserves all character information in a format that can be:
- Edited in any text editor
- Version controlled (Git)
- Shared between players
- Imported/exported from other tools
- Extended with custom fields

### Discord Commands (Minimal)

**All Users:**
- `.character view <name>` - View character stats (embed)
- `.character list` - List your characters
- `.character export <name>` - Download character as JSON file
- `.character import` - Upload JSON file to import/update character
- `.character delete <name>` - Delete your character

**DM Only:**
- `.character import <@player>` - Import character for specific player
- `.character delete <@player> <name>` - Delete any character

### Comprehensive JSON Schema

Complete D&D 5e character structure that captures all possible character data:

```json
{
  "metadata": {
    "version": "1.0",
    "created": "2024-01-01T00:00:00Z",
    "lastModified": "2024-01-01T00:00:00Z",
    "userId": "123456789",
    "characterName": "Aragorn",
    "playerName": "Player Name"
  },
  "basicInfo": {
    "name": "Aragorn",
    "level": 5,
    "experiencePoints": 6500,
    "alignment": "Lawful Good",
    "background": "Folk Hero",
    "age": 87,
    "height": "6'6\"",
    "weight": "180 lbs",
    "eyes": "Gray",
    "skin": "Pale",
    "hair": "Dark Brown"
  },
  "race": {
    "name": "Human",
    "subrace": "Variant Human",
    "traits": ["Ability Score Increase", "Feat", "Skill Proficiency"]
  },
  "classes": [
    {
      "name": "Ranger",
      "level": 5,
      "subclass": "Hunter",
      "hitDice": "d10",
      "hitDiceUsed": 0,
      "spellcastingAbility": "Wisdom",
      "spellSaveDC": 13,
      "spellAttackBonus": 5
    }
  ],
  "abilityScores": {
    "STR": {
      "base": 16,
      "modifier": 3,
      "savingThrow": {
        "proficient": false,
        "modifier": 3
      }
    },
    "DEX": {
      "base": 14,
      "modifier": 2,
      "savingThrow": {
        "proficient": true,
        "modifier": 5
      }
    },
    "CON": {
      "base": 15,
      "modifier": 2,
      "savingThrow": {
        "proficient": false,
        "modifier": 2
      }
    },
    "INT": {
      "base": 12,
      "modifier": 1,
      "savingThrow": {
        "proficient": false,
        "modifier": 1
      }
    },
    "WIS": {
      "base": 13,
      "modifier": 1,
      "savingThrow": {
        "proficient": true,
        "modifier": 4
      }
    },
    "CHA": {
      "base": 10,
      "modifier": 0,
      "savingThrow": {
        "proficient": false,
        "modifier": 0
      }
    }
  },
  "proficiencyBonus": 3,
  "skills": {
    "Acrobatics": {
      "ability": "DEX",
      "proficient": false,
      "expertise": false,
      "modifier": 2,
      "passive": 12
    },
    "Animal Handling": {
      "ability": "WIS",
      "proficient": true,
      "expertise": false,
      "modifier": 4,
      "passive": 14
    },
    "Arcana": {
      "ability": "INT",
      "proficient": false,
      "expertise": false,
      "modifier": 1,
      "passive": 11
    },
    "Athletics": {
      "ability": "STR",
      "proficient": true,
      "expertise": false,
      "modifier": 6,
      "passive": 16
    },
    "Deception": {
      "ability": "CHA",
      "proficient": false,
      "expertise": false,
      "modifier": 0,
      "passive": 10
    },
    "History": {
      "ability": "INT",
      "proficient": false,
      "expertise": false,
      "modifier": 1,
      "passive": 11
    },
    "Insight": {
      "ability": "WIS",
      "proficient": true,
      "expertise": false,
      "modifier": 4,
      "passive": 14
    },
    "Intimidation": {
      "ability": "CHA",
      "proficient": false,
      "expertise": false,
      "modifier": 0,
      "passive": 10
    },
    "Investigation": {
      "ability": "INT",
      "proficient": false,
      "expertise": false,
      "modifier": 1,
      "passive": 11
    },
    "Medicine": {
      "ability": "WIS",
      "proficient": false,
      "expertise": false,
      "modifier": 1,
      "passive": 11
    },
    "Nature": {
      "ability": "INT",
      "proficient": true,
      "expertise": false,
      "modifier": 4,
      "passive": 14
    },
    "Perception": {
      "ability": "WIS",
      "proficient": true,
      "expertise": false,
      "modifier": 4,
      "passive": 14
    },
    "Performance": {
      "ability": "CHA",
      "proficient": false,
      "expertise": false,
      "modifier": 0,
      "passive": 10
    },
    "Persuasion": {
      "ability": "CHA",
      "proficient": false,
      "expertise": false,
      "modifier": 0,
      "passive": 10
    },
    "Religion": {
      "ability": "INT",
      "proficient": false,
      "expertise": false,
      "modifier": 1,
      "passive": 11
    },
    "Sleight of Hand": {
      "ability": "DEX",
      "proficient": false,
      "expertise": false,
      "modifier": 2,
      "passive": 12
    },
    "Stealth": {
      "ability": "DEX",
      "proficient": true,
      "expertise": false,
      "modifier": 5,
      "passive": 15
    },
    "Survival": {
      "ability": "WIS",
      "proficient": true,
      "expertise": false,
      "modifier": 4,
      "passive": 14
    }
  },
  "proficiencies": {
    "armor": ["Light Armor", "Medium Armor", "Shields"],
    "weapons": ["Simple Weapons", "Martial Weapons"],
    "tools": ["Herbalism Kit"],
    "languages": ["Common", "Elvish", "Orcish"],
    "savingThrows": ["STR", "DEX"]
  },
  "combat": {
    "hitPoints": {
      "current": 45,
      "max": 50,
      "temporary": 0
    },
    "hitDice": {
      "total": 5,
      "available": 5,
      "type": "d10"
    },
    "armorClass": {
      "base": 10,
      "armor": 14,
      "shield": 2,
      "dexModifier": 2,
      "misc": 0,
      "total": 16
    },
    "initiative": {
      "modifier": 2,
      "total": 2
    },
    "speed": {
      "base": 30,
      "armor": 0,
      "misc": 0,
      "total": 30,
      "swim": 0,
      "fly": 0,
      "climb": 0,
      "burrow": 0
    },
    "deathSaves": {
      "successes": 0,
      "failures": 0
    },
    "exhaustion": 0,
    "conditions": []
  },
  "features": [
    {
      "name": "Favored Enemy",
      "source": "class",
      "sourceName": "Ranger",
      "level": 1,
      "description": "Choose a type of favored enemy"
    },
    {
      "name": "Natural Explorer",
      "source": "class",
      "sourceName": "Ranger",
      "level": 1,
      "description": "You are particularly familiar with one type of natural environment"
    },
    {
      "name": "Fighting Style",
      "source": "class",
      "sourceName": "Ranger",
      "level": 2,
      "description": "Archery"
    },
    {
      "name": "Spellcasting",
      "source": "class",
      "sourceName": "Ranger",
      "level": 2,
      "description": "You have learned to use the magical essence of nature"
    },
    {
      "name": "Hunter's Prey",
      "source": "subclass",
      "sourceName": "Hunter",
      "level": 3,
      "description": "Colossus Slayer"
    },
    {
      "name": "Extra Attack",
      "source": "class",
      "sourceName": "Ranger",
      "level": 5,
      "description": "You can attack twice when you take the Attack action"
    }
  ],
  "spells": {
    "spellcastingAbility": "Wisdom",
    "spellSaveDC": 13,
    "spellAttackBonus": 5,
    "slots": {
      "1": {
        "total": 4,
        "used": 2
      },
      "2": {
        "total": 2,
        "used": 0
      }
    },
    "known": {
      "cantrips": [],
      "1": ["Cure Wounds", "Hunter's Mark", "Goodberry", "Alarm"],
      "2": ["Spike Growth", "Pass Without Trace"]
    },
    "prepared": {
      "1": ["Cure Wounds", "Hunter's Mark", "Goodberry"],
      "2": ["Spike Growth", "Pass Without Trace"]
    },
    "ritualCasting": true
  },
  "equipment": {
    "currency": {
      "cp": 0,
      "sp": 0,
      "ep": 0,
      "gp": 150,
      "pp": 0
    },
    "weapons": [
      {
        "name": "Longbow",
        "type": "Martial Ranged",
        "damage": "1d8",
        "damageType": "Piercing",
        "properties": ["Ammunition", "Heavy", "Two-handed", "Range 150/600"],
        "proficient": true,
        "attackBonus": 5,
        "damageBonus": 3,
        "equipped": true
      },
      {
        "name": "Shortsword",
        "type": "Martial Melee",
        "damage": "1d6",
        "damageType": "Piercing",
        "properties": ["Finesse", "Light"],
        "proficient": true,
        "attackBonus": 5,
        "damageBonus": 3,
        "equipped": true
      }
    ],
    "armor": [
      {
        "name": "Studded Leather Armor",
        "type": "Light Armor",
        "ac": 12,
        "stealth": "No Disadvantage",
        "equipped": true
      }
    ],
    "shield": {
      "name": "Shield",
      "ac": 2,
      "equipped": true
    },
    "items": [
      {
        "name": "Backpack",
        "quantity": 1,
        "weight": 5,
        "description": "Contains: Bedroll, Rations (10 days), Waterskin, 50 feet of hempen rope"
      },
      {
        "name": "Herbalism Kit",
        "quantity": 1,
        "weight": 3
      },
      {
        "name": "Arrows",
        "quantity": 60,
        "weight": 3
      }
    ],
    "attunement": {
      "slots": 3,
      "used": 0,
      "items": []
    },
    "carryingCapacity": {
      "current": 45,
      "max": 240,
      "encumbered": false,
      "heavilyEncumbered": false
    }
  },
  "personality": {
    "traits": [
      "I judge people by their actions, not their words.",
      "If someone is in trouble, I'm always ready to lend help."
    ],
    "ideals": [
      "Respect. People deserve to be treated with dignity and respect. (Good)"
    ],
    "bonds": [
      "I protect those who cannot protect themselves."
    ],
    "flaws": [
      "I have a weakness for the vices of the city, especially hard drink."
    ]
  },
  "backstory": "Aragorn was raised by the Rangers of the North after his parents were killed...",
  "notes": "Has a pet wolf companion named Shadow. Currently tracking a group of orcs.",
  "inspiration": false,
  "exhaustion": 0
}
```

### Key Features of This Schema

1. **Metadata**: Version tracking, timestamps, user association
2. **Basic Info**: All character details including physical appearance
3. **Race/Subrace**: Full race information with traits
4. **Multiclassing Support**: Array of classes allows multiple classes
5. **Comprehensive Ability Scores**: Base scores, modifiers, and saving throw proficiency
6. **Complete Skills**: All 18 skills with proficiency, expertise, and passive scores
7. **Proficiencies**: Armor, weapons, tools, languages, saving throws
8. **Combat Stats**: HP, hit dice, AC calculation, initiative, speed variants, death saves
9. **Features**: Detailed feature list with source and level gained
10. **Spellcasting**: Slots, known spells, prepared spells, ritual casting
11. **Equipment**: Weapons, armor, items, currency, attunement, carrying capacity
12. **Personality**: Traits, ideals, bonds, flaws for roleplay
13. **Additional**: Backstory, notes, inspiration, exhaustion, conditions

### Schema Validation Rules

- Ability scores: 1-30 (standard D&D range, though 20 is typical max)
- Level: 1-20 (standard D&D 5e)
- HP: current cannot exceed max + temporary
- Spell slots: used cannot exceed total
- Skills: modifiers calculated from ability + proficiency
- AC: calculated from base + armor + shield + dex + misc

### Implementation

1. **Export Command**:
   - Read character from storage
   - Generate JSON file
   - Send as Discord attachment

2. **Import Command**:
   - Check message attachments
   - Download JSON file
   - Parse and validate
   - Store character data
   - Confirm success

3. **View Command**:
   - Simple embed showing key stats
   - Quick reference only

### Workflow

1. **DM creates character**: Edit JSON file locally, import via Discord
2. **Player updates**: Export JSON, edit locally, re-import
3. **Quick reference**: Use `.character view` in Discord
4. **Backup**: JSON files can be version controlled

## Alternative: PDF Support

If you want PDF support, we can add:

1. **PDF Export**:
   - Use library like `pdfkit` or `jspdf` to generate PDF
   - Format as standard D&D character sheet
   - Download via Discord

2. **PDF Import**:
   - Accept D&D Beyond or Roll20 PDF exports
   - Use PDF parsing library (complex, may need specific format)
   - Extract character data

**Note**: PDF parsing is significantly more complex than JSON. Would recommend starting with JSON and adding PDF export later if needed.

## Implementation Plan

### Phase 1: Core File System
- [ ] Character storage (JSON files in `data/characters/`)
- [ ] Export command (generate JSON, send as attachment)
- [ ] Import command (receive attachment, parse JSON, store)
- [ ] View command (simple embed)
- [ ] List command

### Phase 2: Validation & Error Handling
- [ ] JSON schema validation (using TypeScript types)
- [ ] Character data validation:
  - [ ] Ability scores in valid range (1-30)
  - [ ] Level in valid range (1-20)
  - [ ] HP current <= max + temporary
  - [ ] Spell slots used <= total
  - [ ] Required fields present
  - [ ] Class/race names valid (optional: against known list)
- [ ] Error messages for invalid files with specific field errors
- [ ] Auto-calculate derived values (modifiers, AC, passive skills) if missing

### Phase 3: Optional Enhancements
- [ ] PDF export (if requested)
- [ ] Template JSON file generation (`.character template`)
- [ ] Bulk import/export
- [ ] Auto-calculation helper (calculate modifiers, AC, etc. from base values)
- [ ] Validation warnings (e.g., "Level 5 but only 1 class level")
- [ ] Character comparison/diff tool

## TypeScript Type Definitions

Create `src/types/characterTypes.ts` with comprehensive types matching the JSON schema:

```typescript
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
  [key: string]: Skill; // Acrobatics, Animal Handling, etc.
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
```

## File Structure

```
src/
  commands/
    character/
      cmd.ts          # Main command handler
      export.ts       # Export logic
      import.ts       # Import logic
      validate.ts     # JSON validation
  core/
    characterStorage.ts  # JSON file management
  types/
    characterTypes.ts    # Comprehensive character data types
  errors/
    CharacterError.ts    # Custom error class
data/
  characters/
    user123_character1.json
    user456_character1.json
  templates/
    character_template.json  # Example/template file
```

## Benefits of This Approach

1. **Simple**: Only 4-5 commands instead of 10+
2. **Flexible**: Edit characters in any text editor or tool
3. **Portable**: JSON files can be shared, backed up, version controlled
4. **Less Discord clutter**: Complex editing happens outside Discord
5. **Familiar**: Works like file sharing - intuitive for users

## Implementation Details

### Export Command
- Read character from storage
- Serialize to JSON with proper formatting (2-space indent)
- Include metadata (version, timestamps)
- Send as Discord attachment with filename: `{characterName}.json`

### Import Command
- Check message has attachment
- Download JSON file
- Parse and validate structure
- Validate data ranges and constraints
- Auto-calculate missing derived values (modifiers, AC, etc.)
- Store character data
- Update metadata (lastModified timestamp)
- Confirm success with summary

### View Command
- Display key stats in embed:
  - Name, Level, Class(es), Race
  - HP, AC, Speed
  - Ability scores (with modifiers)
  - Key skills (proficient ones)
  - Active features count
  - Spell slots (if spellcaster)
- Truncate long lists (show first 5, indicate more)

### Validation
- Use TypeScript types for compile-time checking
- Runtime validation for:
  - Required fields
  - Data types
  - Value ranges
  - Logical constraints (HP, spell slots, etc.)
- Provide detailed error messages pointing to specific fields

### Auto-Calculation
When importing, automatically calculate if missing:
- Ability modifiers: `Math.floor((score - 10) / 2)`
- Skill modifiers: `abilityModifier + (proficient ? proficiencyBonus : 0) + (expertise ? proficiencyBonus : 0)`
- Passive skills: `10 + skillModifier`
- AC: `base + armor + shield + dexModifier + misc`
- Initiative: `DEX modifier`
- Proficiency bonus: Based on total level
- Spell save DC: `8 + proficiencyBonus + spellcastingAbilityModifier`
- Spell attack bonus: `proficiencyBonus + spellcastingAbilityModifier`

## Questions to Consider

1. **Do you want PDF support, or is JSON sufficient?** (JSON recommended for now)
2. **Should we include a template/example JSON file?** (Yes - helpful for users)
3. **Do you want strict validation or lenient (auto-fix)?** (Recommend lenient with warnings)
4. **Should import overwrite existing characters or create new ones?** (Recommend: overwrite if same name, create new if different)
5. **Should we support partial updates?** (e.g., only update HP, keep rest the same)
