// DividerSlide.tsx - Minimal section divider with animated line

import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  AbsoluteFill,
  Easing,
} from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface DividerSlideProps {
  label: string;
  sectionNumber?: number;
  variant?: 'line' | 'dots' | 'gradient';
  startDelay?: number;
}

export const DividerSlide: React.FC<DividerSlideProps> = ({
  label,
  sectionNumber,
  variant = 'line',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  // Label fade-in
  const labelOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  const labelTranslateY = interpolate(frame - startDelay, [0, 15], [15, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Section number fade-in (earlier than label)
  const numberOpacity = interpolate(frame - startDelay, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Line/separator animation (starts after label)
  const lineDelay = startDelay + 10;
  const lineProgress = interpolate(frame - lineDelay, [0, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Dot delays
  const dot1Opacity = interpolate(frame - (lineDelay + 5), [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dot2Opacity = interpolate(frame - (lineDelay + 10), [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dot3Opacity = interpolate(frame - (lineDelay + 15), [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Render the separator based on variant
  const renderSeparator = () => {
    if (variant === 'line') {
      return (
        <div
          style={{
            width: 300 * lineProgress,
            height: 1,
            backgroundColor: colors.textSecondary,
            opacity: 0.4,
          }}
        />
      );
    }

    if (variant === 'dots') {
      return (
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: colors.textSecondary,
              opacity: dot1Opacity * 0.5,
            }}
          />
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: colors.textSecondary,
              opacity: dot2Opacity * 0.5,
            }}
          />
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: colors.textSecondary,
              opacity: dot3Opacity * 0.5,
            }}
          />
        </div>
      );
    }

    if (variant === 'gradient') {
      return (
        <div
          style={{
            width: 300 * lineProgress,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`,
          }}
        />
      );
    }

    return null;
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: sizes.spacing.md,
        }}
      >
        {/* Optional section number above */}
        {sectionNumber !== undefined && (
          <span
            style={{
              fontFamily: fonts.mono,
              fontSize: sizes.caption,
              color: colors.textTertiary,
              opacity: numberOpacity,
              letterSpacing: 2,
            }}
          >
            {String(sectionNumber).padStart(2, '0')}
          </span>
        )}

        {/* Label in the middle */}
        <span
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h2,
            fontWeight: 500,
            color: colors.text,
            opacity: labelOpacity,
            transform: `translateY(${labelTranslateY}px)`,
            letterSpacing: 1,
          }}
        >
          {label}
        </span>

        {/* Animated line/dots/gradient below */}
        {renderSeparator()}
      </div>
    </AbsoluteFill>
  );
};
