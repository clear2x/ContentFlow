/**
 * Simple CLI argument parser for ContentFlow subcommands.
 */

export interface ParsedArgs {
  [key: string]: string | boolean | undefined;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      args.help = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

export function requireString(args: ParsedArgs, key: string): string {
  const value = args[key];
  if (!value || typeof value !== "string") {
    throw new Error(`Missing required argument: --${key}`);
  }
  return value;
}

export function optionalString(args: ParsedArgs, key: string, fallback: string): string {
  const value = args[key];
  return value && typeof value === "string" ? value : fallback;
}
