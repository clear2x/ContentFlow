import type { StylePreset } from './registry';

/**
 * Apple Tech style preset.
 * Deep dark background, blue primary, slow elegant animations.
 * This is the default style matching the existing design tokens.
 */
export const appleTechPreset: StylePreset = {
  name: 'apple-tech',
  displayName: 'Apple Tech',
  description:
    'Deep dark background with blue primary accents and slow, elegant animations. The classic CreatorOS look.',
  tokens: {
    colors: {
      primary: '#007AFF',
      primaryDark: '#0051D5',
      primaryLight: '#3399FF',
      background: '#000000',
      backgroundElevated: '#1C1C1E',
      backgroundSecondary: '#2C2C2E',
      text: '#FFFFFF',
      textSecondary: '#8E8E93',
      textTertiary: '#636366',
      success: '#34C759',
      warning: '#FF9500',
      error: '#FF3B30',
      info: '#5AC8FA',
      gradient: {
        primary: ['#007AFF', '#5856D6'],
        glow: ['rgba(0, 122, 255, 0.3)', 'rgba(0, 122, 255, 0)'],
      },
    },
    fonts: {
      display:
        '"Noto Sans SC", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif',
      text: '"Noto Sans SC", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
      mono: '"SF Mono", "Fira Code", "JetBrains Mono", Monaco, Consolas, monospace',
    },
    durations: {
      fast: 15,
      normal: 30,
      slow: 45,
      slower: 60,
      slowest: 90,
    },
    stagger: {
      fast: 6,
      normal: 10,
      slow: 15,
    },
  },
};
