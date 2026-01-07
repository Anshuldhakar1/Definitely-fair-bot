# Discord Bot

A Discord bot built with TypeScript, Bun, and Discord.js featuring advanced dice rolling capabilities.

## Installation

To install dependencies:

```bash
bun install
```

## Running

To run the bot:

```bash
bun run dev
```

For production:

```bash
bun run prod
```

## Commands

### Roll Command

The bot's main feature is the `.roll` command, which allows you to roll dice using standard tabletop RPG notation with advanced modifiers.

#### Basic Usage

```
.roll <dice_expression>
```

#### Basic Examples

- `.roll 1d20` - Roll a single 20-sided die
- `.roll 2d6` - Roll two 6-sided dice
- `.roll d100` - Roll a 100-sided die (1d100)
- `.roll 3d6+5` - Roll three 6-sided dice and add 5
- `.roll 2d10-3` - Roll two 10-sided dice and subtract 3

#### Advanced Features

**Advantage/Disadvantage** (d20 only):
- `.roll d20adv` - Roll with advantage (rolls 2d20, keeps higher)
- `.roll d20dis` - Roll with disadvantage (rolls 2d20, keeps lower)
- `.roll d20adv+5` - Roll with advantage and add 5

**Keep/Drop Dice**:
- `.roll 4d6kh2` - Roll 4d6, keep highest 2
- `.roll 4d6kl2` - Roll 4d6, keep lowest 2
- `.roll 5d20dh1` - Roll 5d20, drop highest 1
- `.roll 5d20dl1` - Roll 5d20, drop lowest 1

**Exploding Dice**:
- `.roll 4d6!` - Roll 4d6, reroll any dice that roll maximum (6)
- `.roll 4d6!kh2` - Roll 4d6 with explosion, keep highest 2

**Hidden Rolls**:
- `.roll d20+5 -h` - Roll privately (result sent via DM)
- `.roll 2d6 -h` - Hidden roll for secret checks

**Complex Expressions**:
- `.roll 2d6+1d4+3` - Multiple dice types with modifier
- `.roll 4d6!kh2+5` - Exploding dice, keep highest, with modifier

#### Modifier Reference

| Modifier | Description | Example |
|----------|-------------|---------|
| `adv` | Advantage (d20 only, rolls 2, keeps higher) | `d20adv` |
| `dis` | Disadvantage (d20 only, rolls 2, keeps lower) | `d20dis` |
| `kh<n>` | Keep highest N dice | `4d6kh2` |
| `kl<n>` | Keep lowest N dice | `4d6kl2` |
| `dh<n>` | Drop highest N dice | `5d20dh1` |
| `dl<n>` | Drop lowest N dice | `5d20dl1` |
| `!` | Explode (reroll on max value) | `4d6!` |
| `+<n>` | Add modifier | `d20+5` |
| `-<n>` | Subtract modifier | `d20-3` |
| `-h` | Hidden roll (DM only) | `d20 -h` |

#### Limits

- Maximum 100 dice per term
- Maximum 1000 sides per die
- Maximum 50 terms per expression
- Advantage/disadvantage only works with d20
- Advantage/disadvantage requires 1 or 2 dice

#### Notes

- Whitespace is optional in dice expressions
- Multiple modifiers can be combined (e.g., `4d6!kh2`)
- Invalid expressions will return an error message
- Hidden rolls (`-h`) are sent via direct message

## Development

This project was created using `bun init` in bun v1.3.5. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

### Testing

Run tests with:

```bash
bun test
```

### Building

Build TypeScript:

```bash
bun run build
```
