import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";

/**
 * Anime-style decorative overlay for the anime-cozy style preset.
 * Renders floating sparkles, soft clouds, and warm bokeh particles
 * to create a Stardew Valley / anime warm aesthetic.
 */
export const AnimeDecorOverlay: React.FC = () => {
  const frame = useCurrentFrame();

  // Generate deterministic sparkle positions
  const sparkles = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => {
        const seed = i * 97.3;
        return {
          id: i,
          x: ((seed * 7.1) % 100) / 100,
          y: ((seed * 3.3) % 100) / 100,
          size: 2 + (i % 3) * 2,
          speed: 0.5 + (i % 4) * 0.3,
          phase: seed,
        };
      }),
    [],
  );

  // Floating soft blobs (bokeh effect)
  const blobs = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        id: i,
        x: 0.1 + (i * 0.2),
        y: 0.3 + ((i * 37) % 40) / 100,
        size: 80 + (i % 3) * 40,
        opacity: 0.03 + (i % 3) * 0.015,
      })),
    [],
  );

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Soft bokeh blobs */}
      {blobs.map((blob) => {
        const drift = Math.sin((frame + blob.id * 50) * 0.008) * 30;
        const driftY = Math.cos((frame + blob.id * 30) * 0.006) * 20;
        return (
          <div
            key={`blob-${blob.id}`}
            style={{
              position: "absolute",
              left: `${blob.x * 100}%`,
              top: `${blob.y * 100}%`,
              width: blob.size,
              height: blob.size,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(255,139,167,${blob.opacity}) 0%, transparent 70%)`,
              transform: `translate(${drift}px, ${driftY}px)`,
            }}
          />
        );
      })}

      {/* Floating sparkles (4-point stars) */}
      {sparkles.map((sp) => {
        const drift = Math.sin((frame * 0.02 + sp.phase) * sp.speed) * 15;
        const driftY = Math.cos((frame * 0.015 + sp.phase) * sp.speed) * 10 - frame * 0.05;
        const twinkle = interpolate(
          (frame + sp.phase) % 60,
          [0, 15, 30, 45, 60],
          [0, 0.7, 0.3, 0.9, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );
        return (
          <div
            key={`sparkle-${sp.id}`}
            style={{
              position: "absolute",
              left: `${sp.x * 100}%`,
              top: `${((sp.y * 100 + driftY) % 100 + 100) % 100}%`,
              width: sp.size,
              height: sp.size,
              opacity: twinkle,
              transform: `translateX(${drift}px) rotate(45deg)`,
              background: `radial-gradient(circle, rgba(255,182,198,0.9) 0%, rgba(255,139,167,0.4) 50%, transparent 100%)`,
            }}
          />
        );
      })}

      {/* Top and bottom soft gradient borders */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 80,
          background: "linear-gradient(to bottom, rgba(255,248,240,0.5) 0%, transparent 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 60,
          background: "linear-gradient(to top, rgba(255,228,214,0.3) 0%, transparent 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
