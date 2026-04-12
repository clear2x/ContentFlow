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
  ResponsiveContainer,
} from "recharts";
import { useCurrentFrame, interpolate } from "remotion";
import { z } from "zod";
import { useStyleTokens } from "../../compositions/SceneRenderer";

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
  width = 800,
  height = 500,
  title,
  color: propColor,
  lineWidth = 3,
  showDots = true,
  showArea: _showArea = false, // eslint-disable-line @typescript-eslint/no-unused-vars -- reserved for future area fill
  animationDuration: propAnimationDuration,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes, durations } = useStyleTokens();
  const color = propColor ?? colors.primary;
  const animationDuration = propAnimationDuration ?? durations.slow;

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
  const estimatedPathLength = width * 0.8;
  const strokeDasharray = estimatedPathLength;
  const strokeDashoffset = estimatedPathLength * (1 - progress);

  return (
    <div
      style={{
        width,
        height,
        opacity: containerOpacity,
        background: "transparent",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h3,
            color: colors.text,
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          {title}
        </div>
      )}
      <ResponsiveContainer width="100%" height={title ? height - 56 : height}>
        <RechartsLineChart
          data={animatedData}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          <CartesianGrid
            {...NoAnim}
            strokeDasharray="3 3"
            stroke="rgba(255, 255, 255, 0.1)"
          />
          <XAxis
            {...NoAnim}
            dataKey="name"
            tick={{ fill: colors.textSecondary, fontSize: 14 }}
            axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
            tickLine={false}
          />
          <YAxis
            {...NoAnim}
            tick={{ fill: colors.textSecondary, fontSize: 14 }}
            axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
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
            dot={showDots ? { fill: color, r: 4 } : false}
            activeDot={{ fill: color, r: 6 }}
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            isAnimationActive={false}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default LineChart;
