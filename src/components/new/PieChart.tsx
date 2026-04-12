// PieChart.tsx - Animated pie chart component for Remotion
// Uses Recharts for SVG rendering with frame-driven animation via useCurrentFrame()

import React from "react";
import {
  PieChart as RechartsPieChart,
  Pie,
  Tooltip,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { z } from "zod";
import { COLORS, FONTS, SIZES, DURATIONS } from "../../design-system/tokens";

// ---------------------------------------------------------------------------
// Zod schemas
// ---------------------------------------------------------------------------

export const pieChartDataSchema = z.array(
  z.object({
    name: z.string(),
    value: z.number(),
  }),
).min(1);

export const pieChartPropsSchema = z.object({
  data: pieChartDataSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  colors: z.array(z.string()).optional(),
  innerRadius: z.number().optional(),
  outerRadius: z.number().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PieChartProps {
  data: Array<{ name: string; value: number }>;
  width?: number;
  height?: number;
  title?: string;
  colors?: string[];
  innerRadius?: number;
  outerRadius?: number;
  animationDuration?: number;
  startDelay?: number;
}

// ---------------------------------------------------------------------------
// Default palette
// ---------------------------------------------------------------------------

const DEFAULT_PIE_COLORS = [
  COLORS.extended.blue,
  COLORS.extended.teal,
  COLORS.extended.green,
  COLORS.extended.orange,
  COLORS.extended.purple,
  COLORS.extended.pink,
  COLORS.extended.indigo,
  COLORS.extended.red,
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const PieChart: React.FC<PieChartProps> = ({
  data,
  width = 800,
  height = 500,
  title,
  colors = DEFAULT_PIE_COLORS,
  innerRadius = 0,
  outerRadius = 180,
  animationDuration = DURATIONS.slow,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Use spring for organic expanding feel on outer radius
  const springProgress = spring({
    frame: frame - startDelay,
    fps,
    config: { damping: 20, stiffness: 80, mass: 1 },
  });

  // Animate radii: expand from center
  const animatedOuterRadius = Math.max(
    1,
    outerRadius * springProgress,
  );
  const animatedInnerRadius = Math.max(
    0,
    innerRadius * springProgress,
  );

  // Overall container fade-in
  const containerOpacity = interpolate(
    frame,
    [startDelay, startDelay + Math.max(animationDuration * 0.3, 1)],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  // Slice opacity: fade in with slight delay
  const sliceOpacity = interpolate(
    frame,
    [startDelay + 5, startDelay + animationDuration * 0.6],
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
        <RechartsPieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={animatedInnerRadius}
            outerRadius={animatedOuterRadius}
            dataKey="value"
            isAnimationActive={false}
            stroke="none"
          >
            {data.map((_entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={colors[index % colors.length]}
                opacity={sliceOpacity}
              />
            ))}
          </Pie>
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
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PieChart;
