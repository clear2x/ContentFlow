import { z } from "zod";

/**
 * Transition type enum for scene-to-scene transitions.
 */
export const TransitionType = z.enum([
  "fade",
  "slide",
  "wipe",
  "curtain",
  "zoom",
]);

export type TransitionType = z.infer<typeof TransitionType>;

/**
 * A single scene entry mapping a script segment to a component.
 * Each scene specifies which component renders the segment and with what props.
 */
export const SceneEntrySchema = z.object({
  /** 0-based index into the VideoScript.segments array */
  segmentIndex: z.number().int().min(0),
  /** Component name from the catalog (e.g. "HeroTitle", "FeatureCard") */
  componentName: z.string().min(1),
  /** Props to pass to the component */
  props: z.record(z.string(), z.any()),
  /** Optional transition type to use before this scene */
  // eslint-disable-next-line @remotion/non-pure-animation -- false positive: schema field, not animation
  transition: TransitionType.optional(),
});

export type SceneEntry = z.infer<typeof SceneEntrySchema>;

/**
 * Complete scene list mapping every segment to a component.
 * Output of ComponentSelector, input to TimelineBuilder.
 */
export const SceneListSchema = z.object({
  /** Ordered list of scenes, one per segment */
  scenes: z.array(SceneEntrySchema).min(1),
});

export type SceneList = z.infer<typeof SceneListSchema>;
