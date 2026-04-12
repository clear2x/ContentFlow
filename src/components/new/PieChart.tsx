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
import { useStyleTokens } from "../../compositions/SceneRenderer";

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
// Default palette builder
// ---------------------------------------------------------------------------

const buildDefaultPieColors = (c: Record<string, unknown>): string[] => {
  const ext = (c.extended as Record<string, string>) ?? {};
  return [
    ext.blue ?? '#007AFF',
    ext.teal ?? '#5AC8FA',
    ext.green ?? '#34C759',
    ext.orange ?? '#FF9500',
    ext.purple ?? '#AF52DE',
    ext.pink ?? '#FF2D55',
    ext.indigo ?? '#5856D6',
    ext.red ?? '#FF3B30',
  ];
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const PieChart: React.FC<PieChartProps> = ({
  data,
  width = 800,
  height = 500,
  title,
  colors: propColors,
  innerRadius = 0,
  outerRadius = 180,
  animationDuration: propAnimationDuration,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors: styleColors, fonts, sizes, durations } = useStyleTokens();
  const chartColors = propColors ?? buildDefaultPieColors(styleColors);
  const animationDuration = propAnimationDuration ?? durations.slow;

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
            fontFamily: fonts.display,
            fontSize: sizes.h3,
            color: styleColors.text,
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
                fill={chartColors[index % chartColors.length]}
                opacity={sliceOpacity}
              />
            ))}
          </Pie>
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
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PieChart;
