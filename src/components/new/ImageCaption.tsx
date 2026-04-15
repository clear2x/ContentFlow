// ImageCaption - 图片+说明组件
// 用于展示截图、图表、示意图等带说明的图片

import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, AbsoluteFill, Img } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export interface ImageCaptionProps {
  imageUrl: string;
  caption: string;
  subcaption?: string;
  width?: number;
  height?: number;
  objectFit?: 'cover' | 'contain';
  startDelay?: number;
}

export const ImageCaption: React.FC<ImageCaptionProps> = ({
  imageUrl,
  caption,
  subcaption,
  width: propWidth,
  height: propHeight,
  objectFit = 'contain',
  startDelay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: canvasWidth } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  const imgWidth = propWidth ?? Math.min(canvasWidth - 200, 1200);
  const imgHeight = propHeight ?? Math.floor(imgWidth * 0.6);

  const itemFrame = Math.max(0, frame - startDelay);

  // 图片入场
  const imgSpring = spring({
    frame: itemFrame,
    fps,
    config: { damping: 25, stiffness: 80 },
  });

  const imgOpacity = interpolate(itemFrame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  // 说明文字延迟淡入
  const captionOpacity = interpolate(itemFrame, [15, 30], [0, 1], {
    extrapolateLeft: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: sizes.spacing.xxxl,
      }}
    >
      {/* 图片容器 */}
      <div
        style={{
          width: imgWidth,
          height: imgHeight,
          borderRadius: sizes.radius.lg,
          overflow: 'hidden',
          border: `1px solid ${colors.backgroundSecondary}`,
          backgroundColor: `${colors.backgroundElevated}30`,
          opacity: imgOpacity,
          transform: `scale(${0.95 + imgSpring * 0.05})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Img
          src={imageUrl}
          style={{
            width: '100%',
            height: '100%',
            objectFit,
          }}
        />
      </div>

      {/* 说明文字 */}
      <div
        style={{
          marginTop: sizes.spacing.lg,
          textAlign: 'center',
          opacity: captionOpacity,
          maxWidth: imgWidth,
        }}
      >
        <div
          style={{
            fontFamily: fonts.text,
            fontSize: sizes.h4,
            color: colors.text,
            fontWeight: 500,
          }}
        >
          {caption}
        </div>
        {subcaption && (
          <div
            style={{
              fontFamily: fonts.text,
              fontSize: sizes.body,
              color: colors.textSecondary,
              marginTop: sizes.spacing.xs,
            }}
          >
            {subcaption}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
