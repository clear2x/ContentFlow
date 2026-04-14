// HeroTitle - 大标题开场组件（优化版，去除 AI 感）
// Apple 风格设计，更自然有机的动画

import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  AbsoluteFill,
  Easing,
} from "remotion";
import { useStyleTokens } from "../../compositions/StyleContext";

interface HeroTitleProps {
  title: string;
  subtitle?: string;
  tags?: string[];
  titleDelay?: number;
  subtitleDelay?: number;
  tagsDelay?: number;
}

// 有机的缓动函数（去除机械感）
const organicEasing = Easing.bezier(0.25, 0.46, 0.45, 0.94);
const smoothEasing = Easing.bezier(0.4, 0, 0.2, 1);
const bouncyEasing = Easing.out(Easing.back(1.4));

export const HeroTitle: React.FC<HeroTitleProps> = ({
  title,
  subtitle,
  tags = [],
  titleDelay = 5,
  subtitleDelay = 25,
  tagsDelay = 45,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const { colors, fonts, sizes } = useStyleTokens();

  // Derive dynamic glow color from style tokens
  const glowHex = colors.primary ?? "#007AFF";
  const glowR = parseInt(glowHex.slice(1, 3), 16);
  const glowG = parseInt(glowHex.slice(3, 5), 16);
  const glowB = parseInt(glowHex.slice(5, 7), 16);

  // 标题整体入场（更自然的弹性）
  const titleSpring = spring({
    frame: frame - titleDelay,
    fps,
    config: { damping: 28, stiffness: 90, mass: 1.2 }, // 更重的质感
  });

  // 标题透明度
  const titleOpacity = interpolate(frame - titleDelay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: smoothEasing,
  });

  // 副标题入场
  const subtitleSpring = spring({
    frame: frame - subtitleDelay,
    fps,
    config: { damping: 35, stiffness: 100 }, // 更平滑
  });

  const subtitleOpacity = interpolate(frame - subtitleDelay, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 装饰线条（有机的宽度展开）
  const lineProgress = interpolate(frame - subtitleDelay - 5, [0, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: organicEasing,
  });
  const lineWidth = lineProgress * 100;

  // 更自然的光晕效果（多层+呼吸感）
  const glowBreath = interpolate(frame, [0, 60, 120], [0, 1, 0.6], {
    extrapolateRight: "clamp",
  });
  const glowX = interpolate(frame - titleDelay, [0, 90], [-100, width + 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  // 微粒子装饰效果
  const particles = Array.from({ length: 12 }, (_, i) => {
    const seed = i * 137.5;
    const baseX = ((seed * 7.3) % width);
    const baseY = ((seed * 3.7) % 1080);
    const speed = 0.3 + (i % 3) * 0.2;
    const drift = interpolate(frame, [0, 300], [0, -120 * speed], {
      extrapolateRight: "clamp",
    });
    const wobble = Math.sin((frame + seed) * 0.04) * 20;
    const size = 3 + (i % 4) * 2;
    const opacity = interpolate(frame - tagsDelay - i * 3, [0, 20, 280, 300], [0, 0.5, 0.5, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return { x: baseX + wobble, y: baseY + drift, size, opacity };
  });

  // 标签入场（错开+弹性动画）
  const getTagAnimation = (index: number) => {
    const baseDelay = tagsDelay + index * 10;
    const tagProgress = interpolate(frame - baseDelay, [0, 20], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: bouncyEasing,
    });
    return {
      opacity: interpolate(frame - baseDelay, [0, 12], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
      y: interpolate(frame - baseDelay, [0, 20], [25, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
      scale: interpolate(frame - baseDelay, [0, 10, 20], [0.85, 1.06, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    };
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: colors.background,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: sizes.spacing.xxxl,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* 背景质感层 */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(ellipse 80% 50% at 50% 40%, ${colors.backgroundElevated}40 0%, transparent 70%),
            radial-gradient(ellipse 60% 40% at 50% 60%, ${colors.primary}08 0%, transparent 60%)
          `,
          pointerEvents: "none",
        }}
      />

      {/* 光晕效果（使用 style tokens 动态颜色） */}
      <div
        style={{
          position: "absolute",
          top: "15%",
          left: glowX,
          width: 800,
          height: 600,
          background: `radial-gradient(ellipse 60% 50% at 50% 50%, rgba(${glowR}, ${glowG}, ${glowB}, ${Math.floor(
            glowBreath * 20,
          )
            .toString(16)
            .padStart(
              2,
              "0",
            )}) 0%, rgba(${glowR}, ${glowG}, ${glowB}, ${glowBreath * 0.08}) 30%, transparent 70%)`,
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
      />

      {/* 顶部装饰线（细线） */}
      <div
        style={{
          position: "absolute",
          top: "20%",
          left: "50%",
          width: 1,
          height: interpolate(titleSpring, [0, 1], [0, 60]),
          background: `linear-gradient(to bottom, ${colors.primary}, transparent)`,
          transform: "translateX(-50%)",
          opacity: titleOpacity,
        }}
      />

      {/* 主标题 */}
      <h1
        style={{
          fontSize: sizes.hero,
          fontWeight: 700,
          color: colors.text,
          textAlign: "center",
          letterSpacing: "-2px", // 更紧凑，更有设计感
          lineHeight: 1.1,
          marginBottom: subtitle ? sizes.spacing.lg : 0,
          fontFamily: fonts.display,
          opacity: titleOpacity,
          transform: `scale(${0.92 + titleSpring * 0.08}) translateY(${(1 - titleSpring) * 30}px)`,
          textShadow: `0 0 80px rgba(${glowR}, ${glowG}, ${glowB}, 0.15)`,
        }}
      >
        {title}
      </h1>

      {/* 副标题 */}
      {subtitle && (
        <>
          <p
            style={{
              fontSize: sizes.h2,
              color: colors.primary,
              textAlign: "center",
              letterSpacing: "2px",
              fontFamily: fonts.text,
              fontWeight: 400,
              opacity: subtitleOpacity,
              transform: `translateY(${(1 - subtitleSpring) * 15}px)`,
              marginBottom: sizes.spacing.md,
            }}
          >
            {subtitle}
          </p>

          {/* 装饰线条（更精致） */}
          <div
            style={{
              width: lineWidth,
              height: 2,
              background: `linear-gradient(90deg, transparent, ${colors.primary}, transparent)`,
              marginTop: sizes.spacing.md,
              marginBottom: sizes.spacing.xl,
              opacity: subtitleOpacity * lineProgress,
            }}
          />
        </>
      )}

      {/* 标签组（更宽松的布局） */}
      {tags.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: sizes.spacing.md,
            marginTop: sizes.spacing.lg,
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {tags.map((tag, index) => {
            const anim = getTagAnimation(index);
            return (
              <div
                key={index}
                style={{
                  padding: `${sizes.spacing.sm}px ${sizes.spacing.lg}px`,
                  backgroundColor: `${colors.backgroundElevated}80`,
                  borderRadius: sizes.radius.xl,
                  color: colors.textSecondary,
                  fontSize: sizes.body,
                  fontFamily: fonts.text,
                  border: `1px solid ${colors.backgroundSecondary}`,
                  opacity: anim.opacity,
                  transform: `translateY(${anim.y}px) scale(${anim.scale})`,
                  backdropFilter: "blur(10px)",
                }}
              >
                {tag}
              </div>
            );
          })}
        </div>
      )}

      {/* 微粒子装饰 */}
      {particles.map((p, i) => (
        <div
          key={`particle-${i}`}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            backgroundColor: colors.primaryLight ?? colors.primary,
            opacity: p.opacity,
            pointerEvents: "none",
          }}
        />
      ))}

      {/* 底部装饰 */}
      <div
        style={{
          position: "absolute",
          bottom: "10%",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          gap: 6,
          opacity: interpolate(
            frame - tagsDelay - tags.length * 10,
            [0, 20],
            [0, 1],
            {
              extrapolateLeft: "clamp",
            },
          ),
        }}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: colors.textSecondary,
              opacity: 0.4 + i * 0.2,
            }}
          />
        ))}
      </div>
    </AbsoluteFill>
  );
};
