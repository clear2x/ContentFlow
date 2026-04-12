import { describe, it, expect } from "vitest";
import { z } from "zod";

// We import the Zod schemas from each chart component for data validation tests.
// The schemas are exported alongside the chart components.
import {
  barChartDataSchema,
  barChartPropsSchema,
} from "../BarChart";
import {
  lineChartDataSchema,
  lineChartPropsSchema,
} from "../LineChart";
import {
  pieChartDataSchema,
  pieChartPropsSchema,
} from "../PieChart";

import { interpolate } from "remotion";

// ---------------------------------------------------------------------------
// Helper: calculate animation progress (mirrors the logic inside components)
// ---------------------------------------------------------------------------
function calcProgress(
  frame: number,
  startDelay: number,
  animationDuration: number,
): number {
  return interpolate(
    frame,
    [startDelay, startDelay + animationDuration],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
}

// ---------------------------------------------------------------------------
// BarChart
// ---------------------------------------------------------------------------
describe("BarChart Zod schema", () => {
  it("accepts valid data array with name and value", () => {
    const data = [
      { name: "React", value: 40 },
      { name: "Vue", value: 30 },
    ];
    const result = barChartDataSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("rejects data missing name field", () => {
    const data = [{ value: 10 }];
    const result = barChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("rejects data missing value field", () => {
    const data = [{ name: "A" }];
    const result = barChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("rejects data with wrong value type", () => {
    const data = [{ name: "A", value: "not-a-number" }];
    const result = barChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("accepts full BarChart props", () => {
    const props = {
      data: [{ name: "A", value: 10 }],
      width: 800,
      height: 500,
      title: "Test Chart",
      colors: ["#007AFF"],
      barRadius: 6,
      animationDuration: 30,
      startDelay: 0,
    };
    const result = barChartPropsSchema.safeParse(props);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// LineChart
// ---------------------------------------------------------------------------
describe("LineChart Zod schema", () => {
  it("accepts valid data array with name and value", () => {
    const data = [
      { name: "Jan", value: 100 },
      { name: "Feb", value: 200 },
    ];
    const result = lineChartDataSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("rejects data missing name field", () => {
    const data = [{ value: 100 }];
    const result = lineChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("rejects data missing value field", () => {
    const data = [{ name: "Jan" }];
    const result = lineChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("accepts full LineChart props", () => {
    const props = {
      data: [{ name: "Jan", value: 100 }],
      width: 800,
      height: 500,
      title: "Trend",
      color: "#007AFF",
      lineWidth: 3,
      showDots: true,
      showArea: false,
      animationDuration: 30,
      startDelay: 0,
    };
    const result = lineChartPropsSchema.safeParse(props);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// PieChart
// ---------------------------------------------------------------------------
describe("PieChart Zod schema", () => {
  it("accepts valid data array with name and value", () => {
    const data = [
      { name: "A", value: 30 },
      { name: "B", value: 70 },
    ];
    const result = pieChartDataSchema.safeParse(data);
    expect(result.success).toBe(true);
  });

  it("rejects data missing name field", () => {
    const data = [{ value: 30 }];
    const result = pieChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("rejects data missing value field", () => {
    const data = [{ name: "A" }];
    const result = pieChartDataSchema.safeParse(data);
    expect(result.success).toBe(false);
  });

  it("accepts full PieChart props", () => {
    const props = {
      data: [{ name: "A", value: 30 }],
      width: 800,
      height: 500,
      title: "Distribution",
      colors: ["#007AFF", "#5856D6"],
      innerRadius: 0,
      outerRadius: 180,
      animationDuration: 30,
      startDelay: 0,
    };
    const result = pieChartPropsSchema.safeParse(props);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Animation progress
// ---------------------------------------------------------------------------
describe("Chart animation progress", () => {
  it("is 0 at frame 0 with no delay", () => {
    const progress = calcProgress(0, 0, 30);
    expect(progress).toBe(0);
  });

  it("is 1 when frame equals startDelay + animationDuration", () => {
    const progress = calcProgress(30, 0, 30);
    expect(progress).toBe(1);
  });

  it("is 0 when frame is less than startDelay", () => {
    const progress = calcProgress(5, 10, 30);
    expect(progress).toBe(0);
  });

  it("is 1 when frame exceeds startDelay + animationDuration", () => {
    const progress = calcProgress(100, 0, 30);
    expect(progress).toBe(1);
  });

  it("clamps to 0 for negative frames", () => {
    // interpolate with clamp should handle this
    const progress = calcProgress(-5, 0, 30);
    expect(progress).toBe(0);
  });
});
