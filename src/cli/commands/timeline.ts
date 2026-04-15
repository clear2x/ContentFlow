/**
 * ContentFlow CLI: timeline - Build frame-accurate timeline from scenes
 *
 * Usage: npx tsx src/cli/index.ts timeline --scenes scenes.json [options]
 */

import fs from "node:fs";
import path from "node:path";
import { TimelineBuilder } from "../../pipeline/TimelineBuilder";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow timeline - Build frame-accurate timeline from scenes",
    "",
    "Usage: npx tsx src/cli/index.ts timeline --scenes <scenes.json> [options]",
    "",
    "Options:",
    "  --scenes <path>        Input scenes.json (required)",
    "  --output <path>        Output timeline.json path",
    "  --timing <path>        Audio timing JSON (for audio-driven pacing)",
    "",
    "Output: timeline.json with frame allocation and total duration",
    "",
  ].join("\n"));
}

export async function runTimeline(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const scenesPath = requireString(args, "scenes");
  if (!fs.existsSync(scenesPath)) {
    throw new Error(`Scenes file not found: ${scenesPath}`);
  }

  const sceneList = JSON.parse(fs.readFileSync(scenesPath, "utf-8"));
  const outputPath = optionalString(args, "output", path.join(path.dirname(scenesPath), "timeline.json"));

  const builder = new TimelineBuilder();

  process.stderr.write("Building timeline...\n");

  const timeline = builder.buildTimeline(sceneList.scenes, {
    fps: defaultConfig.render.fps,
    width: defaultConfig.render.width,
    height: defaultConfig.render.height,
  });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(timeline, null, 2), "utf-8");

  const totalSeconds = timeline.totalFrames / defaultConfig.render.fps;
  process.stderr.write(`Done: ${timeline.totalFrames} frames (${totalSeconds.toFixed(1)}s) → ${outputPath}\n`);
  process.stdout.write(JSON.stringify({
    totalFrames: timeline.totalFrames,
    totalSeconds,
    fps: defaultConfig.render.fps,
    outputPath,
  }, null, 2) + "\n");
}
