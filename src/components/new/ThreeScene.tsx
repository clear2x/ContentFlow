// ThreeScene - Three.js 3D scene integration for Remotion
// Renders rotating 3D geometry with metallic material using @remotion/three

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useStyleTokens } from '../../compositions/SceneRenderer';

interface ThreeSceneProps {
  width?: number;
  height?: number;
  rotationSpeed?: number; // radians per second
  geometry?: 'torusKnot' | 'icosahedron' | 'box';
  color?: string;
  metalness?: number;
  roughness?: number;
  backgroundColor?: string;
  ambientIntensity?: number;
  startDelay?: number;
}

// Geometry sub-component: selects geometry by type
const GeometryRenderer: React.FC<{
  geometryType: 'torusKnot' | 'icosahedron' | 'box';
}> = ({ geometryType }) => {
  switch (geometryType) {
    case 'icosahedron':
      return <icosahedronGeometry args={[1.5, 0]} />;
    case 'box':
      return <boxGeometry args={[2, 2, 2]} />;
    case 'torusKnot':
    default:
      return <torusKnotGeometry args={[1, 0.3, 128, 32]} />;
  }
};

// Inner scene component rendered inside ThreeCanvas
const SceneContent: React.FC<{
  frame: number;
  fps: number;
  rotationSpeed: number;
  geometryType: 'torusKnot' | 'icosahedron' | 'box';
  color: string;
  metalness: number;
  roughness: number;
  ambientIntensity: number;
  startDelay: number;
}> = ({
  frame,
  fps,
  rotationSpeed,
  geometryType,
  color,
  metalness,
  roughness,
  ambientIntensity,
  startDelay,
}) => {
  const { colors } = useStyleTokens();
  // Entrance scale animation
  const entranceScale = spring({
    frame: frame - startDelay,
    fps,
    config: { damping: 20, stiffness: 80, mass: 1 },
  });

  // Rotation driven by frame
  const effectiveFrame = Math.max(0, frame - startDelay);
  const rotationAngle = effectiveFrame * rotationSpeed * (2 * Math.PI / fps);

  const rx = rotationAngle * 0.3;
  const ry = rotationAngle;
  const rz = rotationAngle * 0.1;

  // Opacity fade-in
  const opacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <>
      <ambientLight intensity={ambientIntensity} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <pointLight position={[-5, -5, 5]} intensity={0.5} color={colors.primaryLight} />
      <mesh
        rotation={[rx, ry, rz]}
        scale={[entranceScale, entranceScale, entranceScale]}
      >
        <GeometryRenderer geometryType={geometryType} />
        <meshStandardMaterial
          color={color}
          metalness={metalness}
          roughness={roughness}
          transparent
          opacity={opacity}
        />
      </mesh>
    </>
  );
};

export const ThreeScene: React.FC<ThreeSceneProps> = ({
  width = 1920,
  height = 1080,
  rotationSpeed = 0.5,
  geometry = 'torusKnot',
  color: propColor,
  metalness = 0.8,
  roughness = 0.2,
  backgroundColor = '#000000',
  ambientIntensity = 0.4,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors } = useStyleTokens();
  const color = propColor ?? colors.primary;

  return (
    <div style={{ width, height, backgroundColor }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 5], fov: 50 }}>
        <SceneContent
          frame={frame}
          fps={fps}
          rotationSpeed={rotationSpeed}
          geometryType={geometry}
          color={color}
          metalness={metalness}
          roughness={roughness}
          ambientIntensity={ambientIntensity}
          startDelay={startDelay}
        />
      </ThreeCanvas>
    </div>
  );
};

export type { ThreeSceneProps };
