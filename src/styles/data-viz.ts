import type { StylePreset } from './registry';

/**
 * Data Viz style preset.
 * Light background, orange primary, data-driven animations.
 * Chart-friendly extended color palette with Inter/Noto Sans SC fonts.
 */
export const dataVizPreset: StylePreset = {
  name: 'data-viz',
  displayName: 'Data Viz',
  description:
    'Light background with orange primary and data-driven animations. Chart-friendly extended color palette.',
  tokens: {
    colors: {
      primary: '#FF6B35',
      primaryDark: '#E55A25',
      primaryLight: '#FF8C5A',
      background: '#FAFAFA',
      backgroundElevated: '#F0F0F0',
      backgroundSecondary: '#E5E5E5',
      text: '#1A1A1A',
      textSecondary: '#666666',
      textTertiary: '#999999',
      success: '#2ECC71',
      warning: '#F39C12',
      error: '#E74C3C',
      info: '#3498DB',
      extended: {
        orange: '#FF6B35',
        yellow: '#F7DC6F',
        green: '#2ECC71',
        teal: '#1ABC9C',
        cyan: '#3498DB',
        blue: '#2980B9',
        indigo: '#6C5CE7',
        purple: '#9B59B6',
        pink: '#E84393',
        red: '#E74C3C',
      },
      gradient: {
        primary: ['#FF6B35', '#6C5CE7'],
        glow: ['rgba(255, 107, 53, 0.2)', 'rgba(255, 107, 53, 0)'],
      },
    },
    fonts: {
      display:
        '"Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
      text: '"Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
      mono: '"JetBrains Mono", "Fira Code", "SF Mono", Monaco, Consolas, monospace',
    },
    durations: {
      fast: 12,
      normal: 20,
      slow: 35,
      slower: 50,
      slowest: 70,
    },
    stagger: {
      fast: 5,
      normal: 8,
      slow: 12,
    },
  },
};
