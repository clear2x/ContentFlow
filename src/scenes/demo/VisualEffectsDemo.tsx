// VisualEffectsDemo - Demo compositions for all visual effect components

import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { ThreeScene } from '../../components/new/ThreeScene';
import { MotionBlurWrapper } from '../../components/new/MotionBlurWrapper';
import { LightLeakOverlay } from '../../components/new/LightLeakOverlay';
import { LottieAnimation } from '../../components/new/LottieAnimation';
import type { LottieAnimationData } from '@remotion/lottie';
import { HeroTitle } from '../../components/new/HeroTitle';
import { MetricCard } from '../../components/new/MetricCard';
import { COLORS, FONTS, SIZES } from '../../design-system/tokens';
import demoLottieData from '../../components/new/assets/demo-lottie.json';

// Demo 1: ThreeScene with rotating torus knot
export const DemoThreeScene: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <ThreeScene
        geometry="torusKnot"
        rotationSpeed={0.5}
        color={COLORS.primary}
        metalness={0.8}
        roughness={0.2}
      />
    </AbsoluteFill>
  );
};

// Demo 2: Motion blur applied to animated MetricCard
export const DemoMotionBlur: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Moving element to showcase motion blur
  const translateX = interpolate(frame % 120, [0, 60, 120], [-200, 200, -200], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const entranceOpacity = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 100 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.background,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MotionBlurWrapper shutterAngle={180} samples={10}>
        <div
          style={{
            transform: `translateX(${translateX}px)`,
            opacity: entranceOpacity,
          }}
        >
          <MetricCard value={99.9} suffix="%" label="Accuracy" description="Frame-driven counter with motion blur" />
        </div>
      </MotionBlurWrapper>
    </AbsoluteFill>
  );
};

// Demo 3: HeroTitle with light leak overlay
export const DemoLightLeak: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
        }}
      >
        <HeroTitle
          title="Visual Effects"
          subtitle="Cinematic light leaks"
          tags={['3D', 'Motion Blur', 'Lottie']}
        />
      </div>
      <LightLeakOverlay intensity={0.6} seed={42} hueShift={0} />
    </AbsoluteFill>
  );
};

// Demo 4: Lottie animation with demo-lottie.json
export const DemoLottie: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.background,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <LottieAnimation
        animationData={demoLottieData as unknown as LottieAnimationData}
        width={400}
        height={400}
        speed={1}
        startDelay={0}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 120,
          color: COLORS.textSecondary,
          fontFamily: FONTS.text,
          fontSize: SIZES.body,
        }}
      >
        Lottie circle scale animation (demo-lottie.json)
      </div>
    </AbsoluteFill>
  );
};

// Demo 5: All effects combined in a grid sequence
export const DemoAllEffects: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Section headers
  const labelOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Transition between effect showcases
  const section = Math.min(
    Math.floor((frame / durationInFrames) * 4),
    3,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      {/* Section label */}
      <div
        style={{
          position: 'absolute',
          top: 40,
          left: 80,
          color: COLORS.textSecondary,
          fontFamily: FONTS.text,
          fontSize: SIZES.h4,
          opacity: labelOpacity,
        }}
      >
        {['3D Scene', 'Motion Blur', 'Light Leak', 'Lottie Animation'][section]}
      </div>

      {/* Section content */}
      {section === 0 && (
        <div style={{ position: 'absolute', inset: 0, top: 80 }}>
          <ThreeScene geometry="torusKnot" rotationSpeed={0.8} />
        </div>
      )}
      {section === 1 && (
        <DemoMotionBlur />
      )}
      {section === 2 && (
        <>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
            }}
          >
            <HeroTitle title="FilmStorm Quality" subtitle="Light leak overlay" />
          </div>
          <LightLeakOverlay intensity={0.7} seed={7} hueShift={30} />
        </>
      )}
      {section === 3 && (
        <DemoLottie />
      )}
    </AbsoluteFill>
  );
};
