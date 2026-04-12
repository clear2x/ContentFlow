// MotionBlurWrapper - Motion blur effect wrapper for Remotion
// Wraps animated children with @remotion/motion-blur CameraMotionBlur

import React from 'react';
import { CameraMotionBlur } from '@remotion/motion-blur';

interface MotionBlurWrapperProps {
  children: React.ReactNode;
  shutterAngle?: number;  // 0-360, default 180 (blur intensity)
  samples?: number;        // number of blur samples, default 10
}

export const MotionBlurWrapper: React.FC<MotionBlurWrapperProps> = ({
  children,
  shutterAngle = 180,
  samples = 10,
}) => {
  return (
    <CameraMotionBlur shutterAngle={shutterAngle} samples={samples}>
      {children}
    </CameraMotionBlur>
  );
};

export type { MotionBlurWrapperProps };
