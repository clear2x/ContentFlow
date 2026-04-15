/**
 * ContentFlow CLI: mix - Audio mixing (voiceover + BGM)
 *
 * Usage: npx tsx src/cli/index.ts mix --project ./projects/my-project [options]
 */

import { AudioMixer } from "../../pipeline/AudioMixer";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow mix - Mix voiceover audio with background music",
    "",
    "Usage: npx tsx src/cli/index.ts mix --project <dir> [options]",
    "",
    "Options:",
    "  --project <dir>        Project directory containing audio/ (required)",
    "  --bgm <path>           Background music file (MP3/WAV)",
    "  --output <path>        Output mixed.json path",
    "",
    "Output: Mixed audio files + mixed.json with timing data",
    "",
  ].join("\n"));
}

export async function runMix(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const projectDir = requireString(args, "project");

  const fs = await import("node:fs");
  const path = await import("node:path");

  // Load timing.json to get audio timings
  const timingPath = path.join(projectDir, "03-tts", "timing.json");
  if (!fs.existsSync(timingPath)) {
    throw new Error(`timing.json not found: ${timingPath}. Run 'tts' command first.`);
  }

  const audioTimings = JSON.parse(fs.readFileSync(timingPath, "utf-8"));

  const mixer = new AudioMixer();

  process.stderr.write(`Mixing ${audioTimings.length} audio segments...\n`);

  const result = await mixer.mix(audioTimings, projectDir, {
    bgmPath: typeof args.bgm === "string" ? args.bgm : undefined,
  });

  process.stderr.write(`Done: mixed audio → ${projectDir}/audio/\n`);
  process.stdout.write(JSON.stringify({ mixedFiles: result.length, projectDir }, null, 2) + "\n");
}
