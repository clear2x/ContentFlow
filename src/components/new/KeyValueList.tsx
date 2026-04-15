// KeyValueList - 键值对列表组件
// 用于展示配置项、环境变量、设置参数等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface KeyValueListProps {
  title?: string;
  items: Array<{
    key: string;
    value: string;
    description?: string;
    highlight?: boolean;
  }>;
  variant?: 'table' | 'card' | 'compact';
  startDelay?: number;
}

export const KeyValueList: React.FC<KeyValueListProps> = ({
  title,
  items,
  variant = 'table',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxxl,
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h2,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.xl,
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
      )}

      <div style={{ width: '100%', maxWidth: 900 }}>
        {items.map((item, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * 6);
          const itemSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 22, stiffness: 100 },
          });
          const itemOpacity = interpolate(itemFrame, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
          });

          const isHighlight = item.highlight ?? false;
          const accentColor = colors.primary;

          if (variant === 'compact') {
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: sizes.spacing.md,
                  padding: `${sizes.spacing.sm}px 0`,
                  opacity: itemOpacity,
                  transform: `translateX(${-10 + itemSpring * 10}px)`,
                  borderBottom: `1px solid ${colors.backgroundSecondary}40`,
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: sizes.body,
                    color: isHighlight ? accentColor : colors.textSecondary,
                    fontWeight: 600,
                    minWidth: 200,
                    flexShrink: 0,
                  }}
                >
                  {item.key}
                </span>
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: sizes.body,
                    color: colors.text,
                  }}
                >
                  {item.value}
                </span>
              </div>
            );
          }

          // table / card variant
          return (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: `${sizes.spacing.md}px ${sizes.spacing.lg}px`,
                backgroundColor: isHighlight ? `${accentColor}10` : `${colors.backgroundElevated}20`,
                borderRadius: sizes.radius.md,
                border: isHighlight ? `1px solid ${accentColor}40` : `1px solid ${colors.backgroundSecondary}30`,
                marginBottom: variant === 'card' ? sizes.spacing.md : 2,
                opacity: itemOpacity,
                transform: `translateX(${-15 + itemSpring * 15}px)`,
              }}
            >
              {/* Key */}
              <div
                style={{
                  minWidth: 240,
                  maxWidth: 300,
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: sizes.body,
                    color: isHighlight ? accentColor : colors.text,
                    fontWeight: 600,
                  }}
                >
                  {item.key}
                </span>
              </div>

              {/* Separator */}
              <div
                style={{
                  color: colors.textTertiary,
                  fontFamily: fonts.mono,
                  fontSize: sizes.body,
                  margin: `0 ${sizes.spacing.md}px`,
                }}
              >
                =
              </div>

              {/* Value */}
              <div style={{ flex: 1 }}>
                <span
                  style={{
                    fontFamily: variant === 'card' ? fonts.mono : fonts.text,
                    fontSize: sizes.body,
                    color: isHighlight ? accentColor : colors.textSecondary,
                    wordBreak: 'break-all',
                  }}
                >
                  {item.value}
                </span>
                {item.description && variant === 'card' && (
                  <div
                    style={{
                      fontFamily: fonts.text,
                      fontSize: sizes.caption ?? 14,
                      color: colors.textTertiary,
                      marginTop: 2,
                    }}
                  >
                    {item.description}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
