# PDF Character Ingestion

Standalone CLI tool to extract D&D 5e character data from PDFs and output JSON.

## Installation

```bash
npm install
npm run build
```

## Usage

```bash
# Basic usage
node dist/main.js <input.pdf> [--output <output.json>] [--format <dndbeyond|roll20|auto>]

# Options
--output, -o    Output JSON file path (default: <input>.json)
--format, -f    PDF format type (default: auto-detect)
--verbose, -v   Verbose logging
--ocr           Enable OCR for scanned PDFs
```

## Development

```bash
# Run with tsx (no build needed)
npm run dev <input.pdf> [options]

# Build
npm run build

# Run built version
npm start <input.pdf> [options]
```

## Output

The program outputs JSON matching the D&D 5e character schema defined in the main bot's character system.
