import { z } from "zod";

/**
 * Segment type enum matching the scene types used throughout the pipeline.
 */
export const SegmentTypeSchema = z.enum([
  "intro",
  "code",
  "data",
  "metric",
  "list",
  "comparison",
  "flow",
  "summary",
]);

export type SegmentType = z.infer<typeof SegmentTypeSchema>;

/**
 * A single segment within a video script.
 * Each segment describes one visual scene with narration and timing hint.
 */
export const SegmentSchema = z.object({
  /** Narration text for voiceover (Chinese, with English technical terms) */
  narration: z.string().min(1),
  /** Description of what to show on screen during this segment */
  visualDescription: z.string().min(1),
  /** Suggested duration in seconds (1-30 range) */
  durationHint: z.number().min(1).max(30),
  /** Type of visual scene for this segment */
  segmentType: SegmentTypeSchema,
});

export type Segment = z.infer<typeof SegmentSchema>;

/**
 * Complete video script with title, topic, and ordered segments.
 * This is the top-level output of the script generation pipeline.
 */
export const VideoScriptSchema = z.object({
  /** Video title */
  title: z.string().min(1),
  /** Topic the video covers */
  topic: z.string().min(1),
  /** Ordered list of segments that compose the video */
  segments: z.array(SegmentSchema).min(1),
});

export type VideoScript = z.infer<typeof VideoScriptSchema>;
