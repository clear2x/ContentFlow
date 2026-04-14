// FeatureCard - 特性卡片组件
// 用于展示功能特性，带图标和描述

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';
import { Zap, Lock, Wrench, IconProps } from './Icons';

interface FeatureCardProps {
  icon: 'zap' | 'lock' | 'wrench' | string; // 图标名称
  title: string;
  description: string;
  delay?: number;
  cardWidth?: number; // 外部指定的卡片宽度
}

// 图标映射
const iconMap: Record<string, React.FC<IconProps>> = {
  zap: Zap,
  lock: Lock,
  wrench: Wrench,
};

export const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
  delay = 0,
  cardWidth,
}) => {
  const { fps, width: canvasWidth } = useVideoConfig();
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  const itemFrame = Math.max(0, frame - delay);

  // 整体入场
  const scale = spring({
    frame: itemFrame,
    fps,
    config: { damping: 25, stiffness: 100, mass: 1 },
  });

  const opacity = interpolate(itemFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  const y = interpolate(itemFrame, [0, 20], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 图标缩放
  const iconScale = spring({
    frame: itemFrame - 5,
    fps,
    config: { damping: 15, stiffness: 150 },
  });

  // 描述文字延迟入场
  const descOpacity = interpolate(itemFrame - 10, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 获取图标组件
  const IconComponent = iconMap[icon] || Zap;

  return (
    <div
      style={{
        width: cardWidth ?? Math.min(400, Math.floor((canvasWidth - 200) / 3)),
        padding: sizes.spacing.xl,
        backgroundColor: `${colors.backgroundElevated}60`,
        borderRadius: sizes.radius.lg,
        border: `1px solid ${colors.backgroundSecondary}`,
        opacity: opacity,
        transform: `scale(${0.95 + scale * 0.05}) translateY(${y}px)`,
        backdropFilter: 'blur(20px)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部光晕 */}
      <div
        style={{
          position: 'absolute',
          top: -50,
          right: -50,
          width: 150,
          height: 150,
          background: `radial-gradient(circle, ${colors.primary}15 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />

      {/* 图标 */}
      <div
        style={{
          width: 56,
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: `${colors.primary}15`,
          borderRadius: sizes.radius.md,
          marginBottom: sizes.spacing.lg,
          transform: `scale(${iconScale})`,
          border: `1px solid ${colors.primary}30`,
        }}
      >
        <IconComponent size={28} color={colors.primary} />
      </div>

      {/* 标题 */}
      <h3
        style={{
          fontSize: sizes.h3,
          fontWeight: 600,
          color: colors.text,
          fontFamily: fonts.display,
          marginBottom: sizes.spacing.sm,
          letterSpacing: '-0.5px',
        }}
      >
        {title}
      </h3>

      {/* 描述 */}
      <p
        style={{
          fontSize: sizes.body,
          color: colors.textSecondary,
          fontFamily: fonts.text,
          lineHeight: 1.6,
          opacity: descOpacity,
        }}
      >
        {description}
      </p>

      {/* 底部装饰线 */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`,
          opacity: interpolate(itemFrame - 15, [0, 20], [0, 0.5], {
            extrapolateLeft: 'clamp',
          }),
        }}
      />
    </div>
  );
};

// 多个卡片的网格布局
interface FeatureGridProps {
  features: Array<{
    icon: 'zap' | 'lock' | 'wrench' | string;
    title: string;
    description: string;
  }>;
  columns?: 2 | 3 | 4;
}

export const FeatureGrid: React.FC<FeatureGridProps> = ({
  features,
  columns = 3,
}) => {
  const { colors, sizes } = useStyleTokens();
  const { width: canvasWidth } = useVideoConfig();

  const getColumnGap = () => {
    switch (columns) {
      case 2: return 60;
      case 3: return 40;
      case 4: return 30;
      default: return 40;
    }
  };

  const getRowGap = () => 40;
  const gap = getColumnGap();

  // Calculate responsive card width to fill the canvas
  const cardWidth = Math.floor(
    (canvasWidth - 160 - gap * (columns - 1)) / columns, // 160px for side padding
  );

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
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: `${getRowGap()}px ${gap}px`,
        }}
      >
        {features.map((feature, index) => (
          <FeatureCard
            key={index}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
            delay={15 + index * 12}
            cardWidth={cardWidth}
          />
        ))}
      </div>
    </div>
  );
};
