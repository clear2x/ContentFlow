// NetworkTopology - 网络拓扑图组件
// 用于展示系统架构、基础设施、网络连接等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface TopologyNode {
  id: string;
  label: string;
  type?: 'server' | 'client' | 'database' | 'service' | 'cloud';
  x?: number;  // 相对位置 0-1
  y?: number;  // 相对位置 0-1
  color?: string;
}

export interface TopologyConnection {
  from: string;
  to: string;
  label?: string;
  style?: 'solid' | 'dashed';
}

export interface NetworkTopologyProps {
  title?: string;
  nodes: TopologyNode[];
  connections: TopologyConnection[];
  width?: number;
  height?: number;
  startDelay?: number;
}

const PALETTE = ['#007AFF', '#5AC8FA', '#34C759', '#FF9500', '#AF52DE', '#FF2D55'];

export const NetworkTopology: React.FC<NetworkTopologyProps> = ({
  title,
  nodes,
  connections,
  width: propWidth,
  height: propHeight,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: canvasWidth } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const svgWidth = propWidth ?? Math.min(canvasWidth - 200, 1200);
  const svgHeight = propHeight ?? 600;

  // 自动布局：如果节点没有 x/y，均匀分布
  const positionedNodes = nodes.map((node, index) => ({
    ...node,
    x: node.x ?? (0.15 + (index % 3) * 0.35),
    y: node.y ?? (0.25 + Math.floor(index / 3) * 0.35),
    color: node.color ?? PALETTE[index % PALETTE.length],
  }));

  const nodeMap = new Map(positionedNodes.map((n) => [n.id, n]));

  const nodeRadius = 30;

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
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
      )}

      <svg width={svgWidth} height={svgHeight}>
        {/* 连线 */}
        {connections.map((conn, idx) => {
          const fromNode = nodeMap.get(conn.from);
          const toNode = nodeMap.get(conn.to);
          if (!fromNode || !toNode) return null;

          const lineFrame = Math.max(0, frame - startDelay - idx * 4);
          const lineOpacity = interpolate(lineFrame, [0, 15], [0, 0.5], {
            extrapolateLeft: 'clamp',
          });
          const lineSpring = spring({
            frame: lineFrame,
            fps,
            config: { damping: 20, stiffness: 100 },
          });

          const x1 = fromNode.x! * svgWidth;
          const y1 = fromNode.y! * svgHeight;
          const x2 = x1 + (toNode.x! * svgWidth - x1) * lineSpring;
          const y2 = y1 + (toNode.y! * svgHeight - y1) * lineSpring;

          return (
            <g key={`conn-${idx}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={colors.textTertiary}
                strokeWidth={1.5}
                strokeDasharray={conn.style === 'dashed' ? '6,4' : undefined}
                opacity={lineOpacity}
              />
              {conn.label && lineSpring > 0.5 && (
                <text
                  x={(x1 + x2) / 2}
                  y={(y1 + y2) / 2 - 8}
                  textAnchor="middle"
                  fill={colors.textTertiary}
                  fontFamily={fonts.text}
                  fontSize={12}
                  opacity={lineOpacity}
                >
                  {conn.label}
                </text>
              )}
            </g>
          );
        })}

        {/* 节点 */}
        {positionedNodes.map((node, idx) => {
          const itemFrame = Math.max(0, frame - startDelay - idx * 6);
          const nodeSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 15, stiffness: 120 },
          });
          const nodeOpacity = interpolate(itemFrame, [0, 12], [0, 1], {
            extrapolateLeft: 'clamp',
          });

          const cx = node.x! * svgWidth;
          const cy = node.y! * svgHeight;

          return (
            <g key={node.id} opacity={nodeOpacity}>
              {/* 光晕 */}
              <circle
                cx={cx}
                cy={cy}
                r={nodeRadius + 4}
                fill={`${node.color}15`}
                style={{ transform: `scale(${nodeSpring})`, transformOrigin: `${cx}px ${cy}px` }}
              />
              {/* 节点圆 */}
              <circle
                cx={cx}
                cy={cy}
                r={nodeRadius}
                fill={`${node.color}20`}
                stroke={node.color}
                strokeWidth={2}
                style={{ transform: `scale(${nodeSpring})`, transformOrigin: `${cx}px ${cy}px` }}
              />
              {/* 标签 */}
              <text
                x={cx}
                y={cy + nodeRadius + 20}
                textAnchor="middle"
                fill={colors.text}
                fontFamily={fonts.text}
                fontSize={sizes.caption ?? 14}
                fontWeight={500}
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
