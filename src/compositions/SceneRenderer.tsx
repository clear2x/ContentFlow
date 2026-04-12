import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { resolveComponent } from './componentMap';
// Re-export for backward compatibility
export { StyleContext, useStyleTokens, buildStyleContextValue } from './StyleContext';
export type { StyleTokens, StyleContextValue } from './StyleContext';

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
