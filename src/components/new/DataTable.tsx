// DataTable - 数据表格组件
// 用于展示对比数据，支持逐行显现动画和高亮

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill, Easing } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

interface TableColumn {
  key: string;
  title: string;
  width?: number;
  align?: 'left' | 'center' | 'right';
}

interface TableRow {
  [key: string]: React.ReactNode;
}

interface DataTableProps {
  columns: TableColumn[];
  data: TableRow[];
  highlightColumn?: string; // 要高亮的列key
  highlightRow?: number; // 要高亮的行索引
  title?: string;
  startDelay?: number;
  rowDelay?: number; // 行间动画延迟
}

export const DataTable: React.FC<DataTableProps> = ({
  columns = [],
  data = [],
  highlightColumn,
  highlightRow,
  title,
  startDelay = 0,
  rowDelay = 8,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  // 标题入场
  const titleOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleY = interpolate(frame - startDelay, [0, 15], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 表头入场
  const headerOpacity = interpolate(frame - startDelay - 10, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxl,
      }}
    >
      {/* 标题 */}
      {title && (
        <div
          style={{
            fontSize: sizes.h2,
            fontFamily: fonts.display,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.xl,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
          }}
        >
          {title}
        </div>
      )}

      {/* 表格 */}
      <div
        style={{
          width: '100%',
          maxWidth: 1400,
          opacity: headerOpacity,
        }}
      >
        {/* 表头 */}
        <div
          style={{
            display: 'flex',
            borderBottom: `2px solid ${colors.primary}60`,
            paddingBottom: sizes.spacing.md,
            marginBottom: sizes.spacing.md,
          }}
        >
          {columns.map((col) => (
            <div
              key={col.key}
              style={{
                flex: col.width ? undefined : 1,
                width: col.width,
                fontSize: sizes.h4,
                fontFamily: fonts.display,
                fontWeight: 600,
                color: colors.primary,
                textAlign: col.align || 'left',
                padding: `0 ${sizes.spacing.sm}px`,
              }}
            >
              {col.title}
            </div>
          ))}
        </div>

        {/* 表体 */}
        <div>
          {data.map((row, rowIndex) => {
            const rowFrame = Math.max(0, frame - startDelay - 15 - rowIndex * rowDelay);

            // 行入场动画
            const rowOpacity = interpolate(rowFrame, [0, 12], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });

            const rowX = interpolate(rowFrame, [0, 15], [-30, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });

            const isHighlighted = highlightRow === rowIndex;

            return (
              <div
                key={rowIndex}
                style={{
                  display: 'flex',
                  padding: `${sizes.spacing.md}px 0`,
                  borderBottom: `1px solid ${colors.backgroundSecondary}`,
                  backgroundColor: isHighlighted ? `${colors.primary}15` : 'transparent',
                  borderRadius: sizes.radius.md,
                  opacity: rowOpacity,
                  transform: `translateX(${rowX}px)`,
                  // eslint-disable-next-line @remotion/non-pure-animation -- false positive: CSS property, not Remotion animation
                  transition: 'none',
                }}
              >
                {columns.map((col) => {
                  const isColHighlighted = highlightColumn === col.key;
                  const cellContent = row[col.key];

                  return (
                    <div
                      key={col.key}
                      style={{
                        flex: col.width ? undefined : 1,
                        width: col.width,
                        fontSize: sizes.h4,
                        fontFamily: fonts.text,
                        color: isColHighlighted ? colors.primary : colors.text,
                        fontWeight: isColHighlighted ? 600 : 400,
                        textAlign: col.align || 'left',
                        padding: `0 ${sizes.spacing.sm}px`,
                      }}
                    >
                      {cellContent}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// 带进度条的表格行（用于推荐指数等）
interface ProgressRowProps {
  label: string;
  value: number;
  maxValue?: number;
  color?: string;
  delay?: number;
  frame: number;
  fps: number;
}

export const ProgressRow: React.FC<ProgressRowProps> = ({
  label,
  value,
  maxValue = 5,
  color: propColor,
  delay = 0,
  frame,
  fps,
}) => {
  const { colors, fonts, sizes } = useStyleTokens();
  const color = propColor ?? colors.primary;
  const itemFrame = Math.max(0, frame - delay);

  // 入场动画
  const opacity = interpolate(itemFrame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const translateX = interpolate(itemFrame, [0, 15], [-20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  // 进度条动画
  const progressScale = spring({
    frame: itemFrame - 5,
    fps,
    config: { damping: 20, stiffness: 100 },
  });

  const percentage = (value / maxValue) * 100;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: `${sizes.spacing.md}px 0`,
        opacity,
        transform: `translateX(${translateX}px)`,
      }}
    >
      {/* 标签 */}
      <div
        style={{
          width: 180,
          fontSize: sizes.h4,
          fontFamily: fonts.text,
          color: colors.text,
          fontWeight: 500,
        }}
      >
        {label}
      </div>

      {/* 进度条背景 */}
      <div
        style={{
          flex: 1,
          height: 12,
          backgroundColor: colors.backgroundSecondary,
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        {/* 进度条填充 */}
        <div
          style={{
            width: `${percentage * progressScale}%`,
            height: '100%',
            backgroundColor: color,
            borderRadius: 6,
          }}
        />
      </div>

      {/* 数值 */}
      <div
        style={{
          width: 80,
          textAlign: 'right',
          fontSize: sizes.h4,
          fontFamily: fonts.display,
          color: colors.text,
          fontWeight: 600,
          marginLeft: sizes.spacing.md,
        }}
      >
        {value.toFixed(1)}
      </div>
    </div>
  );
};

// 进度表格组件
interface ProgressTableProps {
  title?: string;
  rows: Array<{
    label: string;
    value: number;
    maxValue?: number;
    color?: string;
  }>;
  startDelay?: number;
  rowDelay?: number;
}

export const ProgressTable: React.FC<ProgressTableProps> = ({
  title,
  rows,
  startDelay = 0,
  rowDelay = 10,
}) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  // 标题入场
  const titleOpacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const titleY = interpolate(frame - startDelay, [0, 15], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxl,
      }}
    >
      {/* 标题 */}
      {title && (
        <div
          style={{
            fontSize: sizes.h2,
            fontFamily: fonts.display,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.xl,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
          }}
        >
          {title}
        </div>
      )}

      {/* 进度行列表 */}
      <div style={{ width: '100%', maxWidth: 1000 }}>
        {rows.map((row, index) => (
          <ProgressRow
            key={index}
            label={row.label}
            value={row.value}
            maxValue={row.maxValue}
            color={row.color}
            delay={startDelay + 15 + index * rowDelay}
            frame={frame}
            fps={fps}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
