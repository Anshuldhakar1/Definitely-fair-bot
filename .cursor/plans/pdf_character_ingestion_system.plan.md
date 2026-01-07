---
name: PDF Character Ingestion System
overview: Create a standalone PDF-to-JSON ingestion program and integrate it with the Discord bot's character system. The bot will download PDFs from URLs provided by users, process them through the ingestion program, and import the resulting character data.
todos: []
---

# PDF Character Ingestion System

## Overview

This plan implements a two-part system:

1. **Standalone PDF Ingestion Program**: A CLI tool that extracts D&D 5e character data from PDFs and outputs JSON
2. **Bot Character Ingest Feature**: Discord command that downloads PDFs from URLs, processes them via the ingestion program, and imports characters

## Architecture

```mermaid
flowchart TD
    User[User uploads PDF externally] --> Link[User provides PDF URL to bot]
    Link --> Bot[Bot receives .character ingest command]
    Bot --> Download[Bot downloads PDF from URL]
    Download --> Temp[Save to temp directory]
    Temp --> Execute[Execute PDF ingestion program]
    Execute --> Process[PDF program extracts data]
    Process --> JSON[Output JSON file]
    JSON --> Parse[Bot parses JSON]
    Parse --> Validate[Validate character data]
    Validate --> Store[Store character in bot storage]
    Store --> Confirm[Confirm success to user]
```

## Part 1: Standalone PDF Ingestion Program

### Location

`pdf-ingestion/` directory (separate from bot codebase)

### Technology Stack

- **Language**: Node.js/TypeScript (consistent with bot environment, no Python available)
- **PDF Parsing**: 
  - Primary: `pdf-parse` (simple text extraction)
  - Alternative: `pdfjs-dist` (Mozilla's PDF.js, more powerful but larger)
  - Alternative: `pdf-lib` (for form field extraction)
- **OCR Support** (optional): `tesseract.js` (pure JavaScript OCR) or `node-tesseract-ocr` (requires Tesseract binary) for scanned PDFs

### Program Structure

```
pdf-ingestion/
  src/
    main.ts
    parsers/
      dndBeyondParser.ts
      roll20Parser.ts
      genericParser.ts
    extractors/
      abilityScores.ts
      skills.ts
      combat.ts
      spells.ts
      equipment.ts
    utils/
      pdfReader.ts
      textExtractor.ts
      ocr.ts
  package.json
  tsconfig.json
  README.md
```

### CLI Interface

```bash
# Basic usage
pdf-ingest <input.pdf> [--output <output.json>] [--format <dndbeyond|roll20|auto>]

# Options
--output, -o    Output JSON file path (default: <input>.json)
--format, -f    PDF format type (default: auto-detect)
--verbose, -v   Verbose logging
--ocr           Enable OCR for scanned PDFs
```

### Output Format

The program outputs JSON matching the character schema defined in `CHARACTER_SYSTEM_SIMPLIFIED_PLAN.md`, specifically:

- Must match the `Character` interface structure
- Include all required fields from the schema
- Handle missing/partial data gracefully (use defaults or null)

### Implementation Strategy

1. **PDF Format Detection**

   - Analyze PDF structure/metadata
   - Identify format (D&D Beyond, Roll20, generic)
   - Route to appropriate parser

2. **Text Extraction**

   - Extract text from PDF pages
   - Handle form fields if present
   - Fallback to OCR for scanned PDFs

3. **Data Extraction**

   - Parse ability scores, skills, combat stats
   - Extract class/race information
   - Parse spell lists and equipment
   - Handle multiclassing

4. **Data Mapping**

   - Map extracted data to character schema
   - Calculate derived values (modifiers, AC, etc.)
   - Validate extracted data ranges

5. **JSON Output**

   - Generate JSON matching character schema
   - Include metadata (version, timestamps)
   - Handle errors gracefully with partial data

### Error Handling

- Invalid PDF format → Error message, exit code 1
- Unsupported PDF type → Warning, attempt generic parsing
- Missing required fields → Use defaults or null, log warnings
- Extraction failures → Partial JSON with available data

## Part 2: Bot Character Ingest Feature

### Command Structure

```
.character ingest <pdf_url> [--name <character_name>]
```

### Implementation Files

- `src/commands/character/cmd.ts` - Main command router
- `src/commands/character/ingest.ts` - PDF ingestion logic
- `src/commands/character/import.ts` - JSON import logic (reuse)
- `src/core/pdfProcessor.ts` - PDF processing utilities
- `src/core/characterStorage.ts` - Character storage (from plan)

### Workflow

1. **Command Parsing**

   - Extract PDF URL from command
   - Validate URL format
   - Extract optional character name

2. **PDF Download**

   - Download PDF from URL to temp directory
   - Validate file is PDF (MIME type, extension)
   - Handle download errors (timeout, 404, etc.)

3. **PDF Processing**

   - Execute PDF ingestion program: `pdf-ingest <temp_file> --output <temp_json>`
   - Wait for process completion
   - Read JSON output file
   - Handle process errors (non-zero exit code)

4. **Character Import**

   - Parse JSON output
   - Validate against character schema
   - Auto-calculate missing derived values
   - Store character (reuse import logic)

5. **User Feedback**

   - Success: Confirm character imported, show summary
   - Partial success: Warn about missing data
   - Failure: Clear error message with details

### Integration Points

**PDF Ingestion Program Execution**

```typescript
// src/core/pdfProcessor.ts
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { tmpdir } from 'os';
import fs from 'fs/promises';

const execAsync = promisify(exec);

async function processPdf(pdfPath: string): Promise<Character> {
  const jsonPath = path.join(tmpdir(), `character_${Date.now()}.json`);
  
  // Execute PDF ingestion program (Node.js script)
  // Assumes pdf-ingestion program is installed and accessible
  const command = `node pdf-ingestion/dist/main.js "${pdfPath}" --output "${jsonPath}"`;
  
  try {
    const { stdout, stderr } = await execAsync(command, { timeout: 60000 });
    
    if (stderr && !stderr.includes('warning')) {
      throw new Error(`PDF processing failed: ${stderr}`);
    }
    
    // Read and parse JSON
    const jsonData = await fs.readFile(jsonPath, 'utf-8');
    const character = JSON.parse(jsonData) as Character;
    
    // Clean up temp JSON file
    await fs.unlink(jsonPath).catch(() => {});
    
    return character;
  } catch (error) {
    // Clean up on error
    await fs.unlink(jsonPath).catch(() => {});
    throw error;
  }
}
```

**URL Download**

```typescript
// src/core/pdfProcessor.ts
async function downloadPdf(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to download PDF: ${response.statusText}`);
  
  const contentType = response.headers.get('content-type');
  if (!contentType?.includes('pdf')) {
    throw new Error('URL does not point to a PDF file');
  }
  
  const tempPath = path.join(tmpdir(), `pdf_${Date.now()}.pdf`);
  const buffer = await response.arrayBuffer();
  await fs.writeFile(tempPath, Buffer.from(buffer));
  
  return tempPath;
}
```

### Error Handling

- **Invalid URL**: "Invalid URL format. Please provide a valid PDF URL."
- **Download Failed**: "Failed to download PDF: [error details]"
- **Not a PDF**: "The URL does not point to a PDF file."
- **Processing Failed**: "Failed to extract character data from PDF. [error details]"
- **Invalid Character Data**: "Extracted data is invalid: [validation errors]"
- **Storage Failed**: "Failed to save character: [error details]"

### Security Considerations

- Validate URLs (whitelist domains or validate format)
- Sanitize file paths
- Limit file sizes (e.g., max 10MB PDFs)
- Timeout on downloads (e.g., 30 seconds)
- Clean up temp files after processing
- Validate PDF ingestion program output before parsing

## File Structure

```
DiscordBot/
  src/
    commands/
      character/
        cmd.ts              # Command router
        ingest.ts           # PDF ingestion command
        import.ts           # JSON import (existing)
        export.ts           # JSON export (existing)
        view.ts             # View character (existing)
        validate.ts         # Character validation
    core/
      pdfProcessor.ts      # PDF download & processing
      characterStorage.ts  # Character file management
    types/
      characterTypes.ts    # Character schema types
    errors/
      CharacterError.ts    # Character-related errors
  pdf-ingestion/           # Standalone program
    src/
      main.ts
      parsers/
      extractors/
      utils/
    package.json
    README.md
  data/
    characters/            # Character storage
    temp/                  # Temporary PDF/JSON files
```

## Implementation Phases

### Phase 0: Git Repository Setup

- [ ] Check if git repository exists (run `git status`)
- [ ] If no git repo, initialize: `git init`
- [ ] Create new branch for PDF ingestion feature: `git checkout -b feature/pdf-character-ingestion`
- [ ] Add this plan document to the branch
- [ ] Commit plan: `git add .` and `git commit -m "Add PDF character ingestion system plan"`
- [ ] Verify branch is active and plan is committed

### Phase 1: PDF Ingestion Program (Standalone)

- [ ] Set up project structure
- [ ] Implement PDF text extraction
- [ ] Create format detection
- [ ] Implement D&D Beyond parser
- [ ] Implement generic parser
- [ ] Map extracted data to character schema
- [ ] Add JSON output generation
- [ ] Error handling and logging
- [ ] CLI interface
- [ ] Testing with sample PDFs

### Phase 2: Bot Integration

- [ ] Create `pdfProcessor.ts` with download logic
- [ ] Implement PDF ingestion command
- [ ] Integrate with character storage
- [ ] Add URL validation
- [ ] Error handling and user feedback
- [ ] Temp file cleanup
- [ ] Testing with various PDF URLs

### Phase 3: Validation & Polish

- [ ] Character data validation
- [ ] Auto-calculation of derived values
- [ ] Partial data handling
- [ ] User feedback improvements
- [ ] Documentation
- [ ] Error message refinement

## Dependencies

### PDF Ingestion Program

- **Node.js**: `pdf-parse` or `pdfjs-dist` for PDF parsing
- **OCR** (optional): `tesseract.js` (pure JS) or `node-tesseract-ocr` (requires Tesseract binary)
- **CLI**: `commander` or `yargs` for command-line argument parsing
- **TypeScript**: Type definitions for PDF libraries

### Bot

- `discord.js` (existing)
- Native `fetch` (Node.js 18+) or `node-fetch` for URL downloads
- `child_process` (Node.js built-in) for executing PDF ingestion program
- File system utilities (`fs/promises`, existing)

## Testing Strategy

1. **PDF Ingestion Program**

   - Test with D&D Beyond exported PDFs
   - Test with Roll20 exported PDFs
   - Test with generic character sheet PDFs
   - Test error cases (invalid PDFs, corrupted files)

2. **Bot Integration**

   - Test URL download (valid PDFs, invalid URLs, non-PDFs)
   - Test PDF processing pipeline
   - Test character import from processed JSON
   - Test error handling and user feedback

## Notes

- The PDF ingestion program must be Node.js/TypeScript based (no Python available on bot server)
- The program should be executable independently for testing/debugging: `node pdf-ingestion/dist/main.js <input.pdf>`
- Consider adding `--verbose` flag to PDF program for debugging
- Bot should clean up temp files after processing (success or failure)
- Consider rate limiting PDF processing to prevent abuse
- PDF parsing accuracy will vary by PDF format - document known limitations
- The PDF ingestion program can be built/compiled separately or run directly with `tsx`/`ts-node` if preferred
- Consider packaging the PDF ingestion program as a separate npm package for easier deployment