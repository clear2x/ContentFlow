// ParagraphText.tsx - Multi-line body text with fade-in animation
// The "p" tag of video content

import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  AbsoluteFill,
  Easing,
} from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface ParagraphTextProps {
  text: string;
  maxWidth?: number;
  align?: 'left' | 'center' | 'right';
  highlightWords?: Record<string, string>;
  fontSize?: number;
  startDelay?: number;
}

export const ParagraphText: React.FC<ParagraphTextProps> = ({
  text,
  maxWidth = 1200,
  align = 'center',
  highlightWords,
  fontSize,
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const effectiveFontSize = fontSize ?? sizes.body;

  // Fade-in + translateY animation
  const opacity = interpolate(frame - startDelay, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  const translateY = interpolate(frame - startDelay, [0, 15], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  // Split text into words and render highlighted words with specified colors
  const words = text.split(' ');

  const renderedText = (
    <span
      style={{
        fontFamily: fonts.body,
        fontSize: effectiveFontSize,
        lineHeight: 1.6,
        color: colors.text,
      }}
    >
      {words.map((word, index) => {
        // Check if this word should be highlighted
        const highlightColor = highlightWords?.[word];
        if (highlightColor) {
          return (
            <span
              key={index}
              style={{
                color: highlightColor,
                fontWeight: 600,
              }}
            >
              {word}
            </span>
          );
        }
        return (
          <span key={index}>
            {word}
          </span>
        );
      })}
    </span>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          maxWidth,
          width: '100%',
          padding: `0 ${sizes.spacing.xl}px`,
          opacity,
          transform: `translateY(${translateY}px)`,
          textAlign: align,
        }}
      >
        {renderedText}
      </div>
    </AbsoluteFill>
  );
};
