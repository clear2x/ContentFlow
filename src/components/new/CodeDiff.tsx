// CodeDiff - 代码差异对比组件
// 用于展示代码变更、前后对比、配置修改等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface CodeDiffProps {
  filename?: string;
  before: string;
  after: string;
  language?: string;
  showLineNumbers?: boolean;
  splitView?: boolean;
  startDelay?: number;
}

interface DiffLine {
  type: 'unchanged' | 'added' | 'removed';
  content: string;
  beforeNum?: number;
  afterNum?: number;
}

function computeDiff(before: string, after: string): DiffLine[] {
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');
  const result: DiffLine[] = [];

  // Simple line-by-line diff
  const maxLen = Math.max(beforeLines.length, afterLines.length);
  let bIdx = 0;
  let aIdx = 0;

  for (let i = 0; i < maxLen; i++) {
    const bLine = bIdx < beforeLines.length ? beforeLines[bIdx] : null;
    const aLine = aIdx < afterLines.length ? afterLines[aIdx] : null;

    if (bLine !== null && aLine !== null && bLine === aLine) {
      result.push({ type: 'unchanged', content: bLine, beforeNum: bIdx + 1, afterNum: aIdx + 1 });
      bIdx++;
      aIdx++;
    } else {
      if (bLine !== null) {
        result.push({ type: 'removed', content: bLine, beforeNum: bIdx + 1 });
        bIdx++;
      }
      if (aLine !== null) {
        result.push({ type: 'added', content: aLine, afterNum: aIdx + 1 });
        aIdx++;
      }
    }
  }

  return result;
}

export const CodeDiff: React.FC<CodeDiffProps> = ({
  filename,
  before,
  after,
  showLineNumbers = true,
  splitView = false,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: canvasWidth } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const diffLines = computeDiff(before, after);
  const containerWidth = Math.min(canvasWidth - 160, 1200);

  // Container fade-in
  const containerOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  const removedBg = `${colors.text}08`;
  const addedBg = `${colors.primary}08`;
  const removedColor = '#FF3B30';
  const addedColor = '#34C759';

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
      {/* 文件名标签 */}
      {filename && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: sizes.spacing.sm,
            marginBottom: sizes.spacing.md,
          }}
        >
          <div
            style={{
              padding: `${sizes.spacing.xs}px ${sizes.spacing.md}px`,
              backgroundColor: colors.backgroundElevated,
              borderRadius: sizes.radius.md,
              fontFamily: fonts.mono,
              fontSize: sizes.caption ?? 14,
              color: colors.textSecondary,
            }}
          >
            {filename}
          </div>
        </div>
      )}

      <div
        style={{
          width: containerWidth,
          backgroundColor: `${colors.backgroundElevated}40`,
          borderRadius: sizes.radius.lg,
          border: `1px solid ${colors.backgroundSecondary}`,
          overflow: 'hidden',
          fontFamily: fonts.mono,
          fontSize: sizes.body,
        }}
      >
        {/* 终端头部 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: `${sizes.spacing.sm}px ${sizes.spacing.md}px`,
            borderBottom: `1px solid ${colors.backgroundSecondary}`,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#FF5F57' }} />
          <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#FEBC2E' }} />
          <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#28C840' }} />
          <span style={{ marginLeft: sizes.spacing.md, color: colors.textTertiary, fontSize: sizes.caption ?? 14 }}>
            diff
          </span>
        </div>

        {/* 差异行 */}
        <div style={{ padding: `${sizes.spacing.sm}px 0` }}>
          {diffLines.map((line, index) => {
            const lineFrame = Math.max(0, frame - startDelay - 15 - index * 4);
            const lineOpacity = interpolate(lineFrame, [0, 8], [0, 1], {
              extrapolateLeft: 'clamp',
            });
            const lineSpring = spring({
              frame: lineFrame,
              fps,
              config: { damping: 25, stiffness: 150 },
            });

            const isRemoved = line.type === 'removed';
            const isAdded = line.type === 'added';
            const lineNum = isRemoved ? line.beforeNum : line.afterNum;
            const prefix = isRemoved ? '-' : isAdded ? '+' : ' ';

            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: isRemoved ? removedBg : isAdded ? addedBg : 'transparent',
                  opacity: lineOpacity,
                  transform: `translateX(${-8 + lineSpring * 8}px)`,
                  padding: `2px ${sizes.spacing.md}px`,
                  minHeight: 28,
                }}
              >
                {/* 行号 */}
                {showLineNumbers && (
                  <span
                    style={{
                      width: 40,
                      textAlign: 'right',
                      color: colors.textTertiary,
                      fontSize: sizes.caption ?? 14,
                      flexShrink: 0,
                      marginRight: sizes.spacing.sm,
                      userSelect: 'none',
                    }}
                  >
                    {lineNum ?? ''}
                  </span>
                )}
                {/* +/- 标记 */}
                <span
                  style={{
                    width: 20,
                    color: isRemoved ? removedColor : isAdded ? addedColor : colors.textTertiary,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {prefix}
                </span>
                {/* 内容 */}
                <span
                  style={{
                    color: isRemoved ? removedColor : isAdded ? addedColor : colors.text,
                    whiteSpace: 'pre',
                  }}
                >
                  {line.content}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
