// LightLeakOverlay - Cinematic light leak overlay for Remotion
// Uses @remotion/light-leaks for WebGL-based cinematic effects

import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { LightLeak } from '@remotion/light-leaks';

interface LightLeakOverlayProps {
  intensity?: number;     // 0-1, default 0.5
  seed?: number;          // random seed for variation, default 1
  hueShift?: number;      // hue shift in degrees, default 0
  startDelay?: number;    // frames before effect starts
}

export const LightLeakOverlay: React.FC<LightLeakOverlayProps> = ({
  intensity = 0.5,
  seed = 1,
  hueShift = 0,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Fade in opacity for entrance
  const opacity = interpolate(frame - startDelay, [0, 20], [0, intensity], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Fade out at the end
  const fadeOutOpacity = interpolate(
    frame,
    [durationInFrames - 30, durationInFrames],
    [opacity, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );

  const effectiveOpacity = frame < durationInFrames - 30 ? opacity : fadeOutOpacity;

  return (
    <AbsoluteFill style={{ opacity: effectiveOpacity, pointerEvents: 'none' }}>
      <LightLeak
        durationInFrames={durationInFrames}
        seed={seed}
        hueShift={hueShift}
      />
    </AbsoluteFill>
  );
};

export type { LightLeakOverlayProps };
