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
 * Speaker identity for podcast-style dual-host scripts.
 */
export const SpeakerSchema = z.enum(["host_male", "host_female"]);

export type Speaker = z.infer<typeof SpeakerSchema>;

/**
 * Visual data types for structured rendering (VISUAL-02, per D-04).
 * Each kind provides structured data that downstream components can render directly,
 * eliminating vague text descriptions and fallback values.
 */
export const VisualDataMetricSchema = z.object({
  kind: z.literal("metric"),
  label: z.string(),
  value: z.number(),
  suffix: z.string().optional(),
});

export const VisualDataCodeSchema = z.object({
  kind: z.literal("code"),
  language: z.string(),
  code: z.string(),
});

export const VisualDataTableSchema = z.object({
  kind: z.literal("table"),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
});

export const VisualDataHeadingSchema = z.object({
  kind: z.literal("heading"),
  text: z.string(),
});

export const VisualDataSchema = z.discriminatedUnion("kind", [
  VisualDataMetricSchema,
  VisualDataCodeSchema,
  VisualDataTableSchema,
  VisualDataHeadingSchema,
]);

export type VisualData = z.infer<typeof VisualDataSchema>;
export type VisualDataMetric = z.infer<typeof VisualDataMetricSchema>;
export type VisualDataCode = z.infer<typeof VisualDataCodeSchema>;
export type VisualDataTable = z.infer<typeof VisualDataTableSchema>;
export type VisualDataHeading = z.infer<typeof VisualDataHeadingSchema>;

/**
 * A single segment within a video script.
 * Each segment describes one visual scene with narration and timing hint.
 */
export const SegmentSchema = z.object({
  /** Narration text for voiceover (Chinese, with English technical terms) */
  narration: z.string().min(1),
  /** Description of what to show on screen during this segment */
  visualDescription: z.string().min(1),
  /** Suggested duration in seconds (1-60 range) */
  durationHint: z.number().min(1).max(60),
  /** Type of visual scene for this segment */
  segmentType: SegmentTypeSchema,
  /** Speaker identity for podcast-style scripts */
  speaker: SpeakerSchema.optional(),
  /** Structured visual data for precise component rendering */
  visualData: VisualDataSchema.optional(),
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
  /** Optional speaker metadata for podcast-style scripts */
  speakers: z.object({
    male: z.string(),
    female: z.string(),
  }).optional(),
});

export type VideoScript = z.infer<typeof VideoScriptSchema>;
