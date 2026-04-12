/**
 * CLI entry point for the ContentFlow video pipeline.
 *
 * Usage:
 *   npx tsx src/pipeline/run.ts --topic "Ollama guide" --style apple-tech
 *   npx tsx src/pipeline/run.ts --topic "React hooks" --force
 *   npx tsx src/pipeline/run.ts --topic "TypeScript generics" --output ./my-project
 *   npx tsx src/pipeline/run.ts --topic "Short clip" --profile 1080p-portrait
 *   npx tsx src/pipeline/run.ts --topic "WebM export" --format webm
 *   npx tsx src/pipeline/run.ts --list-profiles
 *
 * Flags:
 *   --topic          (required) Video topic string
 *   --style          (optional) Style preset name (default: "apple-tech")
 *   --force          (optional) Ignore existing artifacts, re-run all stages
 *   --output         (optional) Override project output directory
 *   --segments       (optional) Target number of script segments
 *   --profile        (optional) Render profile name (e.g. "1080p-portrait", "4k-landscape")
 *   --format         (optional) Output format shorthand: mp4, webm, gif
 *   --list-profiles  (optional) List all available render profiles and exit
 *   --help           Show usage information
 */

import { VideoPipeline } from "./VideoPipeline";
import type { PipelineRunConfig } from "./VideoPipeline";
import { defaultConfig } from "../config";
import { getProfile, listProfiles } from "../config/render-profiles";
import type { RenderProfile } from "../config/render-profiles";

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

interface ParsedArgs {
  topic?: string;
  style?: string;
  force?: boolean;
  output?: string;
  segments?: number;
  help?: boolean;
  profile?: string;
  format?: string;
  listProfiles?: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = {};

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];

    switch (arg) {
      case "--topic":
        args.topic = argv[++i];
        break;
      case "--style":
        args.style = argv[++i];
        break;
      case "--force":
        args.force = true;
        break;
      case "--output":
        args.output = argv[++i];
        break;
      case "--segments":
        args.segments = parseInt(argv[++i] ?? "", 10);
        break;
      case "--profile":
        args.profile = argv[++i];
        break;
      case "--format":
        args.format = argv[++i];
        break;
      case "--list-profiles":
        args.listProfiles = true;
        break;
      case "--help":
      case "-h":
        args.help = true;
        break;
    }
  }

  return args;
}

function printUsage(): void {
  process.stderr.write(
    [
      "ContentFlow Video Pipeline",
      "",
      "Usage:",
      '  npx tsx src/pipeline/run.ts --topic "Ollama guide" --style apple-tech',
      '  npx tsx src/pipeline/run.ts --topic "React hooks" --force',
      '  npx tsx src/pipeline/run.ts --topic "Short clip" --profile 1080p-portrait',
      '  npx tsx src/pipeline/run.ts --topic "WebM export" --format webm',
      "",
      "Options:",
      "  --topic <string>       Video topic (required)",
      '  --style <name>         Style preset (default: "apple-tech")',
      "  --force                Ignore existing artifacts, re-run all stages",
      "  --output <path>        Override project output directory",
      "  --segments <number>    Target number of script segments",
      "  --profile <name>       Render profile (e.g. 1080p-portrait, 4k-landscape)",
      "  --format <format>      Output format shorthand: mp4, webm, gif",
      "  --list-profiles        List all available render profiles",
      "  --help, -h             Show this help message",
      "",
      "Available Profiles:",
      ...listProfiles().map((p) => `  ${p.name.padEnd(20)} ${p.displayName}`),
      "",
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------
// Progress formatting
// ---------------------------------------------------------------------------

function formatProgress(stage: number, total: number, name: string, message: string): string {
  return `[Stage ${stage}/${total}] ${name}: ${message}`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = parseArgs(process.argv);

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  // --list-profiles: print available profiles and exit
  if (args.listProfiles) {
    process.stderr.write("Available render profiles:\n\n");
    for (const p of listProfiles()) {
      process.stderr.write(`  ${p.name.padEnd(20)} ${p.displayName}\n`);
    }
    process.exit(0);
  }

  if (!args.topic || args.topic.trim().length === 0) {
    process.stderr.write("Error: --topic is required and must be a non-empty string.\n\n");
    printUsage();
    process.exit(1);
  }

  // Resolve render profile from --profile or --format flags
  let renderProfile: RenderProfile | undefined;
  if (args.profile) {
    renderProfile = getProfile(args.profile);
  } else if (args.format) {
    // --format shorthand: map format to a default profile
    const formatProfileMap: Record<string, string> = {
      mp4: "1080p-landscape",
      webm: "webm-1080p",
      gif: "1080p-landscape", // GIF uses a base profile for dimensions, then converts
    };
    const profileName = formatProfileMap[args.format];
    if (!profileName) {
      process.stderr.write(`Error: Unknown format "${args.format}". Supported: mp4, webm, gif\n`);
      process.exit(1);
    }
    // For GIF format, create a modified profile
    if (args.format === "gif") {
      const base = getProfile(profileName);
      renderProfile = { ...base, format: "gif", name: "gif-1080p", displayName: "GIF 1080p" };
    } else {
      renderProfile = getProfile(profileName);
    }
  }

  const config: PipelineRunConfig = {
    topic: args.topic.trim(),
    style: args.style,
    projectDir: args.output,
    forceRestart: args.force,
    segmentCount: args.segments,
    renderProfile,
  };

  process.stderr.write(`ContentFlow Pipeline: "${config.topic}"\n`);
  process.stderr.write(`Style: ${config.style ?? "apple-tech"}\n`);
  if (renderProfile) {
    process.stderr.write(`Profile: ${renderProfile.displayName} (${renderProfile.width}x${renderProfile.height})\n`);
  }
  process.stderr.write("---\n");

  const pipeline = new VideoPipeline(defaultConfig);

  try {
    const result = await pipeline.run(config, (stage, total, name, message) => {
      process.stderr.write(`${formatProgress(stage, total, name, message)}\n`);
    });

    process.stderr.write("---\n");
    process.stderr.write(`Pipeline complete!\n`);
    process.stderr.write(`  Project ID: ${result.projectId}\n`);
    process.stderr.write(`  Project Dir: ${result.projectDir}\n`);
    process.stderr.write(`  Output: ${result.outputPath}\n`);
    process.stderr.write(`  Stages:\n`);
    for (const stage of result.stages) {
      const duration = stage.durationMs > 0 ? ` (${stage.durationMs}ms)` : "";
      process.stderr.write(`    - ${stage.name}: ${stage.status}${duration}\n`);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    process.stderr.write(`\nPipeline failed: ${message}\n`);
    process.exit(1);
  }
}

main();
