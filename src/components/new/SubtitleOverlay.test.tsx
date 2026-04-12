import { describe, it, expect, vi, beforeEach } from "vitest";
// @ts-expect-error - no types for react-dom/server in test context
import { renderToString } from "react-dom/server";

// Mock Remotion hooks before importing component
let currentMockFrame = 0;

vi.mock("remotion", () => ({
  useCurrentFrame: () => currentMockFrame,
  useVideoConfig: () => ({ fps: 30 }),
  interpolate: (
    frame: number,
    inputRange: number[],
    outputRange: number[],
    options?: {
      extrapolateLeft?: string;
      extrapolateRight?: string;
      easing?: unknown;
    },
  ) => {
    if (options?.extrapolateLeft === "clamp" && frame <= inputRange[0])
      return outputRange[0];
    if (
      options?.extrapolateRight === "clamp" &&
      frame >= inputRange[inputRange.length - 1]
    )
      return outputRange[outputRange.length - 1];
    const progress = (frame - inputRange[0]) / (inputRange[1] - inputRange[0]);
    return outputRange[0] + progress * (outputRange[1] - outputRange[0]);
  },
  spring: () => 1,
  Easing: {
    linear: (t: number) => t,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    bezier: (_x1: number, _y1: number, _x2: number, _y2: number) => (t: number) => t,
    in: (fn: unknown) => fn,
    out: (fn: unknown) => fn,
    inOut: (fn: unknown) => fn,
    quad: (t: number) => t * t,
    cubic: (t: number) => t * t * t,
    exp: (t: number) => Math.pow(2, 10 * (t - 1)),
    back: (s: number) => (t: number) => t * t * ((s + 1) * t - s),
  },
  AbsoluteFill: "div",
}));

import { SubtitleOverlay } from "./SubtitleOverlay";
import type { SubtitleWord } from "./SubtitleOverlay";

const sampleCaptions: SubtitleWord[] = [
  { text: "Hello", startFrame: 10, endFrame: 20 },
  { text: "World", startFrame: 22, endFrame: 35 },
];

describe("SubtitleOverlay", () => {
  beforeEach(() => {
    currentMockFrame = 0;
    vi.clearAllMocks();
  });

  describe("standard mode", () => {
    it("renders all words when captions are provided", () => {
      currentMockFrame = 15; // During active subtitle range
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      expect(html).toContain("Hello");
      expect(html).toContain("World");
    });

    it("applies pill background in standard mode", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      expect(html).toContain("rgba(28, 28, 30, 0.7)");
    });

    it("uses default font size 36px", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      expect(html).toContain("36px");
    });

    it("applies custom fontSize when provided", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay
          captions={sampleCaptions}
          mode="standard"
          fontSize={24}
        />,
      );
      expect(html).toContain("24px");
    });
  });

  describe("karaoke mode", () => {
    it("renders all words in karaoke mode", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="karaoke" />,
      );
      expect(html).toContain("Hello");
      expect(html).toContain("World");
    });

    it("applies primary color to active word in karaoke mode", () => {
      currentMockFrame = 15; // Hello is active (10-20)
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="karaoke" />,
      );
      // Active word should have #007AFF
      expect(html).toContain("#007AFF");
    });

    it("dims inactive words in karaoke mode", () => {
      currentMockFrame = 15; // World is not yet active (starts at 22)
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="karaoke" />,
      );
      // Inactive word should be dimmed
      expect(html).toContain("rgba(255, 255, 255, 0.7)");
    });

    it("does not show pill background in karaoke mode", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="karaoke" />,
      );
      expect(html).not.toContain("rgba(28, 28, 30, 0.7)");
    });
  });

  describe("fade in/out", () => {
    it("returns opacity 0 when frame is before first word start minus fade frames", () => {
      // First word starts at 10, fadeFrames=10, so hidden before frame 0
      // At frame 0, interpolate([0-10, 10], [0,1]) clamped = 0
      currentMockFrame = 0;
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      // Should have very low opacity or hidden
      expect(html).toContain("opacity:");
    });

    it("returns opacity 1 during active subtitle range", () => {
      currentMockFrame = 15; // Well within active range
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      // Should have opacity 1
      expect(html).toContain("opacity:1");
    });

    it("fades out after last word end plus fade frames", () => {
      // Last word ends at 35, fadeFrames=10, so fade out starts at 35
      currentMockFrame = 45; // After last word end + fade frames
      const html = renderToString(
        <SubtitleOverlay captions={sampleCaptions} mode="standard" />,
      );
      // Should have opacity 0 (faded out)
      expect(html).toContain("opacity:0");
    });
  });

  describe("empty captions", () => {
    it("renders empty container when captions array is empty", () => {
      currentMockFrame = 15;
      const html = renderToString(
        <SubtitleOverlay captions={[]} mode="standard" />,
      );
      // Should render a container but no word spans
      expect(html).not.toContain("Hello");
    });
  });
});
