import React from "react";
import { AbsoluteFill } from "remotion";
import { HeroTitle } from "../../../components/new";
import { COLORS } from "../../../design-system/tokens";

interface HeroSceneProps {
  title: string;
  subtitle: string;
  tags: string[];
}

export const HeroScene: React.FC<HeroSceneProps> = ({
  title,
  subtitle,
  tags,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <HeroTitle title={title} subtitle={subtitle} tags={tags} />
    </AbsoluteFill>
  );
};
