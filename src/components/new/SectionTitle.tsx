// SectionTitle - 章节标题组件
// 用于视频分段，简洁有力

import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill, Easing } from 'remotion';
import { useStyleTokens } from '../../compositions/SceneRenderer';

interface SectionTitleProps {
  title: string;
  sectionNumber?: number;  // 章节序号，如 "01"
  description?: string;
}

export const SectionTitle: React.FC<SectionTitleProps> = ({
  title,
  sectionNumber,
  description,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  // 序号动画
  const numberProgress = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });

  // 标题从左滑入
  const titleX = interpolate(frame, [8, 28], [-60, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const titleOpacity = interpolate(frame, [8, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 描述淡入
  const descOpacity = interpolate(frame, [20, 40], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // 指示条
  const barScale = interpolate(frame, [5, 25], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.exp),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        paddingLeft: 200,
        paddingRight: 200,
      }}
    >
      {/* 背景装饰 */}
      <div
        style={{
          position: 'absolute',
          right: 100,
          top: '50%',
          transform: 'translateY(-50%)',
          fontSize: 400,
          fontWeight: 700,
          color: colors.backgroundElevated,
          fontFamily: fonts.display,
          opacity: 0.5,
          lineHeight: 1,
        }}
      >
        {sectionNumber?.toString().padStart(2, '0')}
      </div>

      {/* 左侧指示条 */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: '50%',
          width: 4,
          height: 120,
          backgroundColor: colors.primary,
          transform: `translateY(-50%) scaleY(${barScale})`,
          borderRadius: 2,
        }}
      />

      {/* 内容区 */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* 序号 */}
        {sectionNumber && (
          <div
            style={{
              fontSize: sizes.h4,
              color: colors.primary,
              fontFamily: fonts.mono,
              fontWeight: 500,
              marginBottom: sizes.spacing.sm,
              opacity: numberProgress,
              transform: `translateX(${(1 - numberProgress) * -20}px)`,
              letterSpacing: '2px',
            }}
          >
            {String(sectionNumber).padStart(2, '0')}
          </div>
        )}

        {/* 标题 */}
        <h2
          style={{
            fontSize: sizes.h1,
            fontWeight: 700,
            color: colors.text,
            fontFamily: fonts.display,
            letterSpacing: '-1px',
            lineHeight: 1.2,
            opacity: titleOpacity,
            transform: `translateX(${titleX}px)`,
            marginBottom: description ? sizes.spacing.md : 0,
          }}
        >
          {title}
        </h2>

        {/* 描述 */}
        {description && (
          <p
            style={{
              fontSize: sizes.h4,
              color: colors.textSecondary,
              fontFamily: fonts.text,
              lineHeight: 1.6,
              maxWidth: 800,
              opacity: descOpacity,
            }}
          >
            {description}
          </p>
        )}
      </div>

      {/* 底部进度指示 */}
      <div
        style={{
          position: 'absolute',
          bottom: 80,
          left: 120,
          right: 120,
          height: 2,
          backgroundColor: colors.backgroundElevated,
          borderRadius: 1,
        }}
      >
        <div
          style={{
            width: '20%',
            height: '100%',
            backgroundColor: colors.primary,
            borderRadius: 1,
            opacity: interpolate(frame, [30, 50], [0, 1], {
              extrapolateLeft: 'clamp',
            }),
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
