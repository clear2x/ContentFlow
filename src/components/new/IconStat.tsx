// IconStat - 图标统计卡片
// 用于快速展示带图标的统计数据

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface IconStatProps {
  icon: string;
  value: string;
  label: string;
  description?: string;
  color?: string;
  delay?: number;
}

// 图标名称到 Unicode 的简单映射
const ICON_MAP: Record<string, string> = {
  zap: '\u26A1',
  users: '\u{1F465}',
  server: '\u{1F5A5}',
  clock: '\u23F0',
  chart: '\u{1F4C8}',
  shield: '\u{1F6E1}',
  globe: '\u{1F310}',
  cpu: '\u{1F4BB}',
  database: '\u{1F5C4}',
  rocket: '\u{1F680}',
  star: '\u2B50',
  heart: '\u2764',
  check: '\u2705',
  target: '\u{1F3AF}',
  fire: '\u{1F525}',
  trophy: '\u{1F3C6}',
};

const getIconChar = (iconName: string): string => {
  return ICON_MAP[iconName] ?? ICON_MAP.zap;
};

export const IconStat: React.FC<IconStatProps> = ({
  icon,
  value,
  label,
  description,
  color,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();
  const accentColor = color ?? colors.primary;

  const itemFrame = Math.max(0, frame - delay);

  // 卡片弹入
  const cardSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const cardOpacity = interpolate(itemFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 数值延迟淡入
  const valueOpacity = interpolate(itemFrame - 8, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: `${sizes.spacing.xl}px ${sizes.spacing.xl}px`,
        backgroundColor: `${colors.backgroundElevated}30`,
        borderRadius: sizes.radius.lg,
        border: `1px solid ${colors.backgroundSecondary}`,
        opacity: cardOpacity,
        transform: `scale(${0.92 + cardSpring * 0.08})`,
        backdropFilter: 'blur(10px)',
        minWidth: 180,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部光晕 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '60%',
          height: 1,
          background: `linear-gradient(90deg, transparent, ${accentColor}66, transparent)`,
        }}
      />

      {/* 图标 */}
      <div
        style={{
          fontSize: 36,
          marginBottom: sizes.spacing.md,
          opacity: cardSpring,
        }}
      >
        {getIconChar(icon)}
      </div>

      {/* 数值 */}
      <div
        style={{
          fontFamily: fonts.display,
          fontSize: sizes.h2,
          fontWeight: 700,
          color: colors.text,
          letterSpacing: '-1px',
          lineHeight: 1.1,
          opacity: valueOpacity,
        }}
      >
        {value}
      </div>

      {/* 标签 */}
      <div
        style={{
          fontFamily: fonts.text,
          fontSize: sizes.body,
          color: colors.textSecondary,
          marginTop: sizes.spacing.xs,
          textAlign: 'center',
        }}
      >
        {label}
      </div>

      {/* 描述 */}
      {description && (
        <div
          style={{
            fontFamily: fonts.text,
            fontSize: sizes.caption ?? 14,
            color: colors.textTertiary,
            marginTop: sizes.spacing.xs,
            textAlign: 'center',
            opacity: valueOpacity,
          }}
        >
          {description}
        </div>
      )}
    </div>
  );
};

// 多个 IconStat 的容器
export interface IconStatGroupProps {
  items: Array<{
    icon: string;
    value: string;
    label: string;
    description?: string;
    color?: string;
  }>;
  columns?: number;
  startDelay?: number;
}

export const IconStatGroup: React.FC<IconStatGroupProps> = ({
  items = [],
  columns = 3,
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
          flexWrap: 'wrap',
          gap: sizes.spacing.xl,
          justifyContent: 'center',
          maxWidth: 1200,
        }}
      >
        {items.map((item, index) => (
          <div
            key={index}
            style={{
              width: `${Math.floor((100 - (columns - 1) * 2) / columns)}%`,
              minWidth: 180,
              maxWidth: 300,
            }}
          >
            <IconStat
              icon={item.icon}
              value={item.value}
              label={item.label}
              description={item.description}
              color={item.color}
              delay={startDelay + index * 8}
            />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
