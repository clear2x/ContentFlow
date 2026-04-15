// LayeredStack - 分层架构图组件
// 用于展示技术栈层级、系统架构、网络协议层等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface LayeredStackProps {
  title?: string;
  layers: Array<{
    label: string;
    description?: string;
    color?: string;
    icon?: string;
  }>;
  direction?: 'bottom-up' | 'top-down';
  showConnectors?: boolean;
  startDelay?: number;
}

const PALETTE = [
  '#007AFF', '#5AC8FA', '#34C759', '#FF9500',
  '#AF52DE', '#FF2D55', '#5856D6', '#FF3B30',
];

export const LayeredStack: React.FC<LayeredStackProps> = ({
  title,
  layers,
  direction = 'bottom-up',
  showConnectors = true,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const orderedLayers = direction === 'bottom-up' ? [...layers].reverse() : layers;

  const layerHeight = 56;
  const gap = showConnectors ? 20 : 8;
  const maxStackWidth = 700;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxxl,
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h2,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.xl,
            textAlign: 'center',
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
        {orderedLayers.map((layer, index) => {
          const itemFrame = Math.max(0, frame - startDelay - index * 8);
          const layerSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 22, stiffness: 100 },
          });
          const layerOpacity = interpolate(itemFrame, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
          });
          const layerColor = layer.color ?? PALETTE[index % PALETTE.length];

          return (
            <React.Fragment key={index}>
              {/* 连接线 */}
              {showConnectors && index > 0 && (
                <div
                  style={{
                    width: 2,
                    height: gap,
                    backgroundColor: `${colors.textTertiary}40`,
                    opacity: layerOpacity,
                  }}
                />
              )}
              {/* 层级卡片 */}
              <div
                style={{
                  width: maxStackWidth - index * 20,
                  minWidth: maxStackWidth * 0.6,
                  height: layerHeight,
                  backgroundColor: `${layerColor}18`,
                  border: `1px solid ${layerColor}50`,
                  borderRadius: sizes.radius.md,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: sizes.spacing.md,
                  opacity: layerOpacity,
                  transform: `scaleX(${0.9 + layerSpring * 0.1})`,
                  position: 'relative',
                }}
              >
                {/* 左侧色条 */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '20%',
                    bottom: '20%',
                    width: 3,
                    borderRadius: 2,
                    backgroundColor: layerColor,
                  }}
                />
                <span
                  style={{
                    fontFamily: fonts.display,
                    fontSize: sizes.h4,
                    fontWeight: 600,
                    color: colors.text,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {layer.label}
                </span>
                {layer.description && (
                  <span
                    style={{
                      fontFamily: fonts.text,
                      fontSize: sizes.caption ?? 14,
                      color: colors.textSecondary,
                    }}
                  >
                    {layer.description}
                  </span>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
