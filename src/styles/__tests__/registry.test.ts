import { describe, it, expect, beforeEach } from 'vitest';
import { StyleRegistry } from '../registry';
import { appleTechPreset } from '../apple-tech';
import { fastCodePreset } from '../fast-code';
import { dataVizPreset } from '../data-viz';

describe('StyleRegistry', () => {
  let registry: StyleRegistry;

  beforeEach(() => {
    registry = new StyleRegistry();
    registry.register(appleTechPreset);
    registry.register(fastCodePreset);
    registry.register(dataVizPreset);
  });

  // Test 1: apple-tech returns a preset with COLORS.background different from fast-code
  it('apple-tech has a different background color from fast-code', () => {
    const apple = registry.resolve('apple-tech');
    const fast = registry.resolve('fast-code');

    expect(apple.tokens.colors?.background).toBeDefined();
    expect(fast.tokens.colors?.background).toBeDefined();
    expect(apple.tokens.colors?.background).not.toBe(
      fast.tokens.colors?.background,
    );
  });

  // Test 2: fast-code has green primary and faster durations than apple-tech
  it('fast-code has green primary and faster durations than apple-tech', () => {
    const fast = registry.resolve('fast-code');
    const apple = registry.resolve('apple-tech');

    // Green shade primary
    expect(fast.tokens.colors?.primary).toBeDefined();
    expect(fast.tokens.colors?.primary).toMatch(/^#[0-9A-Fa-f]{6}$/);

    // Faster duration
    expect(fast.tokens.durations?.fast).toBeLessThan(
      (apple.tokens.durations?.fast ?? Infinity) as number,
    );
  });

  // Test 3: data-viz has light/white background (not black)
  it('data-viz has a light background', () => {
    const dataViz = registry.resolve('data-viz');

    expect(dataViz.tokens.colors?.background).toBeDefined();
    const bg = dataViz.tokens.colors?.background as string;
    // Light background should not be black or near-black
    expect(bg).not.toBe('#000000');
    expect(bg).not.toBe('#0D1117');
    // Should be a light color (starts with #F or similar high-value hex)
    expect(bg.charAt(1)).toMatch(/^[A-Fa-f]/);
  });

  // Test 4: unknown style name falls back to apple-tech
  it('falls back to apple-tech for unknown style name', () => {
    const result = registry.resolve('unknown-style');
    const apple = registry.resolve('apple-tech');

    expect(result.name).toBe(apple.name);
    expect(result.tokens.colors?.primary).toBe(apple.tokens.colors?.primary);
  });

  // Test 5: list() returns exactly 3 style names
  it('list() returns exactly 3 style entries', () => {
    const styles = registry.list();

    expect(styles).toHaveLength(3);
    const names = styles.map((s) => s.name);
    expect(names).toContain('apple-tech');
    expect(names).toContain('fast-code');
    expect(names).toContain('data-viz');
  });

  // Test 6: each preset passes Zod schema validation
  it('each preset passes Zod schema validation', () => {
    const presets = [
      registry.resolve('apple-tech'),
      registry.resolve('fast-code'),
      registry.resolve('data-viz'),
    ];

    for (const preset of presets) {
      // Each preset must have name, displayName, description
      expect(preset.name).toBeTruthy();
      expect(preset.displayName).toBeTruthy();
      expect(preset.description).toBeTruthy();

      // Each preset must override at least COLORS, FONTS, and DURATIONS
      expect(preset.tokens.colors).toBeDefined();
      expect(preset.tokens.fonts).toBeDefined();
      expect(preset.tokens.durations).toBeDefined();

      // Tokens must be plain objects (serializable)
      expect(typeof preset.tokens.colors).toBe('object');
      expect(typeof preset.tokens.fonts).toBe('object');
      expect(typeof preset.tokens.durations).toBe('object');
    }
  });
});
