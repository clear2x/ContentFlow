import React from 'react';
import { AbsoluteFill } from 'remotion';
import { MetricRow } from '../../../components/new';
import { COLORS } from '../../../design-system/tokens';

interface MetricsSceneProps {
  metrics: Array<{
    value: number;
    suffix?: string;
    prefix?: string;
    label: string;
    description?: string;
  }>;
}

export const MetricsScene: React.FC<MetricsSceneProps> = ({ metrics }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <MetricRow metrics={metrics} />
    </AbsoluteFill>
  );
};
