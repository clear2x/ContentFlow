// TabView - 标签页切换组件
// 用于对比多个视角、展示不同方案、分类内容

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface TabViewProps {
  title?: string;
  tabs: Array<{
    label: string;
    content: string;
    icon?: string;
  }>;
  activeIndex?: number;
  startDelay?: number;
}

export const TabView: React.FC<TabViewProps> = ({
  title,
  tabs,
  activeIndex = 0,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const activeTab = tabs[activeIndex] ?? tabs[0];

  // 容器淡入
  const containerOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 标签页头部动画
  const headerSpring = spring({
    frame: Math.max(0, frame - startDelay),
    fps,
    config: { damping: 22, stiffness: 100 },
  });

  // 内容区动画
  const contentFrame = Math.max(0, frame - startDelay - 15);
  const contentOpacity = interpolate(contentFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });
  const contentSpring = spring({
    frame: contentFrame,
    fps,
    config: { damping: 25, stiffness: 80 },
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
          maxWidth: 1000,
          backgroundColor: `${colors.backgroundElevated}20`,
          borderRadius: sizes.radius.lg,
          border: `1px solid ${colors.backgroundSecondary}`,
          overflow: 'hidden',
        }}
      >
        {/* Tab 头部 */}
        <div
          style={{
            display: 'flex',
            borderBottom: `1px solid ${colors.backgroundSecondary}`,
            transform: `translateY(${-5 + headerSpring * 5}px)`,
          }}
        >
          {tabs.map((tab, index) => {
            const isActive = index === activeIndex;
            return (
              <div
                key={index}
                style={{
                  flex: 1,
                  padding: `${sizes.spacing.md}px ${sizes.spacing.lg}px`,
                  textAlign: 'center',
                  fontFamily: fonts.text,
                  fontSize: sizes.h4,
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? colors.primary : colors.textTertiary,
                  backgroundColor: isActive ? `${colors.primary}08` : 'transparent',
                  borderBottom: isActive ? `2px solid ${colors.primary}` : '2px solid transparent',
                  cursor: 'default',
                }}
              >
                {tab.label}
              </div>
            );
          })}
        </div>

        {/* Tab 内容 */}
        <div
          style={{
            padding: `${sizes.spacing.xl}px ${sizes.spacing.xxl}px`,
            opacity: contentOpacity,
            transform: `translateY(${8 - contentSpring * 8}px)`,
          }}
        >
          <div
            style={{
              fontFamily: fonts.text,
              fontSize: sizes.body,
              color: colors.text,
              lineHeight: 1.8,
              whiteSpace: 'pre-wrap',
            }}
          >
            {activeTab?.content ?? ''}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
