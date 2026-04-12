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
import { useCurrentFrame, interpolate } from "remotion";
import { z } from "zod";
import { COLORS, FONTS, SIZES, DURATIONS } from "../../design-system/tokens";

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
  colors: z.array(z.string()).optional(),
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
  colors?: string[];
  barRadius?: number;
  animationDuration?: number;
  startDelay?: number;
}

// ---------------------------------------------------------------------------
// Default palette (cycling through Apple extended colors)
// ---------------------------------------------------------------------------

const DEFAULT_BAR_COLORS = [
  COLORS.extended.blue,
  COLORS.extended.teal,
  COLORS.extended.green,
  COLORS.extended.orange,
  COLORS.extended.purple,
  COLORS.extended.pink,
];

// Suppress Recharts v3 isAnimationActive type gap
const NoAnim = { isAnimationActive: false } as Record<string, unknown>;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const BarChart: React.FC<BarChartProps> = ({
  data,
  width = 800,
  height = 500,
  title,
  colors = DEFAULT_BAR_COLORS,
  barRadius = 6,
  animationDuration = DURATIONS.slow,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();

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
            fontFamily: FONTS.display,
            fontSize: SIZES.h3,
            color: COLORS.text,
            marginBottom: 16,
            textAlign: "center",
          }}
        >
          {title}
        </div>
      )}
      <ResponsiveContainer width="100%" height={title ? height - 56 : height}>
        <RechartsBarChart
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
            tick={{ fill: COLORS.textSecondary, fontSize: 14 }}
            axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
            tickLine={false}
          />
          <YAxis
            {...NoAnim}
            tick={{ fill: COLORS.textSecondary, fontSize: 14 }}
            axisLine={{ stroke: "rgba(255, 255, 255, 0.2)" }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: COLORS.backgroundElevated,
              border: "none",
              borderRadius: 8,
              color: COLORS.text,
              fontSize: 14,
            }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="value"
            radius={[barRadius, barRadius, 0, 0]}
            isAnimationActive={false}
          >
            {animatedData.map((_entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BarChart;
