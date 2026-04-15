/**
 * ContentFlow CLI: generate - Full pipeline (topic → video)
 *
 * Usage: npx tsx src/cli/index.ts generate --topic "xxx" [options]
 */

import { VideoPipeline } from "../../pipeline/VideoPipeline";
import type { PipelineRunConfig } from "../../pipeline/VideoPipeline";
import { defaultConfig } from "../../config";
import { getProfile, listProfiles } from "../../config/render-profiles";
import type { RenderProfile } from "../../config/render-profiles";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow generate - Full video generation pipeline",
    "",
    "Usage: npx tsx src/cli/index.ts generate --topic <topic> [options]",
    "",
    "Options:",
    "  --topic <string>       Video topic (required)",
    "  --style <name>         Style preset (default: apple-tech)",
    "  --output <path>        Override project output directory",
    "  --segments <number>    Target number of script segments",
    "  --profile <name>       Render profile (e.g. 1080p-portrait)",
    "  --source <path>        Source document for script generation",
    "  --bgm <path>           Background music file",
    "  --podcast              Podcast-style dual-host script",
    "  --tts-backend <name>   TTS backend: edge / kokoro / voxcpm",
    "  --tts-voice <id>       Override default voice",
    "  --force                Force re-run all stages",
    "",
  ].join("\n"));
}

export async function runGenerate(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const topic = requireString(args, "topic");
  if (!topic.trim()) {
    throw new Error("--topic must be a non-empty string");
  }

  // Resolve render profile
  let renderProfile: RenderProfile | undefined;
  const profileName = optionalString(args, "profile", "");
  if (profileName) {
    renderProfile = getProfile(profileName);
  }

  // Apply TTS overrides
  if (args["tts-backend"]) {
    defaultConfig.tts.backend = args["tts-backend"] as typeof defaultConfig.tts.backend;
  }
  if (args["tts-voice"] && typeof args["tts-voice"] === "string") {
    defaultConfig.tts.voice = args["tts-voice"];
  }

  // Load source content
  let sourceContent: string | undefined;
  if (args.source && typeof args.source === "string") {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const srcPath = args.source;
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Source file not found: ${srcPath}`);
    }
    const ext = path.extname(srcPath).toLowerCase();
    if (ext === ".pdf") {
      const pdfParse = (await import("pdf-parse")).default;
      const dataBuffer = fs.readFileSync(srcPath);
      const pdfData = await pdfParse(dataBuffer);
      sourceContent = pdfData.text;
      process.stderr.write(`PDF loaded: ${srcPath} (${pdfData.numpages} pages)\n`);
    } else if (ext === ".docx" || ext === ".doc") {
      const mammoth = (await import("mammoth")).default;
      const dataBuffer = fs.readFileSync(srcPath);
      const result = await mammoth.convertToHtml({ buffer: dataBuffer });
      sourceContent = result.value.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");
      process.stderr.write(`DOCX loaded: ${srcPath}\n`);
    } else {
      sourceContent = fs.readFileSync(srcPath, "utf-8");
      process.stderr.write(`Source loaded: ${srcPath}\n`);
    }
  }

  const config: PipelineRunConfig = {
    topic: topic.trim(),
    style: optionalString(args, "style", ""),
    projectDir: typeof args.output === "string" ? args.output : undefined,
    forceRestart: !!args.force,
    segmentCount: args.segments ? parseInt(args.segments as string, 10) : undefined,
    renderProfile,
    bgmPath: typeof args.bgm === "string" ? args.bgm : undefined,
    podcastMode: !!args.podcast,
    sourceContent,
  };

  process.stderr.write(`ContentFlow Pipeline: "${config.topic}"\n`);
  process.stderr.write(`Style: ${config.style || "apple-tech"}\n`);
  process.stderr.write(`TTS: ${defaultConfig.tts.backend}\n`);
  process.stderr.write("---\n");

  const pipeline = new VideoPipeline(defaultConfig);

  const result = await pipeline.run(config, (stage, total, name, message) => {
    process.stderr.write(`[Stage ${stage}/${total}] ${name}: ${message}\n`);
  });

  process.stderr.write("---\n");
  process.stderr.write(`Pipeline complete!\n`);
  process.stderr.write(`  Project ID: ${result.projectId}\n`);
  process.stderr.write(`  Project Dir: ${result.projectDir}\n`);
  process.stderr.write(`  Output: ${result.outputPath}\n`);

  // Output result as JSON for agent consumption
  process.stdout.write(JSON.stringify({
    projectId: result.projectId,
    projectDir: result.projectDir,
    outputPath: result.outputPath,
    stages: result.stages.map(s => ({ name: s.name, status: s.status, durationMs: s.durationMs })),
  }, null, 2) + "\n");
}
