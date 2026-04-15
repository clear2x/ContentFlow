/**
 * CLI entry point for the ContentFlow video pipeline.
 *
 * Usage:
 *   npx tsx src/pipeline/run.ts --topic "Ollama guide" --style apple-tech
 *   npx tsx src/pipeline/run.ts --topic "React hooks" --force
 *   npx tsx src/pipeline/run.ts --topic "TypeScript generics" --output ./my-project
 *   npx tsx src/pipeline/run.ts --topic "Short clip" --profile 1080p-portrait
 *   npx tsx src/pipeline/run.ts --topic "WebM export" --format webm
 *   npx tsx src/pipeline/run.ts --topic "Hermes Agent" --source ./hermes-report.md
 *   npx tsx src/pipeline/run.ts --topic "Hermes Agent" --source-url https://example.com/doc
 *   npx tsx src/pipeline/run.ts --topic "Guide" --bgm ./assets/bgm.mp3
 *   npx tsx src/pipeline/run.ts --list-profiles
 *   npx tsx src/pipeline/run.ts --benchmark --profile 1080p-landscape
 *   npx tsx src/pipeline/run.ts --benchmark --benchmark-output report.md
 *
 * Flags:
 *   --topic              (required) Video topic string
 *   --style              (optional) Style preset name (default: "apple-tech")
 *   --force              (optional) Ignore existing artifacts, re-run all stages
 *   --output             (optional) Override project output directory
 *   --segments           (optional) Target number of script segments
 *   --profile            (optional) Render profile name (e.g. "1080p-portrait", "4k-landscape")
 *   --format             (optional) Output format shorthand: mp4, webm, gif
 *   --source             (optional) Path to a source document file to base the script on
 *   --source-url         (optional) URL to fetch source document content from
 *   --list-profiles      (optional) List all available render profiles and exit
 *   --benchmark          (optional) Run render performance benchmark
 *   --benchmark-output   (optional) Write benchmark report to file (default: stdout)
 *   --tts-backend        (optional) TTS backend: edge, kokoro, voxcpm (default: edge)
 *   --tts-voice          (optional) Override default voice ID or voice design description
 *   --help               Show usage information
 */

import { VideoPipeline } from "./VideoPipeline";
import type { PipelineRunConfig } from "./VideoPipeline";
import { defaultConfig } from "../config";
import { getProfile, listProfiles } from "../config/render-profiles";
import type { RenderProfile } from "../config/render-profiles";
import { BenchmarkRunner, formatReport, validateBenchmarkOutputPath } from "./benchmark";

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
  benchmark?: boolean;
  benchmarkOutput?: string;
  source?: string;
  sourceUrl?: string;
  bgm?: string;
  podcast?: boolean;
  ttsBackend?: string;
  ttsVoice?: string;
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
      case "--source":
        args.source = argv[++i];
        break;
      case "--source-url":
        args.sourceUrl = argv[++i];
        break;
      case "--bgm":
        args.bgm = argv[++i];
        break;
      case "--podcast":
        args.podcast = true;
        break;
      case "--tts-backend":
        args.ttsBackend = argv[++i];
        break;
      case "--tts-voice":
        args.ttsVoice = argv[++i];
        break;
      case "--list-profiles":
        args.listProfiles = true;
        break;
      case "--benchmark":
        args.benchmark = true;
        break;
      case "--benchmark-output":
        args.benchmarkOutput = argv[++i];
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
      "  --source <path>        Path to source document for script generation",
      "  --source-url <url>     URL to fetch source document from",
      "  --bgm <path>           Path to background music file (MP3/WAV)",
      "  --podcast              Generate podcast-style dual-host conversation script",
      "  --tts-backend <name>   TTS backend: edge, kokoro, voxcpm (default: edge)",
      "  --tts-voice <id>       Override default voice ID or voice design description",
      "  --list-profiles        List all available render profiles",
      "  --benchmark            Run render performance benchmark",
      "  --benchmark-output <path> Write benchmark report to file (default: stdout)",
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
// Benchmark mode
// ---------------------------------------------------------------------------

/**
 * Run a render performance benchmark using the specified profile.
 *
 * Tests concurrency values [1, 2, 4, 8] and outputs a structured
 * markdown report to stdout or a file.
 *
 * Exit code 0 if 1080p 30s target (< 3 min / 180s) is met,
 * exit code 1 otherwise.
 */
async function runBenchmark(args: ParsedArgs): Promise<void> {
  const fs = await import("node:fs");
  const path = await import("node:path");

  const profileName = args.profile ?? "1080p-landscape";
  const profile = getProfile(profileName);

  process.stderr.write(`Running benchmark with profile: ${profile.displayName}\n`);
  process.stderr.write(`Resolution: ${profile.width}x${profile.height}, FPS: ${profile.fps}\n`);
  process.stderr.write("Testing concurrency: 1, 2, 4, 8\n");
  process.stderr.write("---\n");

  const runner = new BenchmarkRunner();

  try {
    const report = await runner.generateReport({
      profile,
      concurrencyRange: [1, 2, 4, 8],
    });

    const formatted = formatReport(report);

    // Output to file or stdout
    if (args.benchmarkOutput) {
      const projectDir = path.resolve(".");
      const safePath = validateBenchmarkOutputPath(args.benchmarkOutput, projectDir);
      fs.mkdirSync(path.dirname(safePath), { recursive: true });
      fs.writeFileSync(safePath, formatted, "utf-8");
      process.stderr.write(`Benchmark report written to: ${safePath}\n`);
    } else {
      process.stdout.write(formatted + "\n");
    }

    // Check 1080p 30s target: < 180 seconds total render time
    const TARGET_SECONDS = 180;
    const bestResult = report.results[0]; // sorted by fps descending
    const bestTimeSeconds = bestResult ? bestResult.totalTimeMs / 1000 : Infinity;

    process.stderr.write("---\n");
    process.stderr.write(`Best concurrency: ${report.recommendedConcurrency}\n`);
    process.stderr.write(`Best time: ${bestTimeSeconds.toFixed(1)}s\n`);

    if (profileName === "1080p-landscape" && bestTimeSeconds > TARGET_SECONDS) {
      process.stderr.write(
        `Target NOT met: ${bestTimeSeconds.toFixed(1)}s exceeds ${TARGET_SECONDS}s target for 1080p 30s\n`,
      );
      process.exit(1);
    }

    process.stderr.write("Target met.\n");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    process.stderr.write(`Benchmark failed: ${message}\n`);
    process.exit(1);
  }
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

  // --benchmark: run performance benchmark
  if (args.benchmark) {
    await runBenchmark(args);
    return;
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
    bgmPath: args.bgm,
    podcastMode: args.podcast,
  };

  // Load source content from file or URL
  if (args.source) {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const srcPath = args.source;
    if (!fs.existsSync(srcPath)) {
      process.stderr.write(`Error: Source file not found: ${srcPath}\n`);
      process.exit(1);
    }
    const ext = path.extname(srcPath).toLowerCase();
    if (ext === ".pdf") {
      const pdfParse = (await import("pdf-parse")).default;
      const dataBuffer = fs.readFileSync(srcPath);
      const pdfData = await pdfParse(dataBuffer);
      config.sourceContent = pdfData.text;
      process.stderr.write(`PDF loaded from: ${srcPath} (${pdfData.numpages} pages, ${config.sourceContent.length} chars)\n`);
    } else if (ext === ".docx" || ext === ".doc") {
      const mammoth = (await import("mammoth")).default;
      const dataBuffer = fs.readFileSync(srcPath);
      const result = await mammoth.convertToHtml({ buffer: dataBuffer });
      // Convert HTML to readable text preserving table structure
      const html = result.value;
      const text = html
        .replace(/<\/tr>/gi, '\n')
        .replace(/<\/td>|<\/th>/gi, ' | ')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>|<\/h[1-6]>/gi, '\n\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      config.sourceContent = text;
      process.stderr.write(`DOCX loaded from: ${srcPath} (${config.sourceContent.length} chars)\n`);
    } else {
      config.sourceContent = fs.readFileSync(srcPath, "utf-8");
      process.stderr.write(`Source document loaded from: ${srcPath} (${config.sourceContent.length} chars)\n`);
    }
  } else if (args.sourceUrl) {
    process.stderr.write(`Fetching source document from: ${args.sourceUrl}\n`);
    try {
      const resp = await fetch(args.sourceUrl);
      if (!resp.ok) {
        process.stderr.write(`Error: Failed to fetch source URL: ${resp.status} ${resp.statusText}\n`);
        process.exit(1);
      }
      config.sourceContent = await resp.text();
      process.stderr.write(`Source document fetched (${config.sourceContent.length} chars)\n`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      process.stderr.write(`Error fetching source URL: ${msg}\n`);
      process.exit(1);
    }
  }

  process.stderr.write(`ContentFlow Pipeline: "${config.topic}"\n`);
  process.stderr.write(`Style: ${config.style ?? "apple-tech"}\n`);
  process.stderr.write(`TTS: ${defaultConfig.tts.backend}\n`);
  if (renderProfile) {
    process.stderr.write(`Profile: ${renderProfile.displayName} (${renderProfile.width}x${renderProfile.height})\n`);
  }
  process.stderr.write("---\n");

  // Apply CLI overrides to TTS config
  if (args.ttsBackend || args.ttsVoice) {
    if (args.ttsBackend) {
      defaultConfig.tts.backend = args.ttsBackend as typeof defaultConfig.tts.backend;
    }
    if (args.ttsVoice) {
      defaultConfig.tts.voice = args.ttsVoice;
    }
  }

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
