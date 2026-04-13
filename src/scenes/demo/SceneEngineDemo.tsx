import React from "react";
import { Composition } from "remotion";
import { TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { linearTiming } from "@remotion/transitions";
import { TimelineBuilder } from "../../pipeline/TimelineBuilder";
import type {
  SceneConfig,
  FrameAllocationResult,
} from "../../pipeline/TimelineBuilder";
import { HeroScene } from "./scenes/HeroScene";
import { FeaturesScene } from "./scenes/FeaturesScene";
import { MetricsScene } from "./scenes/MetricsScene";

const TRANSITION_DURATION_IN_FRAMES = 30;
const FPS = 30;

const HERO_CONTENT = {
  title: "CreatorOS",
  subtitle: "AI 视频生产系统",
  tags: ["Remotion 驱动", "一键生成", "专业级视频"],
};

const FEATURES_CONTENT = [
  {
    icon: "zap",
    title: "极速响应",
    description: "本地 LLM 驱动脚本生成，毫秒级响应，无需等待云端处理",
  },
  {
    icon: "bot",
    title: "智能编排",
    description: "AI 自动分析内容结构，智能分配场景时长与转场效果",
  },
  {
    icon: "code",
    title: "代码可控",
    description: "完全基于 Remotion 组件系统，版本可控，可复用，可扩展",
  },
];

const METRICS_CONTENT = [
  { value: 50, suffix: "+", label: "场景组件" },
  { value: 12, label: "动画预设" },
  { value: 60, suffix: "fps", label: "渲染帧率" },
];

const DEFAULT_SCENE_CONFIGS: SceneConfig[] = [
  {
    id: "hero",
    audioPath: "demo/audio/silent-2s.wav",
    minDuration: 3,
    maxDuration: 10,
  },
  { id: "features", audioPath: null, minDuration: 4, maxDuration: 15 },
  { id: "metrics", audioPath: null, minDuration: 3, maxDuration: 5 },
];

interface SceneEngineDemoProps {
  sceneConfigs: SceneConfig[];
  frameAllocations?: FrameAllocationResult;
}

function buildFallbackAllocations(
  configs: SceneConfig[],
): FrameAllocationResult {
  const scenes = configs.map((c) => ({
    id: c.id,
    durationInFrames: Math.ceil(c.minDuration * FPS),
    audioDurationSeconds: null as number | null,
  }));
  const rawTotal = scenes.reduce((sum, s) => sum + s.durationInFrames, 0);
  const overlap =
    scenes.length > 1 ? (scenes.length - 1) * TRANSITION_DURATION_IN_FRAMES : 0;
  const totalFrames = Math.max(1, rawTotal - overlap);
  return {
    scenes,
    totalFrames,
    totalDurationSeconds: totalFrames / FPS,
  };
}

const SceneEngineDemo: React.FC<SceneEngineDemoProps> = ({
  sceneConfigs,
  frameAllocations,
}) => {
  const allocations =
    frameAllocations ?? buildFallbackAllocations(sceneConfigs);
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence
        durationInFrames={allocations.scenes[0]?.durationInFrames ?? 90}
      >
        <HeroScene
          title={HERO_CONTENT.title}
          subtitle={HERO_CONTENT.subtitle}
          tags={HERO_CONTENT.tags}
        />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({
          durationInFrames: TRANSITION_DURATION_IN_FRAMES,
        })}
      />

      <TransitionSeries.Sequence
        durationInFrames={allocations.scenes[1]?.durationInFrames ?? 120}
      >
        <FeaturesScene features={FEATURES_CONTENT} columns={3} />
      </TransitionSeries.Sequence>

      <TransitionSeries.Transition
        presentation={fade()}
        timing={linearTiming({
          durationInFrames: TRANSITION_DURATION_IN_FRAMES,
        })}
      />

      <TransitionSeries.Sequence
        durationInFrames={allocations.scenes[2]?.durationInFrames ?? 90}
      >
        <MetricsScene metrics={METRICS_CONTENT} />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};

export const SceneEngineComposition: React.FC = () => {
  return (
    <Composition
      id="SceneEngineDemo"
      component={
        SceneEngineDemo as unknown as React.FC<Record<string, unknown>>
      }
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={{
        sceneConfigs: DEFAULT_SCENE_CONFIGS,
      }}
      calculateMetadata={async ({ props }) => {
        const sceneConfigs = props.sceneConfigs as SceneConfig[];
        const frameAllocations = await TimelineBuilder.build(
          sceneConfigs,
          FPS,
          TRANSITION_DURATION_IN_FRAMES,
        );
        return {
          durationInFrames: frameAllocations.totalFrames,
          props: {
            sceneConfigs,
            frameAllocations,
          },
        };
      }}
    />
  );
};
