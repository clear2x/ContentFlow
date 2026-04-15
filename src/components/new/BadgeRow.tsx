// BadgeRow.tsx - Row of badge/tag/chip elements with staggered pop-in animation

import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  AbsoluteFill,
  Easing,
} from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';
import { Zap, type IconProps } from './Icons';

interface BadgeItem {
  label: string;
  icon?: string;
  variant?: 'default' | 'outline' | 'filled';
  color?: string;
}

export interface BadgeRowProps {
  badges: BadgeItem[];
  direction?: 'horizontal' | 'vertical';
  startDelay?: number;
}

// Icon lookup map - subset of commonly used icons for badges
const badgeIconMap: Record<string, React.FC<IconProps>> = {
  zap: Zap,
};

// Try to resolve an icon name to its component, return null if not found
function resolveIcon(iconName?: string): React.FC<IconProps> | null {
  if (!iconName) return null;
  return badgeIconMap[iconName] ?? null;
}

export const BadgeRow: React.FC<BadgeRowProps> = ({
  badges,
  direction = 'horizontal',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const isHorizontal = direction === 'horizontal';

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
          flexDirection: isHorizontal ? 'row' : 'column',
          flexWrap: isHorizontal ? 'wrap' : 'nowrap',
          gap: sizes.spacing.sm,
          justifyContent: 'center',
          alignItems: 'center',
          padding: sizes.spacing.lg,
        }}
      >
        {badges.map((badge, index) => {
          // Staggered entrance: each badge delayed by 5 frames
          const badgeDelay = startDelay + index * 5;
          const badgeFrame = Math.max(0, frame - badgeDelay);

          const scale = spring({
            frame: badgeFrame,
            fps,
            config: { damping: 20, stiffness: 200, mass: 0.8 },
          });

          const opacity = interpolate(badgeFrame, [0, 8], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.quad),
          });

          const variant = badge.variant ?? 'default';
          const badgeColor = badge.color ?? colors.primary;
          const IconComponent = resolveIcon(badge.icon);

          // Variant styles
          let bgStyle: React.CSSProperties = {};
          let textStyle: React.CSSProperties = {};

          if (variant === 'filled') {
            bgStyle = {
              backgroundColor: badgeColor,
              border: 'none',
            };
            textStyle = {
              color: '#FFFFFF',
            };
          } else if (variant === 'outline') {
            bgStyle = {
              backgroundColor: 'transparent',
              border: `1.5px solid ${badgeColor}`,
            };
            textStyle = {
              color: badgeColor,
            };
          } else {
            // default variant: outline border with primary color text
            bgStyle = {
              backgroundColor: 'transparent',
              border: `1.5px solid ${badgeColor}`,
            };
            textStyle = {
              color: badgeColor,
            };
          }

          return (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: `${sizes.spacing.xs}px ${sizes.spacing.sm}px`,
                borderRadius: sizes.radius.xl,
                ...bgStyle,
                opacity,
                transform: `scale(${scale})`,
              }}
            >
              {IconComponent && (
                <IconComponent size={16} color={textStyle.color ?? badgeColor} />
              )}
              <span
                style={{
                  fontFamily: fonts.body,
                  fontSize: sizes.caption,
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  ...textStyle,
                }}
              >
                {badge.label}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
