import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FeatureGrid } from '../../../components/new';
import { COLORS } from '../../../design-system/tokens';

interface FeaturesSceneProps {
  features: Array<{ icon: string; title: string; description: string }>;
  columns?: 2 | 3 | 4;
}

export const FeaturesScene: React.FC<FeaturesSceneProps> = ({
  features,
  columns = 3,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <FeatureGrid features={features} columns={columns} />
    </AbsoluteFill>
  );
};
