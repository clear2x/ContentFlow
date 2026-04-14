// BarChart.tsx - Animated bar chart component for Remotion
// Uses Recharts for SVG rendering with frame-driven animation via useCurrentFrame()

import React from "react";
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { useCurrentFrame, interpolate, AbsoluteFill } from "remotion";
import { z } from "zod";
import { useStyleTokens } from "../../compositions/StyleContext";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

export const barChartDataSchema = z.array(
  z.object({
    name: z.string(),
    value: z.number(),
  }),
).min(1);

export const barChartPropsSchema = z.object({
  data: barChartDataSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  styleColors: z.array(z.string()).optional(),
  barRadius: z.number().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface BarChartProps {
  data: Array<{ name: string; value: number }>;
  width?: number;
  height?: number;
  title?: string;
  styleColors?: string[];
  barRadius?: number;
  animationDuration?: number;
  startDelay?: number;
}

// ---------------------------------------------------------------------------
// Default palette (cycling through Apple extended styleColors)
// ---------------------------------------------------------------------------

const buildDefaultBarColors = (c: Record<string, unknown>): string[] => {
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

// Suppress Recharts v3 isAnimationActive type gap
const NoAnim = { isAnimationActive: false } as Record<string, unknown>;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const BarChart: React.FC<BarChartProps> = ({
  data = [],
  width,
  height,
  title,
  styleColors: propColors,
  barRadius = 6,
  animationDuration: propAnimationDuration,
  startDelay = 0,
}) => {
  // Guard: if no data, show placeholder
  if (!data || data.length === 0) {
    return (
      <AbsoluteFill style={{ display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#000" }}>
        <span style={{ color: "#666", fontSize: 24 }}>{title ?? "Bar Chart"}</span>
      </AbsoluteFill>
    );
  }
  const frame = useCurrentFrame();
  const { colors: styleColors, fonts, sizes, durations } = useStyleTokens();
  const chartColors = propColors ?? buildDefaultBarColors(styleColors);
  const animationDuration = propAnimationDuration ?? durations.slow;

  // Calculate animation progress (clamped 0..1)
  const progress = interpolate(
    frame,
    [startDelay, startDelay + animationDuration],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // Scale data values by progress for growing-bar animation
  const animatedData = data.map((item) => ({
    ...item,
    value: item.value * progress,
  }));

  // Overall container fade-in
  const containerOpacity = interpolate(
    frame,
    [startDelay, startDelay + Math.max(animationDuration * 0.3, 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const chartWidth = width ?? 1200;
  const chartHeight = height ?? 650;
  const titleHeight = title ? 70 : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: styleColors.background,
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
            color: styleColors.text,
            marginBottom: sizes.spacing.xl,
            textAlign: "center",
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
      )}
      <div style={{ width: chartWidth, height: chartHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsBarChart
            data={animatedData}
            margin={{ top: 20, right: 60, left: 60, bottom: 40 }}
          >
            <CartesianGrid
              {...NoAnim}
              strokeDasharray="3 3"
              stroke="rgba(255, 255, 255, 0.08)"
            />
            <XAxis
              {...NoAnim}
              dataKey="name"
              tick={{ fill: styleColors.textSecondary, fontSize: 16 }}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.15)" }}
              tickLine={false}
            />
            <YAxis
              {...NoAnim}
              tick={{ fill: styleColors.textSecondary, fontSize: 14 }}
              axisLine={{ stroke: "rgba(255, 255, 255, 0.15)" }}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: styleColors.backgroundElevated,
                border: "none",
                borderRadius: 8,
                color: styleColors.text,
                fontSize: 14,
              }}
              isAnimationActive={false}
            />
            <Bar
              dataKey="value"
              radius={[barRadius, barRadius, 0, 0]}
              isAnimationActive={false}
              barSize={60}
            >
              {animatedData.map((_entry, index) => (
                <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
              ))}
            </Bar>
          </RechartsBarChart>
        </ResponsiveContainer>
      </div>
    </AbsoluteFill>
  );
};

export default BarChart;
