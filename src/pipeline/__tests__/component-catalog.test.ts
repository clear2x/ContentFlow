import { describe, test, expect } from 'vitest';
import {
  componentCatalog,
  catalogToPromptText,
  getCatalogEntry,
  ContentType,
} from '../../components/new/componentCatalog';
import type { ComponentCatalogEntry } from '../../components/new/componentCatalog';

// Valid ContentType values from CONTEXT.md
const VALID_CONTENT_TYPES: ContentType[] = [
  'hero',
  'section',
  'code',
  'list',
  'feature',
  'metric',
  'data',
  'comparison',
  'flow',
  'evolution',
  'knowledge',
  'transition',
  'subtitle',
  'product',
  'chart',
  'effect',
  'callout',
  'progress',
  'architecture',
  'engagement',
  'badge',
];

// All expected content component names (excluding Transition components and Icons)
const EXPECTED_COMPONENTS = [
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
  'BarChart',
  'LineChart',
  'PieChart',
  'ThreeScene',
  'MotionBlurWrapper',
  'LightLeakOverlay',
  'LottieAnimation',
  'ParagraphText',
  'BadgeRow',
  'CalloutBox',
  'DividerSlide',
];

describe('componentCatalog', () => {
  test('catalog has entries for all content components', () => {
    expect(componentCatalog.length).toBeGreaterThanOrEqual(18);

    const catalogNames = componentCatalog.map(
      (entry: ComponentCatalogEntry) => entry.componentName,
    );

    for (const name of EXPECTED_COMPONENTS) {
      expect(catalogNames).toContain(name);
    }
  });

  test('each entry has required fields', () => {
    for (const entry of componentCatalog) {
      expect(entry.componentName).toBeTruthy();
      expect(typeof entry.componentName).toBe('string');

      expect(entry.description).toBeTruthy();
      expect(typeof entry.description).toBe('string');
      expect(entry.description.length).toBeGreaterThan(0);

      expect(Array.isArray(entry.contentTypes)).toBe(true);
      expect(entry.contentTypes.length).toBeGreaterThan(0);

      expect(entry.propsSchema).toBeDefined();
      expect(typeof entry.propsSchema.parse).toBe('function');

      expect(Array.isArray(entry.requiredProps)).toBe(true);

      expect(entry.optionalProps).toBeDefined();
      expect(typeof entry.optionalProps).toBe('object');

      expect(entry.example).toBeDefined();
      expect(typeof entry.example).toBe('object');

      expect(typeof entry.isFallback).toBe('boolean');
    }
  });

  test('FeatureCard is marked as fallback', () => {
    const featureCard = getCatalogEntry('FeatureCard');
    expect(featureCard).toBeDefined();
    expect(featureCard!.isFallback).toBe(true);

    // All others should NOT be fallback
    const nonFallbacks = componentCatalog.filter(
      (e: ComponentCatalogEntry) => e.componentName !== 'FeatureCard' && e.isFallback,
    );
    expect(nonFallbacks).toHaveLength(0);
  });

  test('contentTypes use valid ContentType values', () => {
    for (const entry of componentCatalog) {
      for (const ct of entry.contentTypes) {
        expect(VALID_CONTENT_TYPES).toContain(ct);
      }
    }
  });

  test('propsSchema validates example', () => {
    for (const entry of componentCatalog) {
      expect(() => {
        entry.propsSchema.parse(entry.example);
      }).not.toThrow();
    }
  });

  test('catalogToPromptText returns non-empty string with all component names', () => {
    const text = catalogToPromptText();

    expect(typeof text).toBe('string');
    expect(text.length).toBeGreaterThan(0);

    // Check that component names appear as section headers
    for (const name of EXPECTED_COMPONENTS) {
      expect(text).toContain(`### ${name}`);
    }

    // Each entry should have a description line
    const descriptionCount = (text.match(/Description:/g) || []).length;
    expect(descriptionCount).toBe(EXPECTED_COMPONENTS.length);
  });

  test('catalogToPromptText entries are concise (under 200 words per entry)', () => {
    const text = catalogToPromptText();
    const sections = text.split('### ').filter((s: string) => s.trim().length > 0);

    for (const section of sections) {
      const words = section.split(/\s+/).length;
      expect(words).toBeLessThan(200);
    }
  });

  test('getCatalogEntry returns correct entry', () => {
    const hero = getCatalogEntry('HeroTitle');
    expect(hero).toBeDefined();
    expect(hero!.componentName).toBe('HeroTitle');

    const nonExistent = getCatalogEntry('NonExistent');
    expect(nonExistent).toBeUndefined();
  });
});
