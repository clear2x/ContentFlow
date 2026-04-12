import { describe, it, expect } from 'vitest';
import { resolveComponent, componentMap } from '../componentMap';

// Import catalog component names for verification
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
} from '../../components/new';

describe('componentMap', () => {
  it('maps all catalog component names', () => {
    const expectedNames = [
      'HeroTitle',
      'SectionTitle',
      'CodeTerminal',
      'AnimatedList',
      'FeatureCard',
      'FeatureGrid',
      'MetricCard',
      'MetricRow',
      'ComparisonCards',
      'ProcessFlow',
      'EvolutionTree',
      'KnowledgeWeb',
      'ProductIntro',
      'CausalGraph',
      'DataTable',
      'HighlightQuote',
      'DataHighlight',
      'TypewriterText',
      'TypewriterScene',
      'CommentBubble',
      'SubtitleOverlay',
    ];

    // Verify the map has entries for all expected names
    expect(componentMap.size).toBeGreaterThanOrEqual(expectedNames.length);

    for (const name of expectedNames) {
      expect(componentMap.has(name), `componentMap should have "${name}"`).toBe(true);
    }
  });

  it('has at least 20 entries', () => {
    expect(componentMap.size).toBeGreaterThanOrEqual(20);
  });
});

describe('resolveComponent', () => {
  it('returns HeroTitle for "HeroTitle"', () => {
    const Component = resolveComponent('HeroTitle');
    expect(Component).toBe(HeroTitle);
  });

  it('returns CodeTerminal for "CodeTerminal"', () => {
    const Component = resolveComponent('CodeTerminal');
    expect(Component).toBe(CodeTerminal);
  });

  it('returns SectionTitle for "SectionTitle"', () => {
    const Component = resolveComponent('SectionTitle');
    expect(Component).toBe(SectionTitle);
  });

  it('returns MetricCard for "MetricCard"', () => {
    const Component = resolveComponent('MetricCard');
    expect(Component).toBe(MetricCard);
  });

  it('returns SubtitleOverlay for "SubtitleOverlay"', () => {
    const Component = resolveComponent('SubtitleOverlay');
    expect(Component).toBe(SubtitleOverlay);
  });

  it('returns FeatureCard fallback for unknown component name', () => {
    const Component = resolveComponent('NonExistent');
    expect(Component).toBe(FeatureCard);
  });

  it('returns FeatureCard fallback for empty string', () => {
    const Component = resolveComponent('');
    expect(Component).toBe(FeatureCard);
  });

  it('returns FeatureCard fallback for random string', () => {
    const Component = resolveComponent('SomeRandomComponent_12345');
    expect(Component).toBe(FeatureCard);
  });

  it('always returns a function (never undefined)', () => {
    const names = ['HeroTitle', 'NonExistent', '', 'FeatureCard', 'CodeTerminal'];
    for (const name of names) {
      const Component = resolveComponent(name);
      expect(typeof Component).toBe('function');
    }
  });
});
