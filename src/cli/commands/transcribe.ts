/**
 * ContentFlow CLI: transcribe - Audio transcription with word-level timestamps
 *
 * Usage: npx tsx src/cli/index.ts transcribe --input audio.wav [options]
 */

import { WhisperTranscriber } from "../../pipeline/WhisperTranscriber";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow transcribe - Audio transcription to word-level timestamps",
    "",
    "Usage: npx tsx src/cli/index.ts transcribe --input <audio.wav> [options]",
    "",
    "Options:",
    "  --input <path>         Input WAV file (required)",
    "  --output <path>        Output JSON file path",
    "  --language <code>      Language hint (e.g. zh, en)",
    "",
    "Output: JSON array of { word, start, end } timestamps",
    "",
  ].join("\n"));
}

export async function runTranscribe(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const inputPath = requireString(args, "input");
  const outputPath = optionalString(args, "output", inputPath.replace(/\.wav$/, "-words.json"));

  const transcriber = new WhisperTranscriber();

  process.stderr.write(`Transcribing: ${inputPath}...\n`);

  const words = await transcriber.transcribe(inputPath, {
    language: typeof args.language === "string" ? args.language : undefined,
  });

  const fs = await import("node:fs");
  fs.mkdirSync(require("node:path").dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(words, null, 2), "utf-8");

  process.stderr.write(`Done: ${words.length} words → ${outputPath}\n`);
  process.stdout.write(JSON.stringify({ words, outputPath, wordCount: words.length }, null, 2) + "\n");
}
