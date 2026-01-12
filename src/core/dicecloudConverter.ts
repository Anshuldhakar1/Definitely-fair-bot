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
            ability: skillAbilities[skillName] || 'STR',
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
 * Helper function to extract numeric value from DiceCloud property
 */
function extractValue(prop: any): number | null {
    if (typeof prop === 'number') return prop;
    if (prop?.value !== undefined) {
        if (typeof prop.value === 'number') return prop.value;
        if (prop.value?.value !== undefined && typeof prop.value.value === 'number') return prop.value.value;
    }
    if (prop?.total !== undefined && typeof prop.total === 'number') return prop.total;
    if (prop?.baseValue?.value !== undefined && typeof prop.baseValue.value === 'number') return prop.baseValue.value;
    
    return null;
}

/**
 * Helper function to extract string value from DiceCloud property
 */
function extractStringValue(prop: any): string | null {
    if (typeof prop === 'string') return prop;
    if (prop?.value !== undefined) {
        if (typeof prop.value === 'string') return prop.value;
        if (prop.value?.value !== undefined && typeof prop.value.value === 'string') return prop.value.value;
    }
    if (prop?.calculation && typeof prop.calculation === 'string') {
        // Remove quotes from calculation strings like "\"human\""
        const match = prop.calculation.match(/"([^"]+)"/);
        if (match) return match[1];
    }
    return null;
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
    
    // Parse creatureProperties array
    const properties = dicecloudData.creatureProperties || [];
  
    // Basic Info
    if (dicecloudData.name) character.basicInfo.name = dicecloudData.name;
    if (dicecloudData.level !== undefined) character.basicInfo.level = dicecloudData.level;
    if (dicecloudData.xp !== undefined) {
        character.basicInfo.experiencePoints = dicecloudData.xp;
    } else if (dicecloudData.denormalizedStats?.xp !== undefined) {
        character.basicInfo.experiencePoints = dicecloudData.denormalizedStats.xp;
    }
  
    // Extract additional basic info from properties
    for (const prop of properties) {
        if (prop.type === 'constant' || prop.type === 'attribute') {
            const varName = prop.variableName?.toLowerCase();
            if (varName === 'background') {
                const bg = extractStringValue(prop) || prop.name;
                if (bg) character.basicInfo.background = bg;
            } else if (varName === 'alignment') {
                const align = extractStringValue(prop);
                if (align) character.basicInfo.alignment = align;
            } else if (varName === 'age') {
                const age = extractValue(prop);
                if (age !== null) character.basicInfo.age = age;
            } else if (varName === 'height') {
                const height = extractStringValue(prop);
                if (height) character.basicInfo.height = height;
            } else if (varName === 'weight') {
                const weight = extractValue(prop);
                if (weight !== null) character.basicInfo.weight = String(weight);
               }
        }
    }
  
    // Background from propertySlot with background tag
    if (!character.basicInfo.background) {
        for (const prop of properties) {
            if (prop.type === 'propertySlot' && prop.slotTags?.includes('background') && prop.name) {
                character.basicInfo.background = prop.name;
                break;
            }
        }
    }
  
    // Ability Scores - look for type: "attribute" with attributeType: "ability"
    const abilityMap: { [key: string]: 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA' } = {
        'strength': 'STR',
        'dexterity': 'DEX',
        'constitution': 'CON',
        'intelligence': 'INT',
        'wisdom': 'WIS',
        'charisma': 'CHA',
    };
  
    for (const prop of properties) {
        if (prop.type === 'attribute' && prop.attributeType === 'ability' && prop.variableName) {
            const abilityKey = abilityMap[prop.variableName.toLowerCase()];
            if (abilityKey) {
                const score = extractValue(prop);
                if (score && score >= 1 && score <= 30) {
                    const modifier = calculateModifier(score);
                    character.abilityScores[abilityKey].base = score;
                    character.abilityScores[abilityKey].modifier = modifier;
                    
                    // Check for saving throw proficiency (look for tags or proficiency field)
                    const saveProf = prop.proficiency > 0 || prop.tags?.includes('savingThrow') || false;
                    character.abilityScores[abilityKey].savingThrow.proficient = saveProf;
                    character.abilityScores[abilityKey].savingThrow.modifier = modifier + (saveProf ? character.proficiencyBonus : 0);
                }
            }
        }
    }
  
    // Classes - look for type: "class"
    const classes: any[] = [];
    for (const prop of properties) {
        if (prop.type === 'class' && prop.name) {
            classes.push({
                name: prop.name,
                level: prop.level || 1,
                subclass: prop.subclass || undefined,
                hitDice: getHitDiceForClass(prop.name),
                hitDiceUsed: 0,
            });
        }
    }
    if (classes.length > 0) {
        character.classes = classes;
        const totalLevel = classes.reduce((sum, cls) => sum + (cls.level || 1), 0);
        character.basicInfo.level = totalLevel;
    }
  
    // Race - look for type: "constant" with variableName: "race"
    for (const prop of properties) {
        if (prop.type === 'constant' && prop.variableName === 'race') {
            const raceName = extractStringValue(prop);
            if (raceName) {
                character.race.name = raceName;
            }
        }
        // Subrace
        if (prop.type === 'constant' && prop.variableName === 'subRace') {
            const subraceName = extractStringValue(prop);
            if (subraceName) {
                character.race.subrace = subraceName;
            }
        }
    }
  
    // Proficiency Bonus
    for (const prop of properties) {
        if (prop.variableName === 'proficiencyBonus') {
            const profBonus = extractValue(prop);
            if (profBonus !== null) {
                character.proficiencyBonus = profBonus;
                break;
            }
        }
    }
    // Fallback: calculate from level
    if (character.proficiencyBonus === 2 && character.basicInfo.level) {
        character.proficiencyBonus = Math.ceil(character.basicInfo.level / 4) + 1;
    }
  
    // Skills - look for type: "skill" with skillType: "skill"
    const skillAbilityMap: { [key: string]: string } = {
        'acrobatics': 'DEX', 'animal handling': 'WIS', 'arcana': 'INT', 'athletics': 'STR',
        'deception': 'CHA', 'history': 'INT', 'insight': 'WIS', 'intimidation': 'CHA',
        'investigation': 'INT', 'medicine': 'WIS', 'nature': 'INT', 'perception': 'WIS',
        'performance': 'CHA', 'persuasion': 'CHA', 'religion': 'INT', 'sleight of hand': 'DEX',
        'stealth': 'DEX', 'survival': 'WIS'
    };
  
    for (const prop of properties) {
        if (prop.type === 'skill' && prop.skillType === 'skill' && prop.name) {
            const skillName = prop.name;
            if (character.skills[skillName]) {
                const ability = prop.ability ? prop.ability.toUpperCase() : 
                            (skillAbilityMap[skillName.toLowerCase()] || character.skills[skillName].ability);
                const proficiency = prop.proficiency || 0;
                const proficient = proficiency > 0;
                const expertise = proficiency >= 2;
                const modifier = extractValue(prop) || 0;
                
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
    const langProficiencies: string[] = [];
    const abilityProficiencies: string[] = [];
    const armorProficiencies: string[] = [];
    const weaponProficiencies: string[] = [];
    const toolProficiencies: string[] = [];
    const savingThrowProficiencies: string[] = [];

    dicecloudData.creatureProperties.forEach((prop: any) => { 

        if (prop.skillType) {
            switch (prop.skillType.toLowerCase()) {
                case 'language':
                    langProficiencies.push(prop.variableName);
                    break;
                case 'tool':
                    toolProficiencies.push(prop.variableName);
                    break;
                case 'weapon':
                    weaponProficiencies.push(prop.variableName);
                    break;
                case 'armor':
                    armorProficiencies.push(prop.variableName);
                    break;
                case 'skill':
                    abilityProficiencies.push(prop.variableName);
                    break;
                case 'save':
                    savingThrowProficiencies.push(prop.variableName);
                    break;
                default:
                    break;
            }
                
        }

        // if (prop.skillType) {
        //     console.log(prop);
        // }

        // const stringProp = JSON.stringify(prop);
        // if (stringProp.includes(`"skillType": "language"`)) {
        //     // console.log(prop);
        //     // // if (Array.isArray(prop.stats)) {
        //     // //     langProficiencies.push(...prop.stats);
        //     // // }
        //     // langProficiencies.push(prop.name);
        //     if (prop.skillType) {
        //         if (prop.skillType === "language") {
        //             langProficiencies.push(prop.name);
        //         }
        //     }

        // } else if (stringProp.includes(`"type":"proficiency"`)) {
        //     if (Array.isArray(prop.stats)) {
        //         if (prop.stats.length === 1) {
        //             // if (prop.stats[0].includes("Tool")) {
        //             //     toolProficiencies.push(...prop.stats);
        //             // } else {
        //                 abilityProficiencies.push(...prop.stats);
        //             // }
        //         } else {
        //             const profs: string[] = [...prop.stats];

        //             for (const prof of profs) {
        //                 if (prof.includes("Armor")) {
        //                     armorProficiencies.push(prof);
        //                 } else if (prof.includes("Weapon")) {
        //                     weaponProficiencies.push(prof);
        //                 } else if (prof.includes("Save")) {
        //                     savingThrowProficiencies.push(prof);
        //                 } 
        //             }
        //         }
        //     }
        // }
    });

    console.log("Languages: ", langProficiencies);
    console.log("Abilities: ", abilityProficiencies);
    console.log("Armors: ", armorProficiencies);
    console.log("Weapons: ", weaponProficiencies);
    console.log("Tools: ", toolProficiencies);
    console.log("Saving Throws: ", savingThrowProficiencies);

    // if (dicecloudData.proficiencies) {
    //     if (dicecloudData.proficiencies.armor) {
    //         character.proficiencies.armor = Array.isArray(dicecloudData.proficiencies.armor) 
    //         ? dicecloudData.proficiencies.armor 
    //         : [];
    //     }
    //     if (dicecloudData.proficiencies.weapons) {
    //         character.proficiencies.weapons = Array.isArray(dicecloudData.proficiencies.weapons)
    //         ? dicecloudData.proficiencies.weapons
    //         : [];
    //     }
    //     if (dicecloudData.proficiencies.tools) {
    //         character.proficiencies.tools = Array.isArray(dicecloudData.proficiencies.tools)
    //         ? dicecloudData.proficiencies.tools
    //         : [];
    //     }
    //     if (dicecloudData.proficiencies.languages) {
    //         character.proficiencies.languages = Array.isArray(dicecloudData.proficiencies.languages)
    //         ? dicecloudData.proficiencies.languages
    //         : [];
    //     }
    // }
  
    // Combat Stats
    // Hit Points
    for (const prop of properties) {
        if (prop.variableName === 'hitPoints') {
            const hp = extractValue(prop);
            if (hp !== null) {
                character.combat.hitPoints.max = hp;
                character.combat.hitPoints.current = hp; // Default to max, can be updated later
            }
        }
    }
  
    // Death saves from creature object
    if (dicecloudData.deathSave) {
        character.combat.deathSaves.successes = dicecloudData.deathSave.pass || 0;
        character.combat.deathSaves.failures = dicecloudData.deathSave.fail || 0;
    }
  
    // Armor Class - look for variableName: "armorClass" or "ac"
    for (const prop of properties) {
        if (prop.variableName === 'armorClass' || prop.variableName === 'ac') {
            const ac = extractValue(prop);
            if (ac !== null) {
                character.combat.armorClass.total = ac;
            }
        }
    }
  
    // Speed - look for variableName: "speed"
    for (const prop of properties) {
        if (prop.variableName === 'speed') {
            const speed = extractValue(prop);
            if (speed !== null) {
                character.combat.speed.total = speed;
                character.combat.speed.base = speed;
            }
        }
    }
  
    // Initiative - look for variableName: "initiative"
    for (const prop of properties) {
        if (prop.variableName === 'initiative') {
            const initiative = extractValue(prop);
            if (initiative !== null) {
                character.combat.initiative.modifier = initiative;
                character.combat.initiative.total = initiative;
            }
        }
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
