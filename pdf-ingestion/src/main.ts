#!/usr/bin/env node

import { Command } from 'commander';
import path from 'path';
import fs from 'fs/promises';
import { readPdf, detectPdfFormat } from './utils/pdfReader.js';
import { createParser, type ParserType } from './parsers/parserFactory.js';
import { updateMetadata } from './utils/characterBuilder.js';
import type { Character } from './types/characterTypes.js';

const program = new Command();

program
  .name('pdf-ingest')
  .description('Extract D&D 5e character data from PDFs and output JSON')
  .version('1.0.0')
  .argument('<input>', 'Input PDF file path')
  .option('-o, --output <path>', 'Output JSON file path')
  .option('-f, --format <type>', 'PDF format type (dndbeyond|roll20|generic|auto)', 'auto')
  .option('-v, --verbose', 'Verbose logging', false)
  .option('--ocr', 'Enable OCR for scanned PDFs (not yet implemented)', false)
  .action(async (input: string, options) => {
    try {
      const verbose = options.verbose as boolean;
      
      if (verbose) {
        console.log(`Reading PDF: ${input}`);
      }
      
      // Read PDF
      const pdfData = await readPdf(input);
      
      if (verbose) {
        console.log(`PDF loaded: ${pdfData.numPages} pages`);
        console.log(`Detected format: ${detectPdfFormat(pdfData)}`);
      }
      
      // Create parser
      const format = (options.format as ParserType) || 'auto';
      const parser = createParser(format, pdfData);
      
      if (verbose) {
        console.log(`Using parser: ${parser.constructor.name}`);
      }
      
      // Parse character data
      if (verbose) {
        console.log('Extracting character data...');
      }
      
      const character = parser.parse(pdfData);
      
      // Update metadata
      updateMetadata(character, {
        characterName: character.basicInfo.name || 'Unknown'
      });
      
      // Determine output path
      let outputPath = options.output as string | undefined;
      if (!outputPath) {
        const inputPath = path.parse(input);
        outputPath = path.join(inputPath.dir, `${inputPath.name}.json`);
      }
      
      // Write JSON output
      const jsonOutput = JSON.stringify(character, null, 2);
      await fs.writeFile(outputPath, jsonOutput, 'utf-8');
      
      if (verbose) {
        console.log(`Character data extracted successfully!`);
        console.log(`Character: ${character.basicInfo.name}`);
        console.log(`Level: ${character.basicInfo.level}`);
        console.log(`Class: ${character.classes.map(c => `${c.name} ${c.level}`).join(' / ') || 'Unknown'}`);
        console.log(`Race: ${character.race.name || 'Unknown'}`);
      }
      
      console.log(`Output written to: ${outputPath}`);
      process.exit(0);
    } catch (error) {
      console.error('Error:', error instanceof Error ? error.message : 'Unknown error');
      if (options.verbose) {
        console.error(error);
      }
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();
