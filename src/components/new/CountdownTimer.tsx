// CountdownTimer - 倒计时/里程碑组件
// 用于展示倒计时、发布日期、里程碑标记等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface CountdownTimerProps {
  target: string;       // 目标文字，如 "发布日", "Q3 截止"
  value: number;        // 当前倒计时值
  unit?: string;        // 单位：天/小时/分/秒
  maxValue?: number;    // 最大值（用于计算环形进度）
  label?: string;       // 说明文字
  color?: string;
  size?: number;        // 环直径
  startDelay?: number;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  target,
  value,
  unit = '天',
  maxValue,
  label,
  color,
  size = 280,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();
  const accentColor = color ?? colors.primary;

  const itemFrame = Math.max(0, frame - startDelay);
  const maxVal = maxValue ?? Math.max(value * 2, 100);

  // 数值动画
  const valueSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 20, stiffness: 60 },
  });
  const displayValue = Math.floor(valueSpring * value);

  // 环形进度
  const progress = value / maxVal;
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress * valueSpring);

  // 文字淡入
  const textOpacity = interpolate(itemFrame, [10, 25], [0, 1], {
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
      }}
    >
      {/* 目标标签 */}
      <div
        style={{
          fontFamily: fonts.text,
          fontSize: sizes.h4,
          color: colors.textSecondary,
          marginBottom: sizes.spacing.lg,
          textTransform: 'uppercase',
          letterSpacing: '2px',
          opacity: textOpacity,
        }}
      >
        {target}
      </div>

      {/* 环形进度 + 中心数值 */}
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* 背景环 */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`${colors.backgroundElevated}40`}
            strokeWidth={8}
          />
          {/* 进度环 */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              filter: `drop-shadow(0 0 10px ${accentColor}44)`,
            }}
          />
        </svg>

        {/* 中心数值 */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontFamily: fonts.display,
              fontSize: size * 0.28,
              fontWeight: 700,
              color: colors.text,
              letterSpacing: '-2px',
              lineHeight: 1,
            }}
          >
            {displayValue}
          </span>
          <span
            style={{
              fontFamily: fonts.text,
              fontSize: sizes.body,
              color: accentColor,
              fontWeight: 500,
              marginTop: 4,
            }}
          >
            {unit}
          </span>
        </div>
      </div>

      {/* 说明 */}
      {label && (
        <div
          style={{
            fontFamily: fonts.text,
            fontSize: sizes.body,
            color: colors.textSecondary,
            marginTop: sizes.spacing.lg,
            textAlign: 'center',
            opacity: textOpacity,
            maxWidth: 400,
            lineHeight: 1.5,
          }}
        >
          {label}
        </div>
      )}
    </AbsoluteFill>
  );
};
