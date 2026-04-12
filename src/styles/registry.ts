import { z } from 'zod';

// Schema for partial COLORS override
const ColorsSchema = z
  .object({
    primary: z.string().optional(),
    primaryDark: z.string().optional(),
    primaryLight: z.string().optional(),
    background: z.string().optional(),
    backgroundElevated: z.string().optional(),
    backgroundSecondary: z.string().optional(),
    text: z.string().optional(),
    textSecondary: z.string().optional(),
    textTertiary: z.string().optional(),
    success: z.string().optional(),
    warning: z.string().optional(),
    error: z.string().optional(),
    info: z.string().optional(),
    extended: z
      .object({
        orange: z.string().optional(),
        yellow: z.string().optional(),
        green: z.string().optional(),
        teal: z.string().optional(),
        cyan: z.string().optional(),
        blue: z.string().optional(),
        indigo: z.string().optional(),
        purple: z.string().optional(),
        pink: z.string().optional(),
        red: z.string().optional(),
      })
      .optional(),
    gradient: z
      .object({
        primary: z.tuple([z.string(), z.string()]).optional(),
        glow: z.tuple([z.string(), z.string()]).optional(),
      })
      .optional(),
  })
  .partial();

// Schema for partial FONTS override
const FontsSchema = z
  .object({
    display: z.string().optional(),
    text: z.string().optional(),
    mono: z.string().optional(),
  })
  .partial();

// Schema for partial SIZES override
const SizesSchema = z
  .object({
    hero: z.number().optional(),
    h1: z.number().optional(),
    h2: z.number().optional(),
    h3: z.number().optional(),
    h4: z.number().optional(),
    body: z.number().optional(),
    caption: z.number().optional(),
    spacing: z
      .object({
        xs: z.number().optional(),
        sm: z.number().optional(),
        md: z.number().optional(),
        lg: z.number().optional(),
        xl: z.number().optional(),
        xxl: z.number().optional(),
        xxxl: z.number().optional(),
      })
      .optional(),
    radius: z
      .object({
        sm: z.number().optional(),
        md: z.number().optional(),
        lg: z.number().optional(),
        xl: z.number().optional(),
        xxl: z.number().optional(),
      })
      .optional(),
  })
  .partial();

// Schema for partial DURATIONS override
const DurationsSchema = z
  .object({
    fast: z.number().optional(),
    normal: z.number().optional(),
    slow: z.number().optional(),
    slower: z.number().optional(),
    slowest: z.number().optional(),
  })
  .partial();

// Schema for partial STAGGER override
const StaggerSchema = z
  .object({
    fast: z.number().optional(),
    normal: z.number().optional(),
    slow: z.number().optional(),
  })
  .partial();

/**
 * Zod schema for style tokens.
 * All fields are optional so presets only override what they need.
 */
export const StyleTokensSchema = z.object({
  colors: ColorsSchema.optional(),
  fonts: FontsSchema.optional(),
  sizes: SizesSchema.optional(),
  durations: DurationsSchema.optional(),
  stagger: StaggerSchema.optional(),
});

export type StyleTokens = z.infer<typeof StyleTokensSchema>;

export interface StylePreset {
  name: string;
  displayName: string;
  description: string;
  tokens: StyleTokens;
}

const DEFAULT_FALLBACK = 'apple-tech';

export class StyleRegistry {
  private presets = new Map<string, StylePreset>();

  /**
   * Register a style preset. Validates tokens against the Zod schema.
   */
  register(preset: StylePreset): void {
    StyleTokensSchema.parse(preset.tokens);
    this.presets.set(preset.name, preset);
  }

  /**
   * Resolve a style name to its preset. Falls back to "apple-tech" for unknown names.
   */
  resolve(name: string): StylePreset {
    const preset = this.presets.get(name);
    if (preset) {
      return preset;
    }
    // Fallback to default
    const fallback = this.presets.get(DEFAULT_FALLBACK);
    if (fallback) {
      return fallback;
    }
    throw new Error(
      `Style "${name}" not found and default "${DEFAULT_FALLBACK}" is not registered`,
    );
  }

  /**
   * List all registered style presets with metadata.
   */
  list(): Array<{ name: string; displayName: string; description: string }> {
    return Array.from(this.presets.values()).map((p) => ({
      name: p.name,
      displayName: p.displayName,
      description: p.description,
    }));
  }
}
