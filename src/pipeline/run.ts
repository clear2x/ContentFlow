/**
 * CLI entry point for the ContentFlow video pipeline.
 *
 * Usage:
 *   npx tsx src/pipeline/run.ts --topic "Ollama guide" --style apple-tech
 *   npx tsx src/pipeline/run.ts --topic "React hooks" --force
 *   npx tsx src/pipeline/run.ts --topic "TypeScript generics" --output ./my-project
 *
 * Flags:
 *   --topic    (required) Video topic string
 *   --style    (optional) Style preset name (default: "apple-tech")
 *   --force    (optional) Ignore existing artifacts, re-run all stages
 *   --output   (optional) Override project output directory
 *   --segments (optional) Target number of script segments
 *   --help     Show usage information
 */

import { VideoPipeline } from "./VideoPipeline";
import type { PipelineRunConfig } from "./VideoPipeline";
import { defaultConfig } from "../config";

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
      '  npx tsx src/pipeline/run.ts --topic "TypeScript generics" --output ./my-project',
      "",
      "Options:",
      "  --topic <string>     Video topic (required)",
      '  --style <name>       Style preset (default: "apple-tech")',
      "  --force              Ignore existing artifacts, re-run all stages",
      "  --output <path>      Override project output directory",
      "  --segments <number>  Target number of script segments",
      "  --help, -h           Show this help message",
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

  if (!args.topic || args.topic.trim().length === 0) {
    process.stderr.write("Error: --topic is required and must be a non-empty string.\n\n");
    printUsage();
    process.exit(1);
  }

  const config: PipelineRunConfig = {
    topic: args.topic.trim(),
    style: args.style,
    projectDir: args.output,
    forceRestart: args.force,
    segmentCount: args.segments,
  };

  process.stderr.write(`ContentFlow Pipeline: "${config.topic}"\n`);
  process.stderr.write(`Style: ${config.style ?? "apple-tech"}\n`);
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
