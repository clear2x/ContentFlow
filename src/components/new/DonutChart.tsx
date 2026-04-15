// DonutChart - 环形图组件
// 用于展示比例分布，中心可显示标签

import React from 'react';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface DonutChartProps {
  data: Array<{ name: string; value: number }>;
  title?: string;
  centerLabel?: string;
  centerValue?: string;
  colors?: string[];
  width?: number;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  startDelay?: number;
}

// Suppress Recharts v3 isAnimationActive type gap
const NoAnim = { isAnimationActive: false } as Record<string, unknown>;

const buildDefaultColors = (c: Record<string, unknown>): string[] => {
  const ext = (c.extended as Record<string, string>) ?? {};
  return [
    ext.blue ?? '#007AFF',
    ext.teal ?? '#5AC8FA',
    ext.green ?? '#34C759',
    ext.orange ?? '#FF9500',
    ext.purple ?? '#AF52DE',
    ext.pink ?? '#FF2D55',
  ];
};

export const DonutChart: React.FC<DonutChartProps> = ({
  data,
  title,
  centerLabel,
  centerValue,
  colors: propColors,
  width: propWidth,
  height: propHeight,
  innerRadius = 120,
  outerRadius = 200,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes, durations } = useStyleTokens();
  const chartColors = propColors ?? buildDefaultColors(colors);

  const chartWidth = propWidth ?? 1000;
  const chartHeight = propHeight ?? 700;

  const itemFrame = Math.max(0, frame - startDelay);

  // 弹性展开
  const springProgress = spring({
    frame: itemFrame,
    fps,
    config: { damping: 20, stiffness: 80, mass: 1 },
  });

  const animatedOuter = Math.max(1, outerRadius * springProgress);
  const animatedInner = Math.max(0, innerRadius * springProgress);

  // 容器淡入
  const containerOpacity = interpolate(
    itemFrame,
    [0, Math.max(durations.fast * 0.3, 1)],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // 中心文字淡入
  const centerOpacity = interpolate(itemFrame, [20, 45], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        opacity: containerOpacity,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: sizes.spacing.xxl,
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h2,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.lg,
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
      )}

      <div style={{ position: 'relative' }}>
        <RechartsPieChart width={chartWidth} height={chartHeight - (title ? 70 : 0)}>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={animatedInner}
            outerRadius={animatedOuter}
            dataKey="value"
            isAnimationActive={false}
            stroke="none"
            label={({ name, percent }: { name?: string; percent?: number }) =>
              `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`
            }
          >
            {data.map((_entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={chartColors[index % chartColors.length]}
                opacity={springProgress > 0.1 ? 1 : 0}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: colors.backgroundElevated,
              border: 'none',
              borderRadius: 8,
              color: colors.text,
              fontSize: 14,
            }}
            isAnimationActive={false}
          />
          <Legend
            {...NoAnim}
            wrapperStyle={{
              color: colors.text,
              fontSize: 16,
              fontFamily: fonts.text,
            }}
          />
        </RechartsPieChart>

        {/* 中心标签 */}
        {(centerLabel || centerValue) && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: `calc(50% - ${(title ? 0 : 0)}px)`,
              transform: 'translate(-50%, -50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              opacity: centerOpacity,
              pointerEvents: 'none',
            }}
          >
            {centerValue && (
              <span
                style={{
                  fontFamily: fonts.display,
                  fontSize: sizes.h1,
                  fontWeight: 700,
                  color: colors.text,
                  letterSpacing: '-1px',
                  lineHeight: 1.1,
                }}
              >
                {centerValue}
              </span>
            )}
            {centerLabel && (
              <span
                style={{
                  fontFamily: fonts.text,
                  fontSize: sizes.body,
                  color: colors.textSecondary,
                  marginTop: 4,
                }}
              >
                {centerLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
