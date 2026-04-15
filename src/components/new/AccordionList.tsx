// AccordionList - 手风琴/FAQ列表组件
// 用于展示FAQ、可展开的详情列表

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface AccordionListProps {
  title?: string;
  items: Array<{
    question: string;
    answer: string;
    icon?: string;
  }>;
  expandIndex?: number;  // 默认展开哪一项，-1 表示全部折叠
  startDelay?: number;
}

export const AccordionList: React.FC<AccordionListProps> = ({
  title,
  items,
  expandIndex = 0,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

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

      <div style={{ width: '100%', maxWidth: 900 }}>
        {items.map((item, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * 8);
          const itemSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 22, stiffness: 100 },
          });
          const itemOpacity = interpolate(itemFrame, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
          });

          const isExpanded = index === expandIndex;
          const expandProgress = spring({
            frame: itemFrame - (isExpanded ? 10 : 0),
            fps,
            config: { damping: 25, stiffness: 80 },
          });

          return (
            <div
              key={index}
              style={{
                marginBottom: sizes.spacing.sm,
                opacity: itemOpacity,
                transform: `translateX(${-10 + itemSpring * 10}px)`,
              }}
            >
              {/* 问题行 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: sizes.spacing.md,
                  padding: `${sizes.spacing.md}px ${sizes.spacing.lg}px`,
                  backgroundColor: isExpanded
                    ? `${colors.primary}12`
                    : `${colors.backgroundElevated}30`,
                  borderRadius: sizes.radius.md,
                  border: `1px solid ${isExpanded ? `${colors.primary}40` : `${colors.backgroundSecondary}30`}`,
                }}
              >
                {/* 序号/展开指示器 */}
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: isExpanded ? colors.primary : `${colors.textTertiary}20`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: fonts.display,
                    fontSize: sizes.caption ?? 14,
                    fontWeight: 700,
                    color: isExpanded ? '#fff' : colors.textTertiary,
                    flexShrink: 0,
                    transform: `rotate(${isExpanded ? 90 : 0}deg)`,
                  }}
                >
                  {'>'}
                </div>

                <span
                  style={{
                    fontFamily: fonts.text,
                    fontSize: sizes.h4,
                    fontWeight: 600,
                    color: colors.text,
                    flex: 1,
                  }}
                >
                  {item.question}
                </span>
              </div>

              {/* 答案区域 */}
              <div
                style={{
                  maxHeight: isExpanded ? expandProgress * 120 : 0,
                  overflow: 'hidden',
                  marginLeft: 44,
                  paddingLeft: sizes.spacing.md,
                  borderLeft: `2px solid ${colors.primary}30`,
                  opacity: isExpanded ? expandProgress : 0,
                }}
              >
                <div
                  style={{
                    padding: `${sizes.spacing.sm}px ${sizes.spacing.md}px`,
                    fontFamily: fonts.text,
                    fontSize: sizes.body,
                    color: colors.textSecondary,
                    lineHeight: 1.6,
                  }}
                >
                  {item.answer}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
