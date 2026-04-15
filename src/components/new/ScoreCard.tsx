// ScoreCard - 评分卡组件
// 用于展示评价、打分、等级等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface ScoreCardProps {
  title?: string;
  scores: Array<{
    label: string;
    value: number;
    maxValue?: number;
    color?: string;
  }>;
  overallLabel?: string;
  startDelay?: number;
}

const PALETTE = ['#007AFF', '#5AC8FA', '#34C759', '#FF9500', '#AF52DE', '#FF2D55'];

export const ScoreCard: React.FC<ScoreCardProps> = ({
  title,
  scores,
  overallLabel = '总分',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  // 计算总分
  const totalMax = scores.reduce((sum, s) => sum + (s.maxValue ?? 10), 0);
  const totalValue = scores.reduce((sum, s) => sum + s.value, 0);

  // 容器淡入
  const containerOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxxl,
        opacity: containerOpacity,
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
          width: '100%',
          maxWidth: 700,
          display: 'flex',
          flexDirection: 'column',
          gap: sizes.spacing.lg,
        }}
      >
        {/* 评分项 */}
        {scores.map((score, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * 8);
          const itemSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 22, stiffness: 100 },
          });
          const itemOpacity = interpolate(itemFrame, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
          });

          const max = score.maxValue ?? 10;
          const percent = score.value / max;
          const barColor = score.color ?? PALETTE[index % PALETTE.length];
          const displayValue = Math.floor(itemSpring * score.value * 10) / 10;

          return (
            <div
              key={index}
              style={{
                opacity: itemOpacity,
                transform: `translateX(${-8 + itemSpring * 8}px)`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span
                  style={{
                    fontFamily: fonts.text,
                    fontSize: sizes.body,
                    color: colors.text,
                    fontWeight: 500,
                  }}
                >
                  {score.label}
                </span>
                <span
                  style={{
                    fontFamily: fonts.display,
                    fontSize: sizes.body,
                    color: barColor,
                    fontWeight: 700,
                  }}
                >
                  {displayValue}/{max}
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 8,
                  backgroundColor: `${colors.backgroundElevated}60`,
                  borderRadius: 4,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${itemSpring * percent * 100}%`,
                    height: '100%',
                    backgroundColor: barColor,
                    borderRadius: 4,
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* 总分 */}
        {scores.length > 1 && (
          <div
            style={{
              marginTop: sizes.spacing.md,
              paddingTop: sizes.spacing.md,
              borderTop: `1px solid ${colors.backgroundSecondary}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontFamily: fonts.text,
                fontSize: sizes.h4,
                color: colors.textSecondary,
                fontWeight: 500,
              }}
            >
              {overallLabel}
            </span>
            <span
              style={{
                fontFamily: fonts.display,
                fontSize: sizes.h2,
                color: colors.primary,
                fontWeight: 700,
                letterSpacing: '-1px',
              }}
            >
              {totalValue}/{totalMax}
            </span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
