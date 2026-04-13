// AnimatedList - 带动画的列表组件
// 适用于要点展示、功能列表等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';
import { SPRING_PRESETS, entranceAnimations } from '../../design-system/animations';
import { Check, Computer, Bot, Penguin, IconProps } from './Icons';

// 图标映射
const iconMap: Record<string, React.FC<IconProps>> = {
  computer: Computer,
  bot: Bot,
  penguin: Penguin,
  check: Check,
};

interface ListItem {
  title: string;
  description?: string;
  icon?: 'computer' | 'bot' | 'penguin' | 'check' | string;
}

interface AnimatedListProps {
  items: ListItem[];
  variant?: 'numbered' | 'bulleted' | 'card';
  showCheck?: boolean;
  startDelay?: number;
}

export const AnimatedList: React.FC<AnimatedListProps> = ({
  items = [],
  variant = 'card',
  showCheck = false,
  startDelay = 10,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes, durations, stagger } = useStyleTokens();

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
        padding: sizes.spacing.xxl,
      }}
    >
      <div style={{ maxWidth: 900, width: '100%' }}>
        {items.map((item, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * stagger.slow);
          const itemSpring = spring({
            frame: itemFrame,
            fps,
            config: SPRING_PRESETS.bouncy,
          });
          const itemOpacity = entranceAnimations.fade(itemFrame, durations.normal);
          const translateX = interpolate(itemFrame, [0, durations.normal], [-50, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          // 勾选动画
          const checkProgress = showCheck
            ? interpolate(itemFrame - 20, [0, 15], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            : 0;

          return (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                marginBottom: sizes.spacing.md,
                padding: variant === 'card' ? sizes.spacing.lg : `${sizes.spacing.sm}px 0`,
                backgroundColor: variant === 'card' ? colors.backgroundElevated : 'transparent',
                borderRadius: variant === 'card' ? sizes.radius.md : 0,
                border: variant === 'card' ? `1px solid ${colors.backgroundSecondary}` : 'none',
                transform: `translateX(${translateX}px) scale(${0.95 + itemSpring * 0.05})`,
                opacity: itemOpacity,
              }}
            >
              {/* 序号/图标区域 */}
              <div
                style={{
                  width: 44,
                  height: 44,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: showCheck
                    ? `rgba(52, 199, 89, ${checkProgress})`
                    : colors.primary,
                  color: '#fff',
                  borderRadius: variant === 'card' ? sizes.radius.sm : '50%',
                  fontSize: 18,
                  fontWeight: 600,
                  marginRight: sizes.spacing.md,
                  flexShrink: 0,
                  fontFamily: fonts.text,
                  // eslint-disable-next-line @remotion/non-pure-animation -- false positive: CSS property, not Remotion animation
                  transition: 'background-color 0.3s',
                }}
              >
                {showCheck ? (
                  <Check size={20} color="#fff" />
                ) : item.icon ? (
                  (() => {
                    const IconComponent = iconMap[item.icon];
                    return IconComponent ? <IconComponent size={20} color="#fff" /> : <span>{index + 1}</span>;
                  })()
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>

              {/* 内容区域 */}
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: sizes.h4,
                    fontWeight: 600,
                    color: colors.text,
                    marginBottom: item.description ? sizes.spacing.xs : 0,
                    fontFamily: fonts.display,
                  }}
                >
                  {item.title}
                </div>
                {item.description && (
                  <div
                    style={{
                      fontSize: sizes.body,
                      color: colors.textSecondary,
                      lineHeight: 1.5,
                      fontFamily: fonts.text,
                    }}
                  >
                    {item.description}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
