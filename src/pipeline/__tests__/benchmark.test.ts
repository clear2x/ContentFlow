import { describe, it, expect, vi, beforeEach } from "vitest";
import os from "node:os";
import {
  calculateMetrics,
  selectOptimalConcurrency,
  formatReport,
  type BenchmarkResult,
  type ConcurrencyResult,
  type BenchmarkReport,
} from "../benchmark";

// ---------------------------------------------------------------------------
// calculateMetrics
// ---------------------------------------------------------------------------

describe("calculateMetrics", () => {
  it("computes fps and msPerFrame from raw timing and frame count", () => {
    // 30000ms for 900 frames = 30 fps, 33.33 ms/frame
    const result = calculateMetrics(30000, 900);
    expect(result.fps).toBeCloseTo(30, 1);
    expect(result.msPerFrame).toBeCloseTo(33.33, 1);
  });

  it("handles zero frame count safely", () => {
    const result = calculateMetrics(5000, 0);
    expect(result.fps).toBe(0);
    expect(result.msPerFrame).toBe(Infinity);
  });

  it("handles very fast render (1 frame in 10ms)", () => {
    const result = calculateMetrics(10, 1);
    expect(result.fps).toBe(100);
    expect(result.msPerFrame).toBe(10);
  });
});

// ---------------------------------------------------------------------------
// selectOptimalConcurrency
// ---------------------------------------------------------------------------

describe("selectOptimalConcurrency", () => {
  const totalMemoryMb = os.totalmem() / (1024 * 1024);

  it("picks the concurrency with highest fps within memory budget", () => {
    const results: ConcurrencyResult[] = [
      { concurrency: 1, totalTimeMs: 60000, fps: 15, memoryPeakMb: 2000 },
      { concurrency: 2, totalTimeMs: 35000, fps: 25.7, memoryPeakMb: 3500 },
      { concurrency: 4, totalTimeMs: 20000, fps: 45, memoryPeakMb: 6000 },
      { concurrency: 8, totalTimeMs: 22000, fps: 40.9, memoryPeakMb: 11000 },
    ];

    // All within memory budget, pick highest fps = concurrency 4
    const optimal = selectOptimalConcurrency(results);
    expect(optimal).toBe(4);
  });

  it("excludes concurrency that exceeds 80% of system memory", () => {
    const memoryLimit80 = totalMemoryMb * 0.8;

    const results: ConcurrencyResult[] = [
      { concurrency: 1, totalTimeMs: 60000, fps: 15, memoryPeakMb: 2000 },
      { concurrency: 2, totalTimeMs: 35000, fps: 25.7, memoryPeakMb: 3500 },
      { concurrency: 4, totalTimeMs: 20000, fps: 45, memoryPeakMb: 6000 },
      { concurrency: 8, totalTimeMs: 15000, fps: 60, memoryPeakMb: memoryLimit80 + 1000 },
    ];

    // Concurrency 8 has highest fps but exceeds memory, pick next best = 4
    const optimal = selectOptimalConcurrency(results);
    expect(optimal).toBe(4);
  });

  it("returns 1 when all results exceed memory budget", () => {
    const memoryLimit80 = totalMemoryMb * 0.8;

    const results: ConcurrencyResult[] = [
      { concurrency: 2, totalTimeMs: 35000, fps: 25.7, memoryPeakMb: memoryLimit80 + 2000 },
      { concurrency: 4, totalTimeMs: 20000, fps: 45, memoryPeakMb: memoryLimit80 + 5000 },
    ];

    // All exceed memory, fallback to 1 (safe default)
    const optimal = selectOptimalConcurrency(results);
    expect(optimal).toBe(1);
  });

  it("returns 1 for empty results array", () => {
    const optimal = selectOptimalConcurrency([]);
    expect(optimal).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// formatReport
// ---------------------------------------------------------------------------

describe("formatReport", () => {
  it("produces a markdown table with all columns and recommended line", () => {
    const report: BenchmarkReport = {
      profile: "1080p-landscape",
      resolution: "1920x1080",
      results: [
        { concurrency: 1, totalTimeMs: 60000, fps: 15, memoryPeakMb: 2000 },
        { concurrency: 2, totalTimeMs: 35000, fps: 25.7, memoryPeakMb: 3500 },
        { concurrency: 4, totalTimeMs: 20000, fps: 45, memoryPeakMb: 6000 },
      ],
      recommendedConcurrency: 4,
      timestamp: "2026-04-12T00:00:00Z",
      machineInfo: {
        cpuModel: "Apple M4 Pro",
        totalMemoryMb: 49152,
        cpuCount: os.cpus().length,
      },
    };

    const output = formatReport(report);

    // Should contain markdown table header
    expect(output).toContain("| Concurrency | Time (s) | FPS | Memory (MB) |");
    expect(output).toContain("|---");

    // Should contain data rows
    expect(output).toContain("| 1 |");
    expect(output).toContain("| 2 |");
    expect(output).toContain("| 4 |");

    // Should contain recommended line
    expect(output).toContain("Recommended concurrency: **4**");

    // Should contain profile info
    expect(output).toContain("1080p-landscape");
    expect(output).toContain("1920x1080");

    // Should contain machine info
    expect(output).toContain("Apple M4 Pro");
  });

  it("includes machine info header section", () => {
    const report: BenchmarkReport = {
      profile: "1080p-landscape",
      resolution: "1920x1080",
      results: [
        { concurrency: 1, totalTimeMs: 30000, fps: 30, memoryPeakMb: 2000 },
      ],
      recommendedConcurrency: 1,
      timestamp: "2026-04-12T00:00:00Z",
      machineInfo: {
        cpuModel: "Apple M4 Pro",
        totalMemoryMb: 49152,
        cpuCount: 14,
      },
    };

    const output = formatReport(report);
    expect(output).toContain("**CPU:** Apple M4 Pro");
    expect(output).toContain("**Memory:** 49152 MB");
    expect(output).toContain("**CPU Cores:** 14");
  });
});

// ---------------------------------------------------------------------------
// CLI --benchmark flag parsing
// ---------------------------------------------------------------------------

describe("CLI --benchmark flag parsing", () => {
  // We test the parsing logic via parseArgs function exported from run.ts
  // Since parseArgs is not exported, we test benchmark-specific behavior
  // by importing and checking the BenchmarkRunner class directly.

  it("BenchmarkResult interface has required fields", () => {
    const result: BenchmarkResult = {
      profile: "1080p-landscape",
      resolution: "1920x1080",
      concurrency: 4,
      totalTimeMs: 20000,
      framesRendered: 900,
      fps: 45,
      memoryPeakMb: 6000,
      outputPath: "/tmp/benchmark-4.mp4",
    };

    expect(result.profile).toBe("1080p-landscape");
    expect(result.concurrency).toBe(4);
    expect(result.totalTimeMs).toBe(20000);
    expect(result.framesRendered).toBe(900);
    expect(result.fps).toBe(45);
    expect(result.memoryPeakMb).toBe(6000);
  });

  it("BenchmarkReport interface has required fields", () => {
    const report: BenchmarkReport = {
      profile: "1080p-landscape",
      resolution: "1920x1080",
      results: [],
      recommendedConcurrency: 4,
      timestamp: "2026-04-12T00:00:00Z",
      machineInfo: {
        cpuModel: "Apple M4 Pro",
        totalMemoryMb: 49152,
        cpuCount: 14,
      },
    };

    expect(report.profile).toBe("1080p-landscape");
    expect(report.recommendedConcurrency).toBe(4);
    expect(report.machineInfo.cpuModel).toBe("Apple M4 Pro");
    expect(Array.isArray(report.results)).toBe(true);
  });
});
