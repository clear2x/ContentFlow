import React, { createContext, useContext, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { resolveComponent } from './componentMap';
import { isPortrait } from './layout-utils';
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
 * Props for the SceneRenderer component.
 */
export interface SceneRendererProps {
  /** Component name from the catalog (e.g. "HeroTitle", "FeatureCard") */
  componentName: string;
  /** Props to spread onto the resolved component */
  componentProps: Record<string, unknown>;
}

/**
 * Renders a single scene by resolving the component name from the catalog.
 *
 * Uses resolveComponent() for lookup, with FeatureCard as fallback
 * for unknown component names (T-05-03 mitigation).
 *
 * Responsive layout: reads width/height via useVideoConfig() and provides
 * orientation context. Each component should use useVideoConfig() internally
 * to adapt its layout to the current resolution. SceneRenderer provides
 * dev-time warnings if the composition dimensions seem problematic.
 */
export const SceneRenderer: React.FC<SceneRendererProps> = ({
  componentName,
  componentProps,
}) => {
  const Component = resolveComponent(componentName);
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();

  // Dev-time warning: flag potentially problematic dimensions at first frame
  // (e.g. extremely small sizes that could cause content overflow)
  if (frame === 0 && (width < 320 || height < 320)) {
    process.stderr.write(
      `[SceneRenderer] Warning: Small composition dimensions ${width}x${height}. ` +
      `Components may overflow. Consider using a profile with at least 320px in each dimension.\n`,
    );
  }

  return (
    <AbsoluteFill>
      <Component {...componentProps} />
    </AbsoluteFill>
  );
};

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
