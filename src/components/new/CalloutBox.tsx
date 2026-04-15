// CalloutBox.tsx - Alert/callout box for warnings, tips, key takeaways

import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  AbsoluteFill,
  Easing,
} from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';
import { Info, Alert, Check, Close, Star, type IconProps } from './Icons';

export interface CalloutBoxProps {
  title: string;
  description?: string;
  variant?: 'info' | 'warning' | 'success' | 'error' | 'tip';
  icon?: string;
  startDelay?: number;
}

// Variant color mapping
const variantColorMap: Record<string, string> = {
  info: 'primary',
  warning: 'warning',
  success: 'success',
  error: 'error',
  tip: 'accent',
};

// Default icon per variant
const variantIconMap: Record<string, React.FC<IconProps>> = {
  info: Info,
  warning: Alert,
  success: Check,
  error: Close,
  tip: Star,
};

// Custom icon lookup
const customIconMap: Record<string, React.FC<IconProps>> = {
  info: Info,
  alert: Alert,
  check: Check,
  close: Close,
  star: Star,
};

function resolveIcon(iconName: string): React.FC<IconProps> | null {
  return customIconMap[iconName.toLowerCase()] ?? null;
}

function getColorForVariant(colors: Record<string, string>, variant: string): string {
  const key = variantColorMap[variant] ?? 'primary';
  return (colors as Record<string, string>)[key] ?? colors.primary;
}

export const CalloutBox: React.FC<CalloutBoxProps> = ({
  title,
  description,
  variant = 'info',
  icon,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const accentColor = getColorForVariant(colors, variant);

  // Slide-in from left animation
  const slideX = interpolate(frame - startDelay, [0, 20], [-60, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  const opacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Resolve icon: custom icon > variant default icon
  const IconComponent = icon
    ? (resolveIcon(icon) ?? variantIconMap[variant])
    : variantIconMap[variant];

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
          maxWidth: 1000,
          width: '100%',
          padding: sizes.spacing.xl,
          opacity,
          transform: `translateX(${slideX}px)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: sizes.spacing.md,
            padding: sizes.spacing.lg,
            backgroundColor: `${colors.backgroundElevated}80`,
            borderRadius: sizes.radius.lg,
            borderLeft: `4px solid ${accentColor}`,
            backdropFilter: 'blur(10px)',
          }}
        >
          {/* Icon on the left */}
          {IconComponent && (
            <div
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'flex-start',
                paddingTop: 2,
              }}
            >
              <IconComponent size={24} color={accentColor} />
            </div>
          )}

          {/* Title + Description on the right */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: sizes.spacing.xs,
            }}
          >
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: sizes.h4,
                fontWeight: 600,
                color: colors.text,
                lineHeight: 1.3,
              }}
            >
              {title}
            </span>
            {description && (
              <span
                style={{
                  fontFamily: fonts.body,
                  fontSize: sizes.body,
                  color: colors.textSecondary,
                  lineHeight: 1.5,
                }}
              >
                {description}
              </span>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
