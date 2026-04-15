/**
 * ContentFlow CLI: scenes - Generate scene list from video script
 *
 * Usage: npx tsx src/cli/index.ts scenes --script script.json [options]
 */

import fs from "node:fs";
import path from "node:path";
import { ComponentSelector } from "../../pipeline/ComponentSelector";
import { LlmClient } from "../../pipeline/LlmClient";
import { defaultConfig } from "../../config";
import { parseArgs, requireString, optionalString } from "../utils";

function printHelp(): void {
  process.stderr.write([
    "contentflow scenes - Generate scene list from video script",
    "",
    "Usage: npx tsx src/cli/index.ts scenes --script <script.json> [options]",
    "",
    "Options:",
    "  --script <path>        Input script.json (required)",
    "  --output <path>        Output scenes.json path",
    "  --style <name>         Style preset (default: apple-tech)",
    "",
    "Output: scenes.json with component assignments and transitions",
    "",
  ].join("\n"));
}

export async function runScenes(argv: string[]): Promise<void> {
  const args = parseArgs(argv);

  if (args.help) {
    printHelp();
    return;
  }

  const scriptPath = requireString(args, "script");
  if (!fs.existsSync(scriptPath)) {
    throw new Error(`Script file not found: ${scriptPath}`);
  }

  const script = JSON.parse(fs.readFileSync(scriptPath, "utf-8"));
  const style = optionalString(args, "style", "apple-tech");
  const outputPath = optionalString(args, "output", path.join(path.dirname(scriptPath), "scenes.json"));

  const llmClient = new LlmClient(defaultConfig.llm);
  const selector = new ComponentSelector(llmClient);

  process.stderr.write(`Generating scenes for "${script.title || script.topic}"...\n`);

  const sceneList = await selector.selectScenes(script, { style });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(sceneList, null, 2), "utf-8");

  process.stderr.write(`Done: ${sceneList.scenes.length} scenes → ${outputPath}\n`);
  process.stdout.write(JSON.stringify({ sceneCount: sceneList.scenes.length, outputPath }, null, 2) + "\n");
}
