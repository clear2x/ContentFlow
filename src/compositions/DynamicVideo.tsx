import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
} from 'remotion';
import { TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import { flip } from '@remotion/transitions/flip';
import { iris } from '@remotion/transitions/iris';
import { clockWipe } from '@remotion/transitions/clock-wipe';
import { linearTiming } from '@remotion/transitions';

import { SceneRenderer } from './SceneRenderer';
import { StyleContext, buildStyleContextValue } from './SceneRenderer';
import type { StyleTokens, StyleContextValue } from './SceneRenderer';
import { SubtitleOverlay, SpeakerIndicator } from '../components/new';
import type { SubtitleWord } from '../components/new';

import type { SceneList } from '../pipeline/schemas/SceneListSchema';
import type { VideoScript } from '../pipeline/schemas/VideoScriptSchema';
import type { FrameAllocationResult } from '../pipeline/TimelineBuilder';

// ---------------------------------------------------------------------------
// Transition duration (frames) — 0.5s at 30fps
// ---------------------------------------------------------------------------
const TRANSITION_DURATION_IN_FRAMES = 15;

// ---------------------------------------------------------------------------
// Transition type mapping
// ---------------------------------------------------------------------------

type TransitionPresentation = ReturnType<
  typeof fade | typeof slide | typeof wipe | typeof flip | typeof iris | typeof clockWipe
>;

/**
 * Map a transition type string from SceneList schema to a Remotion transition presentation.
 *
 * Supported types: "fade", "slide", "wipe", "curtain" (mapped to flip), "zoom" (mapped to iris).
 * Falls back to fade for unknown types.
 */
function getTransitionPresentation(
  transitionType?: string,
): TransitionPresentation {
  const dims = { width: 1920, height: 1080 };
  switch (transitionType) {
    case 'slide':
      return slide();
    case 'wipe':
      return wipe();
    case 'curtain':
      // No direct "curtain" in @remotion/transitions; flip is closest
      return flip();
    case 'zoom':
      // No direct "zoom" in @remotion/transitions; iris provides radial reveal
      return iris(dims);
    case 'fade':
    default:
      return fade();
  }
}

// ---------------------------------------------------------------------------
// DynamicVideo props
// ---------------------------------------------------------------------------

export interface DynamicVideoProps {
  /** Scene list from ComponentSelector (validated by SceneListSchema) */
  sceneList: SceneList;
  /** Video script from ScriptGenerator */
  videoScript: VideoScript;
  /** Frame allocations from TimelineBuilder */
  frameAllocations: FrameAllocationResult;
  /** Per-scene word timestamps from WhisperTranscriber */
  subtitleData: SubtitleWord[][];
  /** Per-scene audio file paths (relative to public/, compatible with staticFile()) */
  audioPaths: string[];
  /** Optional style token overrides from StyleRegistry (Plan 01) */
  styleTokens?: StyleTokens;
}

// ---------------------------------------------------------------------------
// DynamicVideo composition
// ---------------------------------------------------------------------------

/**
 * Full video composition that renders a SceneList as a playable Remotion video.
 *
 * Bridges pipeline JSON output (SceneList, audio timing, style tokens)
 * to actual Remotion React components via TransitionSeries.
 *
 * Structure per scene:
 * 1. TransitionSeries.Sequence with durationInFrames from frameAllocations
 * 2. SceneRenderer resolves component name and renders with props
 * 3. SubtitleOverlay renders word-level timestamps over each scene
 * 4. Audio component plays per-scene voiceover synced to scene timing
 * 5. TransitionSeries.Transition between scenes (fade default, 15 frames)
 */
export const DynamicVideo: React.FC<DynamicVideoProps> = ({
  sceneList,
  videoScript,
  frameAllocations,
  subtitleData,
  audioPaths,
  styleTokens,
}) => {
  // Build resolved style context value (memoized for render performance)
  const styleContextValue: StyleContextValue = useMemo(
    () => buildStyleContextValue(styleTokens),
    [styleTokens],
  );

  // Build TransitionSeries children from scene list
  const transitionSeriesChildren = useMemo(() => {
    const elements: React.ReactElement[] = [];

    for (let i = 0; i < sceneList.scenes.length; i++) {
      const scene = sceneList.scenes[i];
      const allocation = frameAllocations.scenes[i];
      const subtitles = subtitleData[i] ?? [];
      const audioPath = audioPaths[i];

      // Guard: skip if no allocation (shouldn't happen with valid data)
      if (!allocation) continue;

      // Transition before this scene (skip for the first scene)
      if (i > 0) {
        elements.push(
          <TransitionSeries.Transition
            key={`transition-${i}`}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any -- TransitionPresentation type mismatch between return type and JSX prop
            presentation={getTransitionPresentation(scene.transition) as any}
            timing={linearTiming({
              durationInFrames: TRANSITION_DURATION_IN_FRAMES,
            })}
          />,
        );
      }

      // Scene sequence with content + subtitle overlay + audio
      elements.push(
        <TransitionSeries.Sequence
          key={`scene-${i}`}
          durationInFrames={allocation.durationInFrames}
        >
          <AbsoluteFill>
            {/* Scene content rendered by resolved component */}
            <SceneRenderer
              componentName={scene.componentName}
              componentProps={scene.props}
            />

            {/* Subtitle overlay with word-level timestamps */}
            {subtitles.length > 0 && (
              <SubtitleOverlay
                captions={subtitles}
                mode="standard"
              />
            )}

            {/* Speaker indicator for podcast segments */}
            {videoScript.segments[i]?.speaker && videoScript.speakers && (
              <div style={{ position: 'absolute', bottom: 100, left: 40 }}>
                <SpeakerIndicator
                  speaker={videoScript.segments[i].speaker}
                  speakerName={
                    videoScript.segments[i].speaker === 'host_male'
                      ? videoScript.speakers.male
                      : videoScript.speakers.female
                  }
                />
              </div>
            )}

            {/* Per-scene audio synced to scene timing */}
            {audioPath && (
              <Audio src={staticFile(audioPath)} />
            )}
          </AbsoluteFill>
        </TransitionSeries.Sequence>,
      );
    }

    return elements;
  }, [sceneList, videoScript, frameAllocations, subtitleData, audioPaths]);

  return (
    <StyleContext.Provider value={styleContextValue}>
      <AbsoluteFill style={{ backgroundColor: styleContextValue.colors.background }}>
        <TransitionSeries>
          {transitionSeriesChildren}
        </TransitionSeries>
      </AbsoluteFill>
    </StyleContext.Provider>
  );
};
