// MetricCard - 数据指标卡片
// 用于展示数字、统计数据，带数字滚动动画

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

interface MetricCardProps {
  value: number;
  suffix?: string;        // 后缀，如 "%", "x", "+"
  prefix?: string;        // 前缀，如 "$"
  label: string;
  description?: string;
  delay?: number;
  cardWidth?: number;     // 外部指定的卡片宽度
}

// 数字滚动动画
const AnimatedNumber: React.FC<{
  value: number;
  frame: number;
  delay: number;
  duration: number;
}> = ({ value, frame, delay, duration }) => {
  const progress = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 使用指数缓动让大数字滚动更快
  const easedProgress = Math.pow(progress, 0.8);
  const currentValue = Math.floor(easedProgress * value);

  // 格式化数字（添加千分位）
  const formatted = currentValue.toLocaleString();

  return <span>{formatted}</span>;
};

export const MetricCard: React.FC<MetricCardProps> = ({
  value,
  suffix = '',
  prefix = '',
  label,
  description,
  delay = 0,
  cardWidth,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: canvasWidth } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();
  const effectiveWidth = cardWidth ?? Math.min(400, Math.floor((canvasWidth - 160) / 3));

  const itemFrame = Math.max(0, frame - delay);

  // 卡片入场
  const cardSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 25, stiffness: 120 },
  });

  const cardOpacity = interpolate(itemFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 标签入场
  const labelOpacity = interpolate(itemFrame - 10, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 描述入场
  const descOpacity = interpolate(itemFrame - 20, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  return (
    <div
      style={{
        minWidth: 280,
        width: effectiveWidth,
        padding: `${sizes.spacing.xl}px ${sizes.spacing.xxl}px`,
        backgroundColor: `${colors.backgroundElevated}40`,
        borderRadius: sizes.radius.lg,
        border: `1px solid ${colors.backgroundSecondary}`,
        opacity: cardOpacity,
        transform: `scale(${0.96 + cardSpring * 0.04})`,
        backdropFilter: 'blur(20px)',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部渐变 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`,
          opacity: 0.5,
        }}
      />

      {/* 数字 */}
      <div
        style={{
          fontSize: sizes.hero,
          fontWeight: 700,
          color: colors.text,
          fontFamily: fonts.display,
          letterSpacing: '-2px',
          lineHeight: 1,
          marginBottom: sizes.spacing.sm,
        }}
      >
        <span style={{ color: colors.primary }}>{prefix}</span>
        <AnimatedNumber value={value} frame={frame} delay={delay + 10} duration={40} />
        <span style={{ color: colors.primary, fontSize: sizes.h1 }}>{suffix}</span>
      </div>

      {/* 标签 */}
      <div
        style={{
          fontSize: sizes.h4,
          color: colors.textSecondary,
          fontFamily: fonts.text,
          fontWeight: 500,
          opacity: labelOpacity,
          letterSpacing: '1px',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </div>

      {/* 描述 */}
      {description && (
        <div
          style={{
            fontSize: sizes.body,
            color: colors.textTertiary,
            fontFamily: fonts.text,
            marginTop: sizes.spacing.sm,
            opacity: descOpacity,
          }}
        >
          {description}
        </div>
      )}
    </div>
  );
};

// 多个指标的横向展示
interface MetricRowProps {
  metrics: Array<{
    value: number;
    suffix?: string;
    prefix?: string;
    label: string;
    description?: string;
  }>;
}

export const MetricRow: React.FC<MetricRowProps> = ({ metrics = [] }) => {
  const { colors, sizes } = useStyleTokens();
  const { width: canvasWidth } = useVideoConfig();
  // Calculate card width to fill canvas minus padding
  const cardWidth = Math.max(280, Math.floor((canvasWidth - 160 - (metrics.length - 1) * 40) / metrics.length));
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
        padding: sizes.spacing.xxxl,
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: sizes.spacing.xl,
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}
      >
        {metrics.map((metric, index) => (
          <MetricCard
            key={index}
            value={metric.value}
            suffix={metric.suffix}
            prefix={metric.prefix}
            label={metric.label}
            description={metric.description}
            delay={index * 15}
            cardWidth={cardWidth}
          />
        ))}
      </div>
    </div>
  );
};
