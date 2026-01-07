# D&D Character Stats System

## Overview

Implement a minimal system to store and manage D&D 5e character statistics. The system will support multiple characters per Discord user, store full character sheet data (ability scores, modifiers, HP, AC, etc.), and persist data to a JSON file.

## Permission Model

**Dungeon Master Only:**

- `create`: Create new characters (assigned to players)
- `update`: Update any character's stats (full access)
- `delete`: Delete characters
- `permissions`: Toggle which fields players can edit for a character
- `levelup`: Trigger level-up process for a character

**All Players:**

- `view`: View their own characters
- `list`: List all their characters
- `active`: Set their active character
- `update`: Update their own characters (limited to fields allowed by DM via permissions toggle)

**Permission Toggle System:**

- DM can enable/disable player editing for specific fields per character
- Editable fields include: `hp.current`, `hp.max`, `ac`, and potentially others
- Stored in character data as `editableFields: string[]` array
- Players can only update fields in this list for their own characters

Permission checking uses the `DUNGEON_MASTER_ROLE` environment variable, following the same pattern as the roll command's hidden roll feature.

## Architecture

```mermaid
graph TD
    A[Discord Message] --> B[handleMessage]
    B --> C[character command]
    C --> D{Subcommand}
    D -->|create| E[checkDMRole]
    D -->|view| F[viewCharacter]
    D -->|update| G{checkPermissions}
    D -->|delete| H[checkDMRole]
    D -->|list| I[listCharacters]
    D -->|active| J[setActiveCharacter]
    D -->|permissions| K1[checkDMRole]
    D -->|levelup| K2[checkDMRole]
    D -->|spell| K5[spellCommand]
    
    E -->|DM only| E1[createCharacter]
    G -->|DM| G1[updateCharacter]
    G -->|Player| G2[checkEditableField]
    G2 -->|allowed| G3[updateCharacter]
    H -->|DM only| H1[deleteCharacter]
    K1 -->|DM only| K3[togglePermissions]
    K2 -->|DM only| K4[levelUpProcess]
    K5 -->|add/remove/list| K6[manageSpells]
    
    E1 --> L[CharacterStorage]
    F --> L
    G1 --> L
    G3 --> L
    H1 --> L
    I --> L
    J --> L
    K3 --> L
    K4 --> L
    K6 --> L
    
    K4 --> M[Calculate HP Roll]
    M --> N[FeatureCatalogue]
    N --> O[Lookup Features]
    O --> P[Add Features to Character]
    P --> L
    
    L --> Q[characters.json]
    N --> R[featureCatalogue.json]
    L --> S[Character Types]
    N --> T[Feature Types]
```

## Implementation Details

### 1. Type Definitions

Create `src/types/characterTypes.ts`:

- `Character` interface with:
  - `userId`: Discord user ID
  - `characterName`: string
  - `abilityScores`: object with STR, DEX, CON, INT, WIS, CHA (numbers)
  - `abilityModifiers`: calculated from scores (or stored)
  - `hp`: current and max HP
  - `ac`: armor class
  - `level`: character level
  - `class`: string (required for level-up feature lookup)
  - `subclass`: optional string (for subclass-specific features)
  - `race`: string (required for level-up feature lookup)
  - `subrace`: optional string (for subrace-specific features)
  - `editableFields`: string[] - fields players can edit (e.g., ["hp.current", "hp.max", "ac"])
  - `features`: string[] - character features/abilities gained at various levels
  - `spells`: string[] - list of spells the character knows/has prepared (tracker, not catalogue)
  - `hitDice`: object with dice type and available uses (e.g., `{ type: "d8", available: 5, max: 5 }`)
  - Additional fields as needed (proficiency bonus, etc.)

- `EditableField` type: union of allowed field names ("hp.current", "hp.max", "ac", etc.)

- `FeatureCatalogueEntry` interface:
  - `level`: number - level at which feature is gained
  - `name`: string - feature name
  - `description`: optional string - feature description
  - `source`: "class" | "subclass" | "race" | "subrace" - where feature comes from
  - `sourceName`: string - name of the class/subclass/race/subrace

- `FeatureCatalogue` type: nested structure organized by source type

### 2. Storage System

Create `src/core/characterStorage.ts`:

- `CharacterStorage` class to manage JSON file I/O
- File path: `data/characters.json` (create `data/` directory if needed)
- Methods:
  - `loadCharacters()`: read and parse JSON file
  - `saveCharacters(characters: Character[])`: write to JSON file
  - `getUserCharacters(userId: string)`: filter by user ID
  - `getCharacter(userId: string, characterName: string)`: get specific character
  - `addCharacter(character: Character)`: add new character
  - `updateCharacter(userId: string, characterName: string, updates: Partial<Character>)`: update existing
  - `deleteCharacter(userId: string, characterName: string)`: remove character
  - `setActiveCharacter(userId: string, characterName: string)`: mark as active (store in user's characters or separate active map)
  - `toggleEditableField(userId: string, characterName: string, field: string, enabled: boolean)`: add/remove field from editableFields array
  - `incrementLevel(userId: string, characterName: string)`: increment character level
  - `addSpell(userId: string, characterName: string, spellName: string)`: add spell to character's spell list
  - `removeSpell(userId: string, characterName: string, spellName: string)`: remove spell from character's spell list

Create `src/core/featureCatalogue.ts`:

- `FeatureCatalogue` class to manage feature catalogue JSON file
- File path: `data/featureCatalogue.json` (create `data/` directory if needed)
- Methods:
  - `loadCatalogue()`: read and parse feature catalogue JSON file
  - `saveCatalogue(catalogue: FeatureCatalogue)`: write to JSON file
  - `getFeaturesForLevel(class: string, subclass: string | null, race: string, subrace: string | null, level: number)`: get all features that should be gained at specified level
  - `addFeature(source: "class" | "subclass" | "race" | "subrace", sourceName: string, level: number, feature: FeatureCatalogueEntry)`: add feature to catalogue (DM only, for catalogue management)
  - `getClassFeatures(class: string, level: number)`: get class features for level
  - `getSubclassFeatures(class: string, subclass: string, level: number)`: get subclass features for level
  - `getRaceFeatures(race: string, level: number)`: get race features for level (usually level 1 only)
  - `getSubraceFeatures(race: string, subrace: string, level: number)`: get subrace features for level (usually level 1 only)

### 3. Character Command

Create `src/commands/character/cmd.ts`:

- Main command handler that routes to subcommands
- Permission checking helper: `checkDMRole(message: Message)`: Returns boolean, throws CharacterError if not DM (following pattern from roll command)
- Field permission checking: `checkEditableField(character: Character, field: string, userId: string)`: Returns boolean, throws CharacterError if field not editable by player
- Subcommands:
  - `create <playerUserId> <name> [stats...]`: Create new character for a player (DM only)
  - `view [name]`: View character stats (defaults to active character, players can only view their own)
  - `update <playerUserId> <name> <field> <value>`: Update specific stat (DM can update anything, players can only update editable fields)
  - `delete <playerUserId> <name>`: Delete character (DM only)
  - `list`: List all user's characters (players see only their own)
  - `active <name>`: Set active character (players can only set their own)
  - `permissions <playerUserId> <name> <field> [on|off]`: Toggle editable field permission (DM only)
  - `levelup <playerUserId> <name> <hpRoll>`: Level up character with HP roll, automatically adds features from catalogue (DM only)
    - `hpRoll`: Dice expression (e.g., "1d8+2") or numeric result
    - Features are automatically looked up from catalogue based on class/subclass/race/subrace and new level
  - `spell add <name> <spellName>`: Add spell to character's spell list (players can add to their own characters)
  - `spell remove <name> <spellName>`: Remove spell from character's spell list (players can remove from their own characters)
  - `spell list <name>`: List all spells for a character
- Use Discord embeds for formatted output (following existing pattern)
- Error handling using custom error class or RollError pattern
- For `create` and `update`, DM can specify target player by user ID or mention
- Level-up process:
  - Increment level
  - Parse HP roll from args (dice expression or number)
  - If dice expression, use roll command logic to calculate result
  - Add rolled HP to max HP (and optionally to current HP)
  - Look up features from feature catalogue based on:
    - Character's class and new level
    - Character's subclass and new level (if subclass exists)
    - Character's race and new level (usually only level 1)
    - Character's subrace and new level (if subrace exists, usually only level 1)
  - Add all found features to character's features array (avoid duplicates)
  - Update character with all changes and display summary embed with:
    - New level
    - HP gain
    - New features gained (from catalogue)
- Spell tracking:
  - Players can add/remove spells from their own characters
  - DM can add/remove spells from any character
  - No validation against spell catalogue (just tracking)
  - Store as simple string array in character data

### 4. Utility Functions

Create `src/commands/character/utils.ts`:

- `calculateModifier(score: number)`: Calculate ability modifier from score (Math.floor((score - 10) / 2))
- `formatCharacterEmbed(character: Character)`: Format character data as Discord embed
- `parseStatInput(input: string)`: Parse stat updates from command args
- `validateCharacterName(name: string)`: Validate character name format
- `validateEditableField(field: string)`: Validate field name is allowed to be editable
- `parseFieldPath(field: string)`: Parse nested field paths (e.g., "hp.current" -> ["hp", "current"])
- `getFieldValue(character: Character, field: string)`: Get value from nested field path
- `setFieldValue(character: Character, field: string, value: any)`: Set value in nested field path
- `calculateHPGain(hitDice: string, conModifier: number, rollResult: number)`: Calculate HP gain from level up
- `formatLevelUpEmbed(character: Character, hpGain: number, newFeatures: string[])`: Format level-up summary embed
- `lookupFeaturesFromCatalogue(character: Character, newLevel: number, catalogue: FeatureCatalogue)`: Get all features for character at new level
- `formatSpellListEmbed(character: Character)`: Format spell list as embed

### 5. Error Handling

Create `src/errors/CharacterError.ts`:

- Custom error class following `RollError` pattern
- Used for character-specific errors (not found, invalid input, etc.)

## File Structure

```
src/
  commands/
    character/
      cmd.ts          # Main command handler
      utils.ts        # Utility functions
  core/
    characterStorage.ts  # JSON storage management
    featureCatalogue.ts  # Feature catalogue management
  types/
    characterTypes.ts    # Character data types
  errors/
    CharacterError.ts    # Custom error class
data/
  characters.json        # Persistent storage (gitignored)
  featureCatalogue.json  # Feature catalogue (can be version controlled)
```

## Data Format

JSON structure:

```json
{
  "characters": [
    {
      "userId": "123456789",
      "characterName": "Aragorn",
      "isActive": true,
      "abilityScores": { "STR": 16, "DEX": 14, "CON": 15, "INT": 12, "WIS": 13, "CHA": 10 },
      "abilityModifiers": { "STR": 3, "DEX": 2, "CON": 2, "INT": 1, "WIS": 1, "CHA": 0 },
      "hp": { "current": 45, "max": 50 },
      "ac": 16,
      "level": 5,
      "class": "Ranger",
      "subclass": "Hunter",
      "race": "Human",
      "subrace": "Variant Human",
      "editableFields": ["hp.current", "hp.max", "ac"],
      "features": ["Favored Enemy", "Natural Explorer", "Hunter's Mark", "Extra Attack"],
      "spells": ["Cure Wounds", "Hunter's Mark", "Goodberry"],
      "hitDice": { "type": "d10", "available": 5, "max": 5 }
    }
  ]
}
```

Feature Catalogue JSON structure:

```json
{
  "classes": {
    "Ranger": {
      "1": [
        { "name": "Favored Enemy", "description": "Choose a type of favored enemy", "source": "class", "sourceName": "Ranger" },
        { "name": "Natural Explorer", "description": "You are particularly familiar with one type of natural environment", "source": "class", "sourceName": "Ranger" }
      ],
      "2": [
        { "name": "Fighting Style", "description": "Choose a fighting style", "source": "class", "sourceName": "Ranger" },
        { "name": "Spellcasting", "description": "You have learned to use the magical essence of nature", "source": "class", "sourceName": "Ranger" }
      ],
      "5": [
        { "name": "Extra Attack", "description": "You can attack twice when you take the Attack action", "source": "class", "sourceName": "Ranger" }
      ]
    }
  },
  "subclasses": {
    "Ranger": {
      "Hunter": {
        "3": [
          { "name": "Hunter's Prey", "description": "Choose one of the following options", "source": "subclass", "sourceName": "Hunter" }
        ],
        "7": [
          { "name": "Defensive Tactics", "description": "Choose one of the following options", "source": "subclass", "sourceName": "Hunter" }
        ]
      }
    }
  },
  "races": {
    "Human": {
      "1": [
        { "name": "Ability Score Increase", "description": "Your ability scores each increase by 1", "source": "race", "sourceName": "Human" }
      ]
    }
  },
  "subraces": {
    "Human": {
      "Variant Human": {
        "1": [
          { "name": "Feat", "description": "You gain one feat of your choice", "source": "subrace", "sourceName": "Variant Human" },
          { "name": "Skill Proficiency", "description": "You gain proficiency in one skill of your choice", "source": "subrace", "sourceName": "Variant Human" }
        ]
      }
    }
  }
}
```

## Command Examples

**DM Commands:**

- `.character create @Player Aragorn` - Create character for mentioned player
- `.character create 123456789 Aragorn` - Create character for user ID
- `.character update @Player Aragorn STR 18` - Update strength score (any field)
- `.character update @Player Aragorn hp.current 45` - Update current HP
- `.character delete @Player Aragorn` - Delete character
- `.character permissions @Player Aragorn hp.current on` - Allow player to edit current HP
- `.character permissions @Player Aragorn hp.current off` - Disallow player from editing current HP
- `.character levelup @Player Aragorn 1d8+2` - Level up character with HP roll (features auto-added from catalogue)
- `.character spell add Aragorn Cure Wounds` - Add spell to character (players can add to their own)
- `.character spell remove Aragorn Cure Wounds` - Remove spell from character
- `.character spell list Aragorn` - List all spells for character

**Player Commands:**

- `.character view Aragorn` - View specific character (must be theirs)
- `.character view` - View active character
- `.character list` - List all their characters
- `.character active Aragorn` - Set active character (must be theirs)
- `.character update Aragorn hp.current 40` - Update current HP (if allowed by DM)
- `.character update Aragorn ac 17` - Update AC (if allowed by DM)
- `.character spell add Aragorn Magic Missile` - Add spell to their character
- `.character spell remove Aragorn Magic Missile` - Remove spell from their character
- `.character spell list Aragorn` - List their character's spells

## Implementation Notes

- Follow existing command pattern from `src/commands/roll/cmd.ts`
- Use `DUNGEON_MASTER_ROLE` from `src/env.ts` for permission checking (same pattern as hidden rolls)
- Permission check: `message.member?.roles.cache.has(DUNGEON_MASTER_ROLE)` (must be in server, not DM)
- Use EmbedBuilder for all responses (consistent with existing commands)
- Handle file I/O errors gracefully
- Ensure thread-safe file operations (simple locking or single-threaded assumption)
- Add `data/` directory to `.gitignore` if not already present
- Calculate ability modifiers automatically when scores are set/updated
- For `create`/`update`/`delete`/`permissions`/`levelup`, parse user mentions (`<@userId>`) or user IDs from args
- Players can only view/list/activate characters where `character.userId === message.author.id`
- When players try to update, check if field is in `character.editableFields` array
- Level-up interactive flow (two implementation options):

**Option A: Single command with all args (simpler, recommended for minimal system):**

  - `.character levelup @Player Name <hpRoll>`
  - Example: `.character levelup @Player Aragorn 1d8+2`
  - Bot processes everything in one command
  - HP roll can be dice expression (e.g., "1d8+2") or numeric result
  - Features are automatically looked up from catalogue

**Option B: Multi-step interactive (more complex, requires message collectors):**

  1. DM runs `.character levelup @Player Name`
  2. Bot increments level and responds with prompts
  3. Use Discord.js message collector to wait for responses
  4. Process HP roll and features sequentially

**Recommendation:** Start with Option A for minimal system, can enhance to Option B later if needed.

- For HP rolling in level-up:
  - Parse dice expression from args (e.g., "1d8+2")
  - Use existing roll command logic or create simple dice roller utility
  - Alternatively, accept numeric result directly
  - Add rolled HP to max HP (and optionally to current HP)
- Feature catalogue:
  - Stored in `data/featureCatalogue.json`
  - Organized by source type (classes, subclasses, races, subraces)
  - Each entry has level, name, description, source type, and source name
  - For minimal system: manually editable JSON file (DM can edit directly)
  - Future enhancement: DM commands to add/edit features in catalogue
  - Level-up automatically looks up and adds features from catalogue based on:
    - Character's class and new level
    - Character's subclass and new level (if subclass exists)
    - Character's race and new level (usually only level 1)
    - Character's subrace and new level (if subrace exists, usually only level 1)
  - Features are only added if not already in character's features array (avoid duplicates)
  - Catalogue can start empty - features will only be added if they exist in catalogue
- Spell tracking:
  - Simple string array, no validation
  - Players can manage spells for their own characters
  - DM can manage spells for any character
  - No spell catalogue needed (just tracking what spells character has)
- Consider storing level-up history or at least track when level was last increased
- When creating character, class and race are required (for feature catalogue lookup)

## TODO List

- [ ] Create characterTypes.ts with Character interface and related types
- [ ] Create CharacterError.ts following RollError pattern
- [ ] Create characterStorage.ts with JSON file I/O and character management methods
- [ ] Create character command utils.ts with modifier calculation and formatting functions
- [ ] Create character/cmd.ts with all subcommands (create, view, update, delete, list, active, permissions, levelup)
- [ ] Implement permission toggle system for editable fields
- [ ] Implement interactive level-up system with HP rolling and automatic feature lookup from catalogue
- [ ] Create featureCatalogue.ts with catalogue storage and lookup methods
- [ ] Create initial featureCatalogue.json structure (can start empty or with sample data)
- [ ] Implement spell add/remove/list commands for spell tracking
- [ ] Ensure data/ directory is in .gitignore
