import React, { useMemo } from "react";
import {
  useCurrentFrame,
  interpolate,
  spring,
  AbsoluteFill,
  useVideoConfig,
} from "remotion";
import { useStyleTokens } from "../../compositions/SceneRenderer";
import { SPRING_PRESETS } from "../../design-system/animations";

/**
 * A single word with frame-level timing for subtitle rendering.
 */
export interface SubtitleWord {
  text: string;
  startFrame: number;
  endFrame: number;
}

/**
 * Props for the SubtitleOverlay component.
 */
export interface SubtitleOverlayProps {
  captions: SubtitleWord[];
  mode: "standard" | "karaoke";
  style?: "bottom-center";
  fontSize?: number;
}

/**
 * Subtitle rendering component for Remotion videos.
 *
 * Supports two modes:
 * - standard: white text on semi-transparent dark pill background
 * - karaoke: per-word highlighting with active word in primary color
 *
 * All animations are driven by useCurrentFrame() + interpolate().
 * No CSS animations are used (Remotion requirement).
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  captions,
  mode,
  fontSize,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, subtitle } = useStyleTokens();

  const effectiveFontSize = fontSize ?? subtitle.fontSize;

  const { overallOpacity } = useMemo(() => {
    if (captions.length === 0) {
      return { overallOpacity: 0 };
    }

    const firstStart = captions[0].startFrame;
    const lastEnd = captions[captions.length - 1].endFrame;

    const fadeIn = interpolate(
      frame,
      [firstStart - subtitle.fadeFrames, firstStart],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );

    const fadeOut = interpolate(
      frame,
      [lastEnd, lastEnd + subtitle.fadeFrames],
      [1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
    );

    return {
      overallOpacity: Math.min(fadeIn, fadeOut),
    };
  }, [frame, captions, subtitle.fadeFrames]);

  if (captions.length === 0) {
    return null;
  }

  const containerStyle: React.CSSProperties = {
    position: "absolute",
    bottom: subtitle.bottomOffset,
    left: "50%",
    transform: "translateX(-50%)",
    maxWidth: `${subtitle.maxWidthPercent * 100}%`,
    textAlign: "center",
    opacity: overallOpacity,
    pointerEvents: "none",
  };

  const textStyle: React.CSSProperties = {
    fontFamily: fonts.text,
    fontSize: effectiveFontSize,
    lineHeight: 1.4,
    textShadow: subtitle.textShadow,
    color: colors.text,
    fontWeight: subtitle.standardWeight,
  };

  if (mode === "standard") {
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={containerStyle}>
          <div
            style={{
              display: "inline-block",
              backgroundColor: subtitle.pillBackground,
              borderRadius: subtitle.pillRadius,
              padding: `${subtitle.pillPaddingY}px ${subtitle.pillPaddingX}px`,
            }}
          >
            <span style={textStyle}>
              {captions.map((w) => w.text).join(" ")}
            </span>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Karaoke mode: per-word spans with frame-driven color and scale
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={containerStyle}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 4,
          }}
        >
          {captions.map((word, i) => {
            const isActive = frame >= word.startFrame && frame <= word.endFrame;
            const isPast = frame > word.endFrame;

            // Determine word color
            let wordColor: string;
            let wordWeight: number;
            let wordScale: number;

            if (isActive || isPast) {
              wordColor = colors.primary;
              wordWeight = subtitle.karaokeActiveWeight;
              wordScale = spring({
                frame: frame - word.startFrame,
                fps,
                config: {
                  damping: SPRING_PRESETS.snappy.damping,
                  stiffness: SPRING_PRESETS.snappy.stiffness,
                },
              });
            } else {
              wordColor = `rgba(255, 255, 255, ${subtitle.karaokeInactiveOpacity})`;
              wordWeight = subtitle.karaokeInactiveWeight;
              wordScale = 1;
            }

            return (
              <span
                key={`${word.text}-${i}`}
                style={{
                  fontFamily: fonts.text,
                  fontSize: effectiveFontSize,
                  lineHeight: 1.4,
                  fontWeight: wordWeight,
                  color: wordColor,
                  textShadow: subtitle.textShadow,
                  display: "inline-block",
                  transform: `scale(${wordScale})`,
                }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
