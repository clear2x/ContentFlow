import React from 'react';
import {
  HeroTitle,
  SectionTitle,
  CodeTerminal,
  AnimatedList,
  FeatureCard,
  FeatureGrid,
  MetricCard,
  MetricRow,
  ComparisonCards,
  ProcessFlow,
  EvolutionTree,
  KnowledgeWeb,
  ProductIntro,
  CausalGraph,
  DataTable,
  HighlightQuote,
  DataHighlight,
  TypewriterText,
  TypewriterScene,
  CommentBubble,
  SubtitleOverlay,
  BarChart,
  LineChart,
  PieChart,
  ThreeScene,
  MotionBlurWrapper,
  LightLeakOverlay,
  LottieAnimation,
} from '../components/new';

/**
 * Component map: catalog name string -> React component.
 *
 * Used by SceneRenderer to resolve LLM-generated component names
 * from the pipeline's SceneList JSON into actual React components.
 * Unknown names fall back to FeatureCard (T-05-03 mitigation).
 *
 * No circular dependency: components import from StyleContext.ts (not SceneRenderer).
 */
export const componentMap = new Map<string, React.ComponentType<Record<string, unknown>>>([
  ['HeroTitle', HeroTitle as unknown as React.ComponentType<Record<string, unknown>>],
  ['SectionTitle', SectionTitle as unknown as React.ComponentType<Record<string, unknown>>],
  ['CodeTerminal', CodeTerminal as unknown as React.ComponentType<Record<string, unknown>>],
  ['AnimatedList', AnimatedList as unknown as React.ComponentType<Record<string, unknown>>],
  ['FeatureCard', FeatureCard as unknown as React.ComponentType<Record<string, unknown>>],
  ['FeatureGrid', FeatureGrid as unknown as React.ComponentType<Record<string, unknown>>],
  ['MetricCard', MetricCard as unknown as React.ComponentType<Record<string, unknown>>],
  ['MetricRow', MetricRow as unknown as React.ComponentType<Record<string, unknown>>],
  ['ComparisonCards', ComparisonCards as unknown as React.ComponentType<Record<string, unknown>>],
  ['ProcessFlow', ProcessFlow as unknown as React.ComponentType<Record<string, unknown>>],
  ['EvolutionTree', EvolutionTree as unknown as React.ComponentType<Record<string, unknown>>],
  ['KnowledgeWeb', KnowledgeWeb as unknown as React.ComponentType<Record<string, unknown>>],
  ['ProductIntro', ProductIntro as unknown as React.ComponentType<Record<string, unknown>>],
  ['CausalGraph', CausalGraph as unknown as React.ComponentType<Record<string, unknown>>],
  ['DataTable', DataTable as unknown as React.ComponentType<Record<string, unknown>>],
  ['HighlightQuote', HighlightQuote as unknown as React.ComponentType<Record<string, unknown>>],
  ['DataHighlight', DataHighlight as unknown as React.ComponentType<Record<string, unknown>>],
  ['TypewriterText', TypewriterText as unknown as React.ComponentType<Record<string, unknown>>],
  ['TypewriterScene', TypewriterScene as unknown as React.ComponentType<Record<string, unknown>>],
  ['CommentBubble', CommentBubble as unknown as React.ComponentType<Record<string, unknown>>],
  ['SubtitleOverlay', SubtitleOverlay as unknown as React.ComponentType<Record<string, unknown>>],
  ['BarChart', BarChart as unknown as React.ComponentType<Record<string, unknown>>],
  ['LineChart', LineChart as unknown as React.ComponentType<Record<string, unknown>>],
  ['PieChart', PieChart as unknown as React.ComponentType<Record<string, unknown>>],
  ['ThreeScene', ThreeScene as unknown as React.ComponentType<Record<string, unknown>>],
  ['MotionBlurWrapper', MotionBlurWrapper as unknown as React.ComponentType<Record<string, unknown>>],
  ['LightLeakOverlay', LightLeakOverlay as unknown as React.ComponentType<Record<string, unknown>>],
  ['LottieAnimation', LottieAnimation as unknown as React.ComponentType<Record<string, unknown>>],
]);

/**
 * Resolve a component name from the catalog to its React component.
 * Returns FeatureCard as fallback for unknown names (T-05-03).
 */
export function resolveComponent(name: string): React.ComponentType<Record<string, unknown>> {
  return componentMap.get(name) ?? FeatureCard as unknown as React.ComponentType<Record<string, unknown>>;
}
