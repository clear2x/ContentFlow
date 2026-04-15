// GaugeChart - 仪表盘/量表组件
// 用于展示单个百分比、评分、完成率等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface GaugeChartProps {
  value: number;       // 0-max
  max?: number;        // 默认 100
  label?: string;
  suffix?: string;
  color?: string;
  size?: number;       // 仪表盘直径
  thickness?: number;  // 弧线粗细
  startAngle?: number; // 起始角度（度）
  endAngle?: number;   // 结束角度（度）
  showValue?: boolean;
  startDelay?: number;
}

export const GaugeChart: React.FC<GaugeChartProps> = ({
  value,
  max = 100,
  label,
  suffix = '%',
  color,
  size = 300,
  thickness = 20,
  startAngle = -225,
  endAngle = 45,
  showValue = true,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();
  const arcColor = color ?? colors.primary;

  const itemFrame = Math.max(0, frame - startDelay);

  // 弧线填充动画
  const progressSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 20, stiffness: 60, mass: 1.5 },
  });

  const percentage = Math.min(value / max, 1);
  const displayValue = Math.floor(progressSpring * value);

  // 文字淡入
  const textOpacity = interpolate(itemFrame, [10, 30], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 计算弧线路径
  const radius = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;

  const polarToCartesian = (centerX: number, centerY: number, r: number, angleDeg: number) => {
    const angleRad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: centerX + r * Math.cos(angleRad),
      y: centerY + r * Math.sin(angleRad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number, r: number) => {
    const start = polarToCartesian(cx, cy, r, endDeg);
    const end = polarToCartesian(cx, cy, r, startDeg);
    const largeArcFlag = endDeg - startDeg <= 180 ? 0 : 1;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`;
  };

  // 背景弧（全范围）
  const backgroundArc = describeArc(startAngle, endAngle, radius);

  // 前景弧（按进度）
  const totalSweep = endAngle - startAngle;
  const currentEnd = startAngle + totalSweep * progressSpring * percentage;
  const foregroundArc = describeArc(startAngle, currentEnd, radius);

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
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* 背景弧 */}
        <path
          d={backgroundArc}
          fill="none"
          stroke={`${colors.backgroundElevated}60`}
          strokeWidth={thickness}
          strokeLinecap="round"
        />
        {/* 前景弧 */}
        {percentage > 0 && (
          <path
            d={foregroundArc}
            fill="none"
            stroke={arcColor}
            strokeWidth={thickness}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 8px ${arcColor}66)`,
            }}
          />
        )}
      </svg>

      {/* 中心数值 */}
      {showValue && (
        <div
          style={{
            position: 'absolute',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: textOpacity,
            marginTop: -size * 0.05, // 微调居中
          }}
        >
          <span
            style={{
              fontFamily: fonts.display,
              fontSize: size * 0.22,
              fontWeight: 700,
              color: colors.text,
              letterSpacing: '-2px',
              lineHeight: 1,
            }}
          >
            {displayValue}
            <span style={{ fontSize: size * 0.12, color: arcColor }}>{suffix}</span>
          </span>
          {label && (
            <span
              style={{
                fontFamily: fonts.text,
                fontSize: sizes.body,
                color: colors.textSecondary,
                marginTop: sizes.spacing.xs,
              }}
            >
              {label}
            </span>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
