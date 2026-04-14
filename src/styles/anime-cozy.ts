import type { StylePreset } from './registry';

/**
 * Anime Cozy style preset (星露谷物语风).
 * Warm cream background, cherry blossom pink primary, soft pastel palette.
 * Large rounded corners, slower bouncy animations, cozy and cute aesthetic.
 */
export const animeCozyPreset: StylePreset = {
  name: 'anime-cozy',
  displayName: 'Anime Cozy',
  description:
    'Warm cream background with cherry blossom pink accents and soft pastel colors. Inspired by Stardew Valley — cozy, cute, and inviting. Perfect for casual educational content.',
  tokens: {
    colors: {
      primary: '#FF8BA7',
      primaryDark: '#E86A88',
      primaryLight: '#FFB3C6',
      background: '#FFF8F0',
      backgroundElevated: '#FFF0E6',
      backgroundSecondary: '#FFE4D6',
      text: '#4A3728',
      textSecondary: '#8B7262',
      textTertiary: '#B8A090',
      success: '#7ECBA1',
      warning: '#FFB86C',
      error: '#FF7B7B',
      info: '#7EC8E3',
      extended: {
        orange: '#FFC6A5',
        yellow: '#FFE5A0',
        green: '#B5E8D5',
        teal: '#A0D8E8',
        cyan: '#9CD4E8',
        blue: '#A0C4FF',
        indigo: '#B8A9E8',
        purple: '#D4A5E8',
        pink: '#FFB3C6',
        red: '#FF9B9B',
      },
      gradient: {
        primary: ['#FF8BA7', '#FFC6A5'],
        glow: ['rgba(255, 139, 167, 0.25)', 'rgba(255, 139, 167, 0)'],
      },
    },
    fonts: {
      display:
        '"Noto Sans SC", "Segoe UI", "Helvetica Neue", sans-serif',
      text:
        '"Noto Sans SC", "Segoe UI", "Helvetica Neue", sans-serif',
      mono: '"JetBrains Mono", "Fira Code", Monaco, Consolas, monospace',
    },
    sizes: {
      hero: 110,
      h1: 80,
      h2: 52,
      h3: 38,
      h4: 26,
      body: 20,
      caption: 16,
      spacing: {
        xs: 6,
        sm: 10,
        md: 18,
        lg: 28,
        xl: 40,
        xxl: 56,
        xxxl: 80,
      },
      radius: {
        sm: 12,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 48,
      },
    },
    durations: {
      fast: 20,
      normal: 40,
      slow: 60,
      slower: 80,
      slowest: 120,
    },
    stagger: {
      fast: 8,
      normal: 14,
      slow: 20,
    },
    subtitle: {
      fontSize: 22,
      bottomOffset: 60,
      maxWidthPercent: 0.8,
      pillBackground: 'rgba(74, 55, 40, 0.7)',
      pillRadius: 20,
      pillPaddingX: 20,
      pillPaddingY: 10,
      fadeFrames: 12,
      highlightFrames: 8,
      maxLines: 2,
      standardWeight: 400,
      karaokeActiveWeight: 600,
      karaokeInactiveWeight: 400,
      karaokeInactiveOpacity: 0.5,
      karaokeActiveScale: 1.05,
      textShadow: '0 1px 4px rgba(74, 55, 40, 0.3)',
    },
  },
};
