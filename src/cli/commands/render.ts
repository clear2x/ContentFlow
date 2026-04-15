/**
 * ContentFlow CLI: render - Render timeline to video
 *
 * Usage: npx tsx src/cli/index.ts render --project ./projects/my-project [options]
 */

import fs from "node:fs";
import path from "node:path";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow render - Render timeline to video",
    "",
    "Usage: npx tsx src/cli/index.ts render --project <dir> [options]",
    "",
    "Options:",
    "  --project <dir>        Project directory (required)",
    "  --output <path>        Output video path (default: <project>/video.mp4)",
    "  --profile <name>       Render profile (e.g. 1080p-portrait, 4k-landscape)",
    "",
    "Output: MP4/WebM video file",
    "",
  ].join("\n"));
}

export async function runRender(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const projectDir = requireString(args, "project");
  if (!fs.existsSync(projectDir)) {
    throw new Error(`Project directory not found: ${projectDir}`);
  }

  const outputPath = optionalString(args, "output", path.join(projectDir, "08-render", "video.mp4"));

  // Use Remotion CLI for rendering
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const execFileAsync = promisify(execFile);

  process.stderr.write(`Rendering: ${projectDir} → ${outputPath}\n`);

  // Build remotion render command
  const renderArgs = [
    "remotion", "render",
    "src/index.ts",
    "DynamicVideo",
    outputPath,
    "--props", JSON.stringify({ projectDir }),
  ];

  try {
    await execFileAsync("npx", renderArgs, {
      timeout: 600_000, // 10 min timeout
      cwd: process.cwd(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Render failed: ${message}`);
  }

  process.stderr.write(`Done: ${outputPath}\n`);
  process.stdout.write(JSON.stringify({ outputPath, projectDir }, null, 2) + "\n");
}
