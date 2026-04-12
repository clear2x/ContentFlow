/**
 * Benchmark utility for measuring render performance on M4 Pro.
 *
 * Measures render time across concurrency values, generates structured
 * reports, and selects optimal concurrency based on speed/memory tradeoff.
 *
 * @module benchmark
 */

import os from "node:os";
import type { RenderProfile } from "../config/render-profiles";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Result of a single benchmark run at a specific concurrency level */
export interface BenchmarkResult {
  /** Profile name used for this benchmark */
  profile: string;
  /** Resolution string (e.g. "1920x1080") */
  resolution: string;
  /** Concurrency level used */
  concurrency: number;
  /** Total wall-clock render time in milliseconds */
  totalTimeMs: number;
  /** Total frames rendered */
  framesRendered: number;
  /** Frames per second (render throughput, not video fps) */
  fps: number;
  /** Peak memory usage in MB during render */
  memoryPeakMb: number;
  /** Path to the rendered output file */
  outputPath: string;
}

/** Result for a single concurrency level in a sweep */
export interface ConcurrencyResult {
  /** Concurrency level */
  concurrency: number;
  /** Total wall-clock time in milliseconds */
  totalTimeMs: number;
  /** Frames per second */
  fps: number;
  /** Peak memory usage in MB */
  memoryPeakMb: number;
}

/** Machine information included in benchmark reports */
export interface MachineInfo {
  /** CPU model name */
  cpuModel: string;
  /** Total system memory in MB */
  totalMemoryMb: number;
  /** Number of CPU cores */
  cpuCount: number;
}

/** Complete benchmark report for a single profile */
export interface BenchmarkReport {
  /** Profile name benchmarked */
  profile: string;
  /** Resolution string */
  resolution: string;
  /** Results for each concurrency level tested */
  results: ConcurrencyResult[];
  /** Automatically selected optimal concurrency */
  recommendedConcurrency: number;
  /** ISO timestamp of when the benchmark was run */
  timestamp: string;
  /** Machine information */
  machineInfo: MachineInfo;
}

// ---------------------------------------------------------------------------
// Pure calculation functions (testable without I/O)
// ---------------------------------------------------------------------------

/**
 * Convert raw timing data to performance metrics.
 *
 * @param rawMs - Wall-clock render time in milliseconds
 * @param frameCount - Number of frames rendered
 * @returns Object with fps and msPerFrame
 */
export function calculateMetrics(
  rawMs: number,
  frameCount: number,
): { fps: number; msPerFrame: number } {
  if (frameCount === 0) {
    return { fps: 0, msPerFrame: Infinity };
  }
  const fps = (frameCount / rawMs) * 1000;
  const msPerFrame = rawMs / frameCount;
  return { fps, msPerFrame };
}

/**
 * Select the optimal concurrency from benchmark results.
 *
 * Picks the concurrency level with the highest fps that stays within
 * 80% of total system memory. Falls back to concurrency 1 if all
 * results exceed the memory budget.
 *
 * @param results - Array of concurrency sweep results
 * @returns Recommended concurrency level
 */
export function selectOptimalConcurrency(
  results: ConcurrencyResult[],
): number {
  if (results.length === 0) {
    return 1;
  }

  const totalMemoryMb = os.totalmem() / (1024 * 1024);
  const memoryLimit = totalMemoryMb * 0.8;

  // Filter results within memory budget
  const withinBudget = results.filter(
    (r) => r.memoryPeakMb <= memoryLimit,
  );

  if (withinBudget.length === 0) {
    // All exceed budget, fallback to safe default
    return 1;
  }

  // Sort by fps descending, pick the best
  const sorted = [...withinBudget].sort((a, b) => b.fps - a.fps);
  return sorted[0].concurrency;
}

/**
 * Format a benchmark report as a human-readable markdown table.
 *
 * Includes machine info header, per-concurrency results table,
 * and recommended concurrency line.
 *
 * @param report - Benchmark report to format
 * @returns Markdown-formatted string
 */
export function formatReport(report: BenchmarkReport): string {
  const lines: string[] = [];

  // Header
  lines.push(`# Benchmark Report: ${report.profile}`);
  lines.push("");
  lines.push(`**Resolution:** ${report.resolution}`);
  lines.push(`**Timestamp:** ${report.timestamp}`);
  lines.push("");

  // Machine info
  lines.push("## Machine Info");
  lines.push("");
  lines.push(`- **CPU:** ${report.machineInfo.cpuModel}`);
  lines.push(`- **Memory:** ${report.machineInfo.totalMemoryMb} MB`);
  lines.push(`- **CPU Cores:** ${report.machineInfo.cpuCount}`);
  lines.push("");

  // Results table
  lines.push("## Results");
  lines.push("");
  lines.push("| Concurrency | Time (s) | FPS | Memory (MB) |");
  lines.push("|---|---|---|---|");

  for (const r of report.results) {
    const timeSeconds = (r.totalTimeMs / 1000).toFixed(1);
    lines.push(
      `| ${r.concurrency} | ${timeSeconds} | ${r.fps.toFixed(1)} | ${r.memoryPeakMb.toFixed(0)} |`,
    );
  }
  lines.push("");

  // Recommended
  lines.push(
    `Recommended concurrency: **${report.recommendedConcurrency}**`,
  );

  return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Machine info helper
// ---------------------------------------------------------------------------

/**
 * Gather current machine information for benchmark reports.
 */
export function getMachineInfo(): MachineInfo {
  const cpus = os.cpus();
  return {
    cpuModel: cpus[0]?.model ?? "Unknown",
    totalMemoryMb: Math.round(os.totalmem() / (1024 * 1024)),
    cpuCount: cpus.length,
  };
}

// ---------------------------------------------------------------------------
// BenchmarkRunner
// ---------------------------------------------------------------------------

/**
 * Runs render benchmarks across a range of concurrency values and
 * produces structured performance reports.
 *
 * Uses @remotion/renderer's renderMedia with varying concurrency
 * to identify the optimal parallelism for the current hardware.
 */
export class BenchmarkRunner {
  /**
   * Run a benchmark sweep across the specified concurrency range.
   *
   * For each concurrency value:
   * 1. Creates a test composition with the given profile dimensions
   * 2. Renders via renderMedia with the concurrency param
   * 3. Measures wall-clock time and memory usage
   * 4. Records ConcurrencyResult
   *
   * @param profile - Render profile to benchmark
   * @param concurrencyRange - Array of concurrency values to test (default [1, 2, 4, 8])
   * @param durationSeconds - Video duration in seconds for the benchmark (default 5)
   * @returns Array of results sorted by fps descending
   */
  async runBenchmark(options: {
    profile: RenderProfile;
    concurrencyRange?: number[];
    durationSeconds?: number;
  }): Promise<ConcurrencyResult[]> {
    const {
      profile,
      concurrencyRange = [1, 2, 4, 8],
      durationSeconds = 5,
    } = options;

    // Cap max concurrency at CPU count (T-07-04 mitigation)
    const maxConcurrency = os.cpus().length;
    const safeRange = concurrencyRange.filter(
      (c) => c >= 1 && c <= maxConcurrency,
    );

    if (safeRange.length === 0) {
      safeRange.push(1);
    }

    const totalFrames = Math.ceil(durationSeconds * profile.fps);
    const results: ConcurrencyResult[] = [];

    // Dynamic imports to avoid bundling in composition
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia } = await import("@remotion/renderer");

    // Bundle once, reuse for all concurrency runs
    const bundleLocation = await bundle({
      entryPoint: require("path").resolve("src/index.ts"),
    });

    for (const concurrency of safeRange) {
      const startMemory = process.memoryUsage().rss / (1024 * 1024);
      const startTime = Date.now();

      const outputPath = require("path").join(
        require("os").tmpdir(),
        `benchmark-${profile.name}-c${concurrency}.mp4`,
      );

      await renderMedia({
        composition: {
          id: "DynamicVideo",
          durationInFrames: totalFrames,
          fps: profile.fps,
          width: profile.width,
          height: profile.height,
          defaultProps: {},
          props: {},
          defaultCodec: null,
          defaultOutName: null,
          defaultVideoImageFormat: null,
          defaultPixelFormat: null,
          defaultProResProfile: null,
          defaultSampleRate: null,
        },
        serveUrl: bundleLocation,
        codec: profile.codec,
        outputLocation: outputPath,
        concurrency,
        inputProps: {},
        onProgress: () => {
          // Progress tracking happens via timing
        },
      });

      const elapsedMs = Date.now() - startTime;
      const endMemory = process.memoryUsage().rss / (1024 * 1024);
      const metrics = calculateMetrics(elapsedMs, totalFrames);

      results.push({
        concurrency,
        totalTimeMs: elapsedMs,
        fps: metrics.fps,
        memoryPeakMb: Math.max(startMemory, endMemory),
      });

      // Warn if memory exceeds 80% during sweep (T-07-04)
      const memoryLimit = (os.totalmem() / (1024 * 1024)) * 0.8;
      if (endMemory > memoryLimit) {
        process.stderr.write(
          `[benchmark] Warning: Memory at ${endMemory.toFixed(0)} MB exceeds 80% budget (${memoryLimit.toFixed(0)} MB) at concurrency ${concurrency}\n`,
        );
      }
    }

    // Sort by fps descending
    return results.sort((a, b) => b.fps - a.fps);
  }

  /**
   * Generate a complete benchmark report for a profile.
   *
   * Runs the sweep, selects optimal concurrency, and formats
   * the full report.
   */
  async generateReport(options: {
    profile: RenderProfile;
    concurrencyRange?: number[];
    durationSeconds?: number;
  }): Promise<BenchmarkReport> {
    const results = await this.runBenchmark(options);
    const recommended = selectOptimalConcurrency(results);

    return {
      profile: options.profile.name,
      resolution: `${options.profile.width}x${options.profile.height}`,
      results,
      recommendedConcurrency: recommended,
      timestamp: new Date().toISOString(),
      machineInfo: getMachineInfo(),
    };
  }
}

/**
 * Validate that a benchmark output path is within the project directory.
 * (T-07-05 mitigation: prevent writing reports outside the project)
 *
 * @param outputPath - Requested output file path
 * @param projectDir - Project root directory
 * @returns Sanitized absolute path
 * @throws Error if path escapes project directory
 */
export function validateBenchmarkOutputPath(
  outputPath: string,
  projectDir: string,
): string {
  const path = require("path");
  const resolved = path.resolve(outputPath);
  const resolvedProject = path.resolve(projectDir);

  if (!resolved.startsWith(resolvedProject + path.sep) && resolved !== resolvedProject) {
    throw new Error(
      `Benchmark output path "${outputPath}" is outside the project directory "${projectDir}". ` +
      "Reports must be written within the project directory.",
    );
  }

  return resolved;
}
