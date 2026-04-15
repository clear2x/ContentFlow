/**
 * ContentFlow CLI: tts - Text-to-speech synthesis
 *
 * Usage: npx tsx src/cli/index.ts tts --text "你好世界" [options]
 */

import fs from "node:fs";
import path from "node:path";
import { TtsService } from "../../pipeline/TtsService";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow tts - Text-to-speech synthesis",
    "",
    "Usage: npx tsx src/cli/index.ts tts --text <text> [options]",
    "",
    "Options:",
    "  --text <string>        Text to synthesize (required)",
    "  --output <path>        Output WAV file path",
    "  --voice <id>           Voice ID or voice design description",
    "  --backend <name>       TTS backend: voxcpm / edge / kokoro (default: voxcpm)",
    "  --control <desc>       Voice design control (VoxCPM2 only)",
    "  --speed <number>       Speech speed multiplier (default: 1.0)",
    "",
    "Output: WAV file + JSON { audioPath, durationSeconds }",
    "",
  ].join("\n"));
}

export async function runTts(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const text = requireString(args, "text");

  // Apply backend override
  if (args.backend && typeof args.backend === "string") {
    defaultConfig.tts.backend = args.backend as typeof defaultConfig.tts.backend;
  }

  const service = new TtsService(defaultConfig.tts);

  const outputPath = optionalString(args, "output", `projects/tts_${Date.now()}.wav`);

  process.stderr.write(`TTS: synthesizing ${text.length} chars with ${defaultConfig.tts.backend}...\n`);

  const result = await service.synthesize(text, {
    outputPath,
    voice: typeof args.voice === "string" ? args.voice : undefined,
    control: typeof args.control === "string" ? args.control : undefined,
    speed: args.speed ? parseFloat(args.speed as string) : undefined,
  });

  process.stderr.write(`Done: ${result.audioPath} (${result.durationSeconds.toFixed(2)}s)\n`);

  // Output JSON for agent consumption
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
