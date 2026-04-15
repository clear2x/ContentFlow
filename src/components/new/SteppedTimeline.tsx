// SteppedTimeline - 步骤时间线组件
// 用于展示教程步骤、历史事件、项目里程碑等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface SteppedTimelineProps {
  title?: string;
  steps: Array<{
    time: string;
    title: string;
    description?: string;
    icon?: string;
    color?: string;
  }>;
  direction?: 'horizontal' | 'vertical';
  startDelay?: number;
}

const PALETTE = ['#007AFF', '#5AC8FA', '#34C759', '#FF9500', '#AF52DE', '#FF2D55'];

export const SteppedTimeline: React.FC<SteppedTimelineProps> = ({
  title,
  steps,
  direction = 'vertical',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const isVertical = direction === 'vertical';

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

      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          alignItems: isVertical ? 'flex-start' : 'flex-end',
          gap: 0,
          width: '100%',
          maxWidth: isVertical ? 800 : 1400,
          position: 'relative',
        }}
      >
        {steps.map((step, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * 8);
          const dotSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 15, stiffness: 120 },
          });
          const contentOpacity = interpolate(itemFrame, [5, 20], [0, 1], {
            extrapolateLeft: 'clamp',
          });
          const stepColor = step.color ?? PALETTE[index % PALETTE.length];

          return (
            <div
              key={index}
              style={{
                display: 'flex',
                flexDirection: isVertical ? 'row' : 'column',
                alignItems: isVertical ? 'flex-start' : 'center',
                flex: isVertical ? undefined : 1,
                position: 'relative',
                paddingBottom: isVertical ? sizes.spacing.xl : 0,
                paddingRight: isVertical ? 0 : sizes.spacing.lg,
              }}
            >
              {/* 时间线轴 + 节点 */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: isVertical ? 'column' : 'row',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                {/* 节点圆点 */}
                <div
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    backgroundColor: stepColor,
                    transform: `scale(${dotSpring})`,
                    boxShadow: `0 0 12px ${stepColor}66`,
                    flexShrink: 0,
                  }}
                />

                {/* 连接线 */}
                {index < steps.length - 1 && (
                  <div
                    style={{
                      width: isVertical ? 2 : 60,
                      height: isVertical ? 40 : 2,
                      backgroundColor: `${colors.textTertiary}30`,
                      marginLeft: isVertical ? 7 : 0,
                      marginTop: isVertical ? 0 : 7,
                    }}
                  />
                )}
              </div>

              {/* 内容 */}
              <div
                style={{
                  marginLeft: isVertical ? sizes.spacing.lg : 0,
                  marginTop: isVertical ? 0 : sizes.spacing.md,
                  opacity: contentOpacity,
                  transform: isVertical
                    ? `translateY(${5 - dotSpring * 5}px)`
                    : `translateX(${5 - dotSpring * 5}px)`,
                  maxWidth: isVertical ? 600 : 180,
                }}
              >
                {/* 时间标签 */}
                <div
                  style={{
                    fontFamily: fonts.mono,
                    fontSize: sizes.caption ?? 14,
                    color: stepColor,
                    fontWeight: 600,
                    marginBottom: 2,
                  }}
                >
                  {step.time}
                </div>
                {/* 标题 */}
                <div
                  style={{
                    fontFamily: fonts.display,
                    fontSize: sizes.h4,
                    fontWeight: 600,
                    color: colors.text,
                    marginBottom: 2,
                  }}
                >
                  {step.title}
                </div>
                {/* 描述 */}
                {step.description && (
                  <div
                    style={{
                      fontFamily: fonts.text,
                      fontSize: sizes.caption ?? 14,
                      color: colors.textSecondary,
                      lineHeight: 1.4,
                    }}
                  >
                    {step.description}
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
