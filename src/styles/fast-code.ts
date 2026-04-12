import type { StylePreset } from './registry';

/**
 * Fast Code style preset.
 * GitHub-dark background, terminal-green primary, fast snappy animations.
 * Optimized for code-heavy technical content with JetBrains Mono emphasis.
 */
export const fastCodePreset: StylePreset = {
  name: 'fast-code',
  displayName: 'Fast Code',
  description:
    'GitHub-dark background with terminal-green primary and fast, snappy animations. Optimized for code-heavy content.',
  tokens: {
    colors: {
      primary: '#00FF41',
      primaryDark: '#00CC33',
      primaryLight: '#33FF66',
      background: '#0D1117',
      backgroundElevated: '#161B22',
      backgroundSecondary: '#21262D',
      text: '#E6EDF3',
      textSecondary: '#8B949E',
      textTertiary: '#6E7681',
      success: '#3FB950',
      warning: '#D29922',
      error: '#F85149',
      info: '#58A6FF',
      gradient: {
        primary: ['#00FF41', '#58A6FF'],
        glow: ['rgba(0, 255, 65, 0.2)', 'rgba(0, 255, 65, 0)'],
      },
    },
    fonts: {
      display:
        '"JetBrains Mono", "Noto Sans SC", "SF Mono", Monaco, Consolas, monospace',
      text: '"JetBrains Mono", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
      mono: '"JetBrains Mono", "Fira Code", "SF Mono", Monaco, Consolas, monospace',
    },
    durations: {
      fast: 5,
      normal: 12,
      slow: 20,
      slower: 30,
      slowest: 45,
    },
    stagger: {
      fast: 3,
      normal: 5,
      slow: 8,
    },
    sizes: {
      hero: 100,
      h1: 72,
      h2: 48,
      h3: 36,
      h4: 24,
      body: 18,
      caption: 14,
    },
  },
};
