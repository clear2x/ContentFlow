// ProgressBar - 进度条组件
// 用于展示完成状态、评分、百分比等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface ProgressBarProps {
  label: string;
  value: number;       // 当前值
  max?: number;        // 最大值，默认 100
  suffix?: string;     // 后缀，如 "%"
  color?: string;      // 进度条颜色
  height?: number;     // 进度条高度
  showValue?: boolean; // 是否显示数值
  variant?: 'rounded' | 'sharp' | 'gradient';
  startDelay?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  value,
  max = 100,
  suffix = '%',
  color,
  height = 24,
  showValue = true,
  variant = 'rounded',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();
  const barColor = color ?? colors.primary;

  const itemFrame = Math.max(0, frame - startDelay);

  // 进度条填充动画
  const progressSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 22, stiffness: 80, mass: 1 },
  });

  const percentage = Math.min(value / max, 1);
  const fillWidth = progressSpring * percentage * 100;

  // 文字淡入
  const textOpacity = interpolate(itemFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 数值滚动
  const displayValue = Math.floor(progressSpring * value);

  const borderRadius = variant === 'sharp' ? 2 : variant === 'rounded' ? height / 2 : height / 2;

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 1000,
        opacity: textOpacity,
      }}
    >
      {/* 标签和数值 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: sizes.spacing.sm,
        }}
      >
        <span
          style={{
            fontFamily: fonts.text,
            fontSize: sizes.h4,
            fontWeight: 600,
            color: colors.text,
          }}
        >
          {label}
        </span>
        {showValue && (
          <span
            style={{
              fontFamily: fonts.display,
              fontSize: sizes.h4,
              fontWeight: 700,
              color: barColor,
            }}
          >
            {displayValue}{suffix}
          </span>
        )}
      </div>

      {/* 进度条背景 */}
      <div
        style={{
          width: '100%',
          height,
          backgroundColor: `${colors.backgroundElevated}60`,
          borderRadius,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* 进度条填充 */}
        <div
          style={{
            width: `${fillWidth}%`,
            height: '100%',
            borderRadius,
            background: variant === 'gradient'
              ? `linear-gradient(90deg, ${barColor}, ${barColor}cc, ${barColor}88)`
              : barColor,
            position: 'relative',
            transition: 'none',
          }}
        >
          {/* 光泽效果 */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '50%',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.15), transparent)',
              borderRadius: `${borderRadius}px ${borderRadius}px 0 0`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

// 多个进度条的容器
export interface ProgressGroupProps {
  items: Array<{
    label: string;
    value: number;
    max?: number;
    suffix?: string;
    color?: string;
  }>;
  direction?: 'vertical' | 'horizontal';
  startDelay?: number;
}

export const ProgressGroup: React.FC<ProgressGroupProps> = ({
  items = [],
  direction = 'vertical',
  startDelay = 0,
}) => {
  const { colors, sizes } = useStyleTokens();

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
      <div
        style={{
          display: 'flex',
          flexDirection: direction === 'vertical' ? 'column' : 'row',
          gap: sizes.spacing.xl,
          width: '100%',
          maxWidth: 1000,
        }}
      >
        {items.map((item, index) => (
          <ProgressBar
            key={index}
            label={item.label}
            value={item.value}
            max={item.max}
            suffix={item.suffix}
            color={item.color}
            startDelay={startDelay + index * 10}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
