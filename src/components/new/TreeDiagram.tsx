// TreeDiagram - 树形结构图组件
// 用于展示文件树、依赖关系、组织结构等

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface TreeNode {
  label: string;
  children?: TreeNode[];
  color?: string;
  icon?: string;
}

export interface TreeDiagramProps {
  title?: string;
  root: TreeNode;
  direction?: 'vertical' | 'horizontal';
  nodeWidth?: number;
  nodeHeight?: number;
  startDelay?: number;
}

const PALETTE = ['#007AFF', '#5AC8FA', '#34C759', '#FF9500', '#AF52DE', '#FF2D55'];

// Flatten tree into renderable nodes with positions
interface FlatNode {
  label: string;
  x: number;
  y: number;
  depth: number;
  color: string;
  hasChildren: boolean;
  childIndices: number[];
}

function flattenTree(
  node: TreeNode,
  depth: number,
  xStart: number,
  xEnd: number,
  y: number,
  yStep: number,
  result: FlatNode[],
): void {
  const color = node.color ?? PALETTE[depth % PALETTE.length];
  const x = (xStart + xEnd) / 2;

  const childCount = node.children?.length ?? 0;
  const current: FlatNode = {
    label: node.label,
    x,
    y,
    depth,
    color,
    hasChildren: childCount > 0,
    childIndices: [],
  };
  result.push(current);

  if (childCount > 0) {
    const childWidth = (xEnd - xStart) / childCount;
    node.children!.forEach((child, i) => {
      const childXStart = xStart + i * childWidth;
      const childXEnd = childXStart + childWidth;
      flattenTree(child, depth + 1, childXStart, childXEnd, y + yStep, yStep, result);
      current.childIndices.push(result.length - 1);
    });
  }
}

export const TreeDiagram: React.FC<TreeDiagramProps> = ({
  title,
  root,
  direction = 'vertical',
  nodeWidth = 140,
  nodeHeight = 40,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: canvasWidth, height: canvasHeight } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const canvasArea = {
    width: canvasWidth - 200,
    height: canvasHeight - (title ? 160 : 100),
  };

  const nodes: FlatNode[] = [];
  const yStep = canvasArea.height / (getMaxDepth(root) + 1);
  flattenTree(root, 0, 100, 100 + canvasArea.width, title ? 100 : 50, yStep, nodes);

  const titleOffset = title ? 70 : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: sizes.spacing.xxl,
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: fonts.display,
            fontSize: sizes.h2,
            fontWeight: 700,
            color: colors.text,
            marginBottom: sizes.spacing.lg,
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
      )}

      <svg width={canvasWidth} height={canvasHeight - titleOffset} style={{ overflow: 'visible' }}>
        {/* 连线 */}
        {nodes.map((node, idx) =>
          node.childIndices.map((childIdx) => {
            const child = nodes[childIdx];
            const lineFrame = Math.max(0, frame - startDelay - idx * 6);
            const lineOpacity = interpolate(lineFrame, [0, 12], [0, 0.4], {
              extrapolateLeft: 'clamp',
            });
            return (
              <line
                key={`line-${idx}-${childIdx}`}
                x1={node.x}
                y1={node.y + nodeHeight / 2 + titleOffset}
                x2={child.x}
                y2={child.y - nodeHeight / 2 + titleOffset}
                stroke={colors.textTertiary}
                strokeWidth={1.5}
                opacity={lineOpacity}
              />
            );
          }),
        )}

        {/* 节点 */}
        {nodes.map((node, idx) => {
          const itemFrame = Math.max(0, frame - startDelay - idx * 6);
          const nodeSpring = spring({
            frame: itemFrame,
            fps,
            config: { damping: 20, stiffness: 120 },
          });
          const nodeOpacity = interpolate(itemFrame, [0, 10], [0, 1], {
            extrapolateLeft: 'clamp',
          });

          return (
            <g key={`node-${idx}`} opacity={nodeOpacity}>
              <rect
                x={node.x - nodeWidth / 2}
                y={node.y - nodeHeight / 2 + titleOffset}
                width={nodeWidth}
                height={nodeHeight}
                rx={sizes.radius.md}
                fill={`${node.color}20`}
                stroke={`${node.color}60`}
                strokeWidth={1.5}
                style={{ transform: `scale(${0.8 + nodeSpring * 0.2})`, transformOrigin: `${node.x}px ${node.y + titleOffset}px` }}
              />
              <text
                x={node.x}
                y={node.y + titleOffset}
                textAnchor="middle"
                dominantBaseline="central"
                fill={colors.text}
                fontFamily={fonts.text}
                fontSize={node.depth === 0 ? sizes.body : sizes.caption ?? 14}
                fontWeight={node.depth === 0 ? 600 : 400}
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

function getMaxDepth(node: TreeNode, depth = 0): number {
  if (!node.children || node.children.length === 0) return depth;
  return Math.max(...node.children.map((c) => getMaxDepth(c, depth + 1)));
}
