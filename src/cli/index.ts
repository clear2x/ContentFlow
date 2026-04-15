/**
 * ContentFlow CLI - Universal skill-based video generation toolkit.
 *
 * Each pipeline stage is exposed as a standalone subcommand that any
 * AI agent (Claude Code, Codex, OpenClaw, etc.) can invoke.
 *
 * Usage:
 *   npx tsx src/cli/index.ts <command> [options]
 *
 * Commands:
 *   generate    Full pipeline: topic → script → TTS → render → video
 *   tts         Synthesize text to speech (WAV)
 *   transcribe  Transcribe audio to word-level timestamps
 *   mix         Mix voiceover audio with background music
 *   scenes      Generate scene list from video script
 *   timeline    Build frame-accurate timeline from scenes
 *   render      Render timeline to video (MP4/WebM)
 *   preview     Open Remotion Studio for preview
 *   help        Show usage information
 */

import { runGenerate } from "./commands/generate";
import { runTts } from "./commands/tts";
import { runTranscribe } from "./commands/transcribe";
import { runMix } from "./commands/mix";
import { runScenes } from "./commands/scenes";
import { runTimeline } from "./commands/timeline";
import { runRender } from "./commands/render";

type Command = "generate" | "tts" | "transcribe" | "mix" | "scenes" | "timeline" | "render" | "preview" | "help";

const COMMANDS: Command[] = ["generate", "tts", "transcribe", "mix", "scenes", "timeline", "render", "preview", "help"];

function printHelp(): void {
  process.stderr.write([
    "ContentFlow - AI Video Generation Toolkit",
    "",
    "Usage: npx tsx src/cli/index.ts <command> [options]",
    "",
    "Commands:",
    "  generate    Full pipeline: topic → script → TTS → render → video",
    "  tts         Synthesize text to speech (WAV)",
    "  transcribe  Transcribe audio to word-level timestamps",
    "  mix         Mix voiceover audio with background music",
    "  scenes      Generate scene list from video script JSON",
    "  timeline    Build frame-accurate timeline from scenes",
    "  render      Render timeline to video (MP4/WebM)",
    "  preview     Open Remotion Studio for preview",
    "  help        Show this help message",
    "",
    "Use 'npx tsx src/cli/index.ts <command> --help' for command-specific options.",
    "",
  ].join("\n"));
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0] as Command | undefined;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    process.exit(0);
  }

  if (!COMMANDS.includes(command)) {
    process.stderr.write(`Unknown command: "${command}"\n\n`);
    printHelp();
    process.exit(1);
  }

  // Pass remaining args (after command name) to the subcommand
  const commandArgs = args.slice(1);

  try {
    switch (command) {
      case "generate":
        await runGenerate(commandArgs);
        break;
      case "tts":
        await runTts(commandArgs);
        break;
      case "transcribe":
        await runTranscribe(commandArgs);
        break;
      case "mix":
        await runMix(commandArgs);
        break;
      case "scenes":
        await runScenes(commandArgs);
        break;
      case "timeline":
        await runTimeline(commandArgs);
        break;
      case "render":
        await runRender(commandArgs);
        break;
      case "preview":
        // Delegate to remotion studio
        process.stderr.write("Starting Remotion Studio...\n");
        process.stderr.write("Run: npm run dev\n");
        process.exit(0);
        break;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    process.stderr.write(`Error: ${message}\n`);
    process.exit(1);
  }
}

main();
