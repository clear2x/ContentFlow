// LottieAnimation - Lottie animation player for Remotion
// Frame-synchronized Lottie rendering via @remotion/lottie

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { Lottie, type LottieAnimationData } from '@remotion/lottie';

interface LottieAnimationProps {
  animationData: LottieAnimationData;
  width?: number;
  height?: number;
  loop?: boolean;
  speed?: number;
  startDelay?: number;
}

export const LottieAnimation: React.FC<LottieAnimationProps> = ({
  animationData,
  width = 400,
  height = 400,
  loop = false,
  speed = 1,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance scale animation
  const entranceScale = spring({
    frame: frame - startDelay,
    fps,
    config: { damping: 20, stiffness: 100 },
  });

  return (
    <div
      style={{
        width,
        height,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `scale(${entranceScale})`,
      }}
    >
      <Lottie
        animationData={animationData}
        loop={loop}
        playbackRate={speed}
        style={{ width, height }}
      />
    </div>
  );
};

export type { LottieAnimationProps };
