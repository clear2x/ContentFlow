import React from "react";
import { useCurrentFrame, useVideoConfig, spring, interpolate } from "remotion";
import { User } from "./Icons";
import { useStyleTokens } from "../../compositions/SceneRenderer";
import { SPRING_PRESETS } from "../../design-system/animations";

interface SpeakerIndicatorProps {
  /** Speaker identity from SegmentSchema: "host_male" or "host_female" */
  speaker: "host_male" | "host_female";
  /** Speaker display name from VideoScript.speakers */
  speakerName: string;
  /** Animation start delay in frames (default 0) */
  startDelay?: number;
}

/**
 * Speaker indicator overlay for podcast-style videos.
 *
 * Displays an avatar icon and speaker name at the bottom-left of the screen,
 * color-coded by gender with a fade-in + slide-up animation.
 */
export const SpeakerIndicator: React.FC<SpeakerIndicatorProps> = ({
  speaker,
  speakerName,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { fonts } = useStyleTokens();

  const opacity = spring({
    frame: frame - startDelay,
    fps,
    config: SPRING_PRESETS.smooth,
  });

  const translateY = spring({
    frame: frame - startDelay,
    fps,
    config: SPRING_PRESETS.smooth,
  });

  const y = interpolate(translateY, [0, 1], [10, 0]);

  const avatarColor =
    speaker === "host_male" ? "#5AC8FA" : "#AF52DE";

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${y}px)`,
        display: "flex",
        alignItems: "center",
        gap: 12,
        backgroundColor: "rgba(0,0,0,0.6)",
        borderRadius: 24,
        padding: "8px 16px",
      }}
    >
      <User size={28} color={avatarColor} strokeWidth={2} />
      <span
        style={{
          color: "#FFFFFF",
          fontFamily: fonts.text,
          fontSize: 18,
          fontWeight: 500,
        }}
      >
        {speakerName}
      </span>
    </div>
  );
};
