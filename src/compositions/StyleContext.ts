import React, { createContext, useContext } from 'react';
import { COLORS, DURATIONS, FONTS, SIZES, STAGGER, SUBTITLE } from '../design-system/tokens';

/**
 * Design tokens that can be overridden via style props.
 * Components can read these through StyleContext.
 */
export interface StyleTokens {
  colors?: Partial<typeof COLORS>;
  fonts?: Partial<typeof FONTS>;
  sizes?: Partial<typeof SIZES>;
  durations?: Partial<typeof DURATIONS>;
  stagger?: Partial<typeof STAGGER>;
  subtitle?: Partial<typeof SUBTITLE>;
}

/**
 * Resolved style context value — full token objects with overrides applied.
 */
export interface StyleContextValue {
  colors: typeof COLORS;
  fonts: typeof FONTS;
  sizes: typeof SIZES;
  durations: typeof DURATIONS;
  stagger: typeof STAGGER;
  subtitle: typeof SUBTITLE;
}

/**
 * React context for style token overrides.
 * Provides defaults from design-system/tokens.ts, with overrides from DynamicVideo props.
 *
 * This is in a separate file from SceneRenderer to avoid circular dependencies:
 * components -> StyleContext (this file) <- SceneRenderer -> componentMap -> components
 */
export const StyleContext = createContext<StyleContextValue>({
  colors: COLORS,
  fonts: FONTS,
  sizes: SIZES,
  durations: DURATIONS,
  stagger: STAGGER,
  subtitle: SUBTITLE,
});

/**
 * Hook to access resolved style tokens within a composition.
 */
export function useStyleTokens(): StyleContextValue {
  return useContext(StyleContext);
}

/**
 * Build a StyleContextValue by merging base tokens with overrides.
 * Creates new objects at every level (immutable pattern).
 */
export function buildStyleContextValue(overrides?: StyleTokens): StyleContextValue {
  if (!overrides) {
    return {
      colors: COLORS,
      fonts: FONTS,
      sizes: SIZES,
      durations: DURATIONS,
      stagger: STAGGER,
      subtitle: SUBTITLE,
    };
  }

  return {
    colors: { ...COLORS, ...overrides.colors },
    fonts: { ...FONTS, ...overrides.fonts },
    sizes: { ...SIZES, ...(overrides.sizes as Partial<typeof SIZES>) },
    durations: { ...DURATIONS, ...overrides.durations },
    stagger: { ...STAGGER, ...overrides.stagger },
    subtitle: { ...SUBTITLE, ...overrides.subtitle },
  };
}
