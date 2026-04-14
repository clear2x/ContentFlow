// LineChart.tsx - Animated line chart component for Remotion
// Uses Recharts for SVG rendering with frame-driven animation via useCurrentFrame()

import React from "react";
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useCurrentFrame, interpolate, AbsoluteFill } from "remotion";
import { z } from "zod";
import { useStyleTokens } from "../../compositions/StyleContext";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

export const lineChartDataSchema = z.array(
  z.object({
    name: z.string(),
    value: z.number(),
  }),
).min(1);

export const lineChartPropsSchema = z.object({
  data: lineChartDataSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  color: z.string().optional(),
  lineWidth: z.number().optional(),
  showDots: z.boolean().optional(),
  showArea: z.boolean().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LineChartProps {
  data: Array<{ name: string; value: number }>;
  width?: number;
  height?: number;
  title?: string;
  color?: string;
  lineWidth?: number;
  showDots?: boolean;
  showArea?: boolean;
  animationDuration?: number;
  startDelay?: number;
}

// Suppress Recharts v3 isAnimationActive type gap
const NoAnim = { isAnimationActive: false } as Record<string, unknown>;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const LineChart: React.FC<LineChartProps> = ({
  data,
  width: propWidth,
  height: propHeight,
  title,
  color: propColor,
  lineWidth = 3,
  showDots = true,
  animationDuration: propAnimationDuration,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes, durations } = useStyleTokens();
  const color = propColor ?? colors.primary;
  const animationDuration = propAnimationDuration ?? durations.slow;

  const chartWidth = propWidth ?? 1400;
  const chartHeight = propHeight ?? 600;
  const titleHeight = title ? 80 : 0;

  // Guard: if no data, show placeholder
  if (!data || data.length === 0) {
    return (
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <span style={{ color: colors.textSecondary, fontSize: 24 }}>{title ?? "Line Chart"}</span>
      </AbsoluteFill>
    );
  }

  // Calculate animation progress (clamped 0..1)
  const progress = interpolate(
    frame,
    [startDelay, startDelay + animationDuration],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // For path drawing effect: reveal data points progressively
  const visibleCount = Math.max(
    1,
    Math.round(progress * data.length),
  );
  const animatedData = data.slice(0, visibleCount).map((item) => ({ ...item }));

  // Scale the last visible point's value by sub-progress for smooth entry
  const subProgress =
    data.length > 1
      ? (progress * data.length) % 1
      : progress;
  if (animatedData.length > 0 && visibleCount <= data.length) {
    const lastIdx = animatedData.length - 1;
    animatedData[lastIdx] = {
      ...animatedData[lastIdx],
      value: animatedData[lastIdx].value * subProgress,
    };
  }

  // Overall container fade-in
  const containerOpacity = interpolate(
    frame,
    [startDelay, startDelay + Math.max(animationDuration * 0.3, 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // Calculate strokeDasharray for line drawing effect
  const estimatedPathLength = chartWidth * 0.8;
  const strokeDasharray = estimatedPathLength;
  const strokeDashoffset = estimatedPathLength * (1 - progress);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        opacity: containerOpacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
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
            marginBottom: sizes.spacing.xl,
            textAlign: "center",
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
      )}
      <RechartsLineChart
        width={chartWidth}
        height={chartHeight - titleHeight}
        data={animatedData}
        margin={{ top: 20, right: 60, left: 60, bottom: 40 }}
      >
        <CartesianGrid
          {...NoAnim}
          strokeDasharray="3 3"
          stroke="rgba(128, 128, 128, 0.15)"
        />
        <XAxis
          {...NoAnim}
          dataKey="name"
          tick={{ fill: colors.textSecondary, fontSize: 18 }}
          axisLine={{ stroke: "rgba(128, 128, 128, 0.2)" }}
          tickLine={false}
        />
        <YAxis
          {...NoAnim}
          tick={{ fill: colors.textSecondary, fontSize: 16 }}
          axisLine={{ stroke: "rgba(128, 128, 128, 0.2)" }}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            background: colors.backgroundElevated,
            border: "none",
            borderRadius: 8,
            color: colors.text,
            fontSize: 14,
          }}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={lineWidth}
          dot={showDots ? { fill: color, r: 5 } : false}
          activeDot={{ fill: color, r: 7 }}
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          isAnimationActive={false}
        />
      </RechartsLineChart>
    </AbsoluteFill>
  );
};

export default LineChart;
