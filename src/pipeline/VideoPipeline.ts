import fs from "node:fs";
import path from "node:path";
import type { ProjectConfig } from "../config";
import type { RenderProfile } from "../config/render-profiles";
import { LlmClient } from "./LlmClient";
import { ScriptGenerator } from "./ScriptGenerator";
import type { VideoScript } from "./schemas/VideoScriptSchema";
import { TtsService } from "./TtsService";
import type { TtsResult } from "./TtsService";
import { WhisperTranscriber } from "./WhisperTranscriber";
import type { WordTimestamp } from "./WhisperTranscriber";
import { ComponentSelector } from "./ComponentSelector";
import { AudioMixer } from "./AudioMixer";
import type { SceneList } from "./schemas/SceneListSchema";
import { TimelineBuilder } from "./TimelineBuilder";
import type { FrameAllocationResult, SceneConfig } from "./TimelineBuilder";
import { StyleRegistry } from "../styles/registry";
import { defaultStyleRegistry } from "../styles";

// Inject Node.js-only WAV duration reader into TimelineBuilder (browser-safe)
TimelineBuilder.readWavDurationFn = (filePath: string): number => {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 44) return 0;
  const sampleRate = buf.readUInt32LE(24);
  const channels = buf.readUInt16LE(22);
  const bitsPerSample = buf.readUInt16LE(34);
  const bytesPerSample = bitsPerSample / 8;
  if (sampleRate === 0 || channels === 0 || bytesPerSample === 0) return 0;
  let offset = 12;
  while (offset < buf.length - 8) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === "data") {
      return chunkSize / (sampleRate * channels * bytesPerSample);
    }
    offset += 8 + chunkSize;
    if (offset % 2 !== 0) offset++;
  }
  return 0;
};

// Speaker-to-voice mapping for podcast-style dual-host scripts
// 小文 (host_female): 知性女主持人 — calm, intellectual
// 路老师 (host_male): 知识渊博男专家 — deep, magnetic, authoritative
const SPEAKER_VOICE_MAP: Record<string, string> = {
  host_male: "zh-CN-YunyangNeural",   // 云扬 — 深沉磁性，专业温暖
  host_female: "zh-CN-XiaoxiaoNeural", // 晓晓 — 自然知性，沉稳温和
};

// Same professional voices for all styles — podcast hosts should sound mature
const SPEAKER_VOICE_MAP_PRO: Record<string, string> = {
  host_male: "zh-CN-YunyangNeural",   // 云扬 — 深沉磁性，专业温暖
  host_female: "zh-CN-XiaoxiaoNeural", // 晓晓 — 自然知性，沉稳温和
};

// VoxCPM2 Voice Design descriptions (text-based voice control)
const SPEAKER_VOICE_MAP_VOXCPM: Record<string, string> = {
  host_male: "deep mature male voice, magnetic and resonant, authoritative yet warm, like a knowledgeable professor",
  host_female: "elegant mature female voice, calm and intellectual, warm and reassuring, like a thoughtful journalist",
};

const SPEAKER_VOICE_MAP_VOXCPM_PRO: Record<string, string> = {
  host_male: "deep mature male voice, magnetic and resonant, authoritative yet warm, like a knowledgeable professor",
  host_female: "elegant mature female voice, calm and intellectual, warm and reassuring, like a thoughtful journalist",
};

function getSpeakerVoiceMap(style?: string, backend?: string): Record<string, string> {
  if (backend === "voxcpm") {
    return style === 'anime-cozy' ? SPEAKER_VOICE_MAP_VOXCPM : SPEAKER_VOICE_MAP_VOXCPM_PRO;
  }
  return style === 'anime-cozy' ? SPEAKER_VOICE_MAP : SPEAKER_VOICE_MAP_PRO;
}

// Regex to strip speaker prefixes (男：/女：) from narration text
// These prefixes are prompt markers for LLM output formatting only —
// they should NOT be spoken by TTS or displayed in visual components.
const SPEAKER_PREFIX_RE = /^[男女]：\s*/;

/**
 * Strip speaker prefix (男：/女：) from narration text.
 * Returns clean text safe for TTS and visual display.
 */
function stripSpeakerPrefix(text: string): string {
  return text.replace(SPEAKER_PREFIX_RE, "");
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Configuration for a single pipeline run.
 */
export interface PipelineRunConfig {
  /** The video topic (required) */
  topic: string;
  /** Style preset name (default: "apple-tech") */
  style?: string;
  /** Override project directory */
  projectDir?: string;
  /** Ignore existing artifacts and re-run all stages */
  forceRestart?: boolean;
  /** Target number of segments for script generation */
  segmentCount?: number;
  /** Render profile for multi-resolution/multi-format output */
  renderProfile?: RenderProfile;
  /** Source document content to base the script on */
  sourceContent?: string;
  /** Path to background music file (MP3/WAV) */
  bgmPath?: string;
}

/**
 * Result of a single pipeline stage.
 */
export interface StageResult {
  /** Stage name */
  name: string;
  /** Stage completion status */
  status: "skipped" | "completed" | "failed";
  /** Elapsed time in milliseconds */
  durationMs: number;
  /** Path to the primary artifact produced by this stage */
  artifactPath?: string;
}

/**
 * Result of a complete pipeline run.
 */
export interface PipelineRunResult {
  /** Project identifier (e.g. "2026-04-12-ollama-guide") */
  projectId: string;
  /** Full path to project directory */
  projectDir: string;
  /** Path to the rendered MP4 file */
  outputPath: string;
  /** Per-stage timing and status */
  stages: StageResult[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a project ID from a topic string.
 *
 * Format: YYYY-MM-DD-{slug} where slug is topic lowercased,
 * spaces to hyphens, truncated to 40 chars.
 */
export function generateProjectId(topic: string): string {
  const date = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const slug = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40)
    .replace(/-+$/, ""); // trim trailing hyphens
  return `${date}-${slug}`;
}

// ---------------------------------------------------------------------------
// Pipeline progress callback
// ---------------------------------------------------------------------------

export type ProgressCallback = (stage: number, total: number, name: string, message: string) => void;

const STAGE_NAMES = [
  "Research",           // 0 - Agent stage (check artifact only)
  "Script Generation",  // 1
  "TTS Synthesis",      // 2
  "Transcription",      // 3
  "Storyboard",         // 4 - Agent stage (check artifact only)
  "Scenes & Timeline",  // 5 - combines Component Selection + Timeline Build
  "Audio Mixing",       // 6
  "Video Render",       // 7
  "Quality Review",     // 8 - FFmpeg + Ollama vision check
] as const;

const TOTAL_STAGES = STAGE_NAMES.length;

// ---------------------------------------------------------------------------
// VideoPipeline
// ---------------------------------------------------------------------------

/**
 * Orchestrator that chains all pipeline stages into a single execution.
 *
 * Stages:
 * 1. Research (agent-produced research.md)
 * 2. Script generation (topic -> VideoScript)
 * 3. TTS synthesis (narration -> WAV files)
 * 4. Whisper transcription (WAV -> word timestamps)
 * 5. Storyboard (agent-produced storyboard.json)
 * 6. Scenes & Timeline (VideoScript -> SceneList + frame allocations)
 * 7. Audio mixing (voiceover + optional BGM -> mixed WAV)
 * 8. Remotion render (composition -> MP4, includes style resolution)
 * 9. Quality review (FFmpeg + Ollama vision check)
 *
 * Resume support: stages with existing artifacts are skipped
 * unless forceRestart is true.
 */
export class VideoPipeline {
  private readonly config: ProjectConfig;
  private readonly llmClient: LlmClient;
  private readonly scriptGenerator: ScriptGenerator;
  private readonly ttsService: TtsService;
  private readonly whisperTranscriber: WhisperTranscriber;
  private readonly componentSelector: ComponentSelector;
  private readonly audioMixer: AudioMixer;
  private readonly styleRegistry: StyleRegistry;
  private currentStyle?: string;

  constructor(
    config: ProjectConfig,
    styleRegistry?: StyleRegistry,
  ) {
    this.config = config;
    this.llmClient = new LlmClient(config.llm);
    this.scriptGenerator = new ScriptGenerator(this.llmClient, config.llm.maxRetries);
    this.ttsService = new TtsService(config.tts);
    this.whisperTranscriber = new WhisperTranscriber();
    this.componentSelector = new ComponentSelector(this.llmClient, config.llm.maxRetries);
    this.audioMixer = new AudioMixer();
    this.styleRegistry = styleRegistry ?? defaultStyleRegistry;
  }

  /**
   * Execute the full pipeline.
   *
   * Each stage is run sequentially. Existing artifacts cause the stage
   * to be skipped (unless forceRestart is true). On failure, a descriptive
   * error is thrown with partial results.
   */
  async run(
    runConfig: PipelineRunConfig,
    onProgress?: ProgressCallback,
  ): Promise<PipelineRunResult> {
    const stages: StageResult[] = [];
    const projectId = generateProjectId(runConfig.topic);
    const projectDir = runConfig.projectDir ?? path.join(this.config.pipeline.outputDir, projectId);
    this.currentStyle = runConfig.style;

    // Stage subdirectories for organized artifact storage
    const researchDir = path.join(projectDir, "01-research");
    const scriptDir = path.join(projectDir, "02-script");
    const ttsDir = path.join(projectDir, "03-tts");
    const transcribeDir = path.join(projectDir, "04-transcribe");
    const storyboardDir = path.join(projectDir, "05-storyboard");
    const scenesDir = path.join(projectDir, "06-scenes");
    const mixDir = path.join(projectDir, "07-mix");
    const renderDir = path.join(projectDir, "08-render");
    const reviewDir = path.join(projectDir, "09-review");

    // Ensure all stage directories exist
    for (const dir of [researchDir, scriptDir, ttsDir, transcribeDir, storyboardDir, scenesDir, mixDir, renderDir, reviewDir]) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const emit = (stage: number, name: string, message: string) => {
      onProgress?.(stage, TOTAL_STAGES, name, message);
    };

    try {
      // --- Stage 1: Research (Agent Stage) ---
      const researchPath = path.join(researchDir, "research.md");
      if (!runConfig.forceRestart && fs.existsSync(researchPath)) {
        stages.push({ name: STAGE_NAMES[0], status: "skipped", durationMs: 0, artifactPath: researchPath });
        emit(1, STAGE_NAMES[0], "Skipped (research.md exists)");
      } else {
        throw new Error(
          "Stage 1 (Research) requires agent-produced research.md.\n" +
          "The agent should:\n" +
          "  1. Research the topic using its LLM + web search\n" +
          "  2. Write findings to: " + researchPath + "\n" +
          "  3. Re-run the pipeline\n" +
          "Skip with --force if research is not needed."
        );
      }

      // --- Stage 2: Script Generation ---
      let script: VideoScript;
      const scriptPath = path.join(scriptDir, "script.json");

      if (!runConfig.forceRestart && fs.existsSync(scriptPath)) {
        script = JSON.parse(fs.readFileSync(scriptPath, "utf-8"));
        stages.push({ name: STAGE_NAMES[1], status: "skipped", durationMs: 0, artifactPath: scriptPath });
        emit(2, STAGE_NAMES[1], "Skipped (script.json exists)");
      } else {
        const start = Date.now();
        emit(2, STAGE_NAMES[1], "Generating script...");
        script = await this.scriptGenerator.generate(runConfig.topic, {
          targetSegmentCount: runConfig.segmentCount,
          sourceContent: runConfig.sourceContent,
        });
        fs.writeFileSync(scriptPath, JSON.stringify(script, null, 2), "utf-8");
        stages.push({
          name: STAGE_NAMES[1],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: scriptPath,
        });
        emit(2, STAGE_NAMES[1], `Done (${script.segments.length} segments)`);
      }

      // --- Stage 3: TTS Synthesis ---
      const timingPath = path.join(ttsDir, "timing.json");
      let audioTimings: Array<{ segmentIndex: number; audioPath: string; durationSeconds: number }>;

      if (!runConfig.forceRestart && fs.existsSync(timingPath)) {
        audioTimings = JSON.parse(fs.readFileSync(timingPath, "utf-8"));
        stages.push({ name: STAGE_NAMES[2], status: "skipped", durationMs: 0, artifactPath: timingPath });
        emit(3, STAGE_NAMES[2], "Skipped (timing.json exists)");
      } else {
        const start = Date.now();
        emit(3, STAGE_NAMES[2], `Synthesizing ${script.segments.length} segments...`);
        audioTimings = [];

        for (let i = 0; i < script.segments.length; i++) {
          const segment = script.segments[i];
          const wavPath = path.join(ttsDir, `segment-${i}.wav`);

          if (!runConfig.forceRestart && fs.existsSync(wavPath)) {
            // Individual segment skip within TTS stage
            const existingTiming = audioTimings.find((t) => t.segmentIndex === i);
            if (!existingTiming) {
              audioTimings.push({
                segmentIndex: i,
                audioPath: wavPath,
                durationSeconds: segment.durationHint,
              });
            }
            continue;
          }

          const voiceMap = getSpeakerVoiceMap(this.currentStyle, this.config.tts.backend);
          const voice = segment.speaker
            ? voiceMap[segment.speaker]
            : undefined;
          // Strip speaker prefix so TTS doesn't read "男：" / "女：" literally
          const cleanNarration = stripSpeakerPrefix(segment.narration);
          // For VoxCPM2, pass voice as control description; for others, pass as voice ID
          const isVoxCPM = this.config.tts.backend === "voxcpm";
          const result: TtsResult = await this.ttsService.synthesize(cleanNarration, {
            outputPath: wavPath,
            ...(voice ? (isVoxCPM ? { control: voice } : { voice }) : {}),
          });
          audioTimings.push({
            segmentIndex: i,
            audioPath: result.audioPath,
            durationSeconds: result.durationSeconds,
          });
        }

        fs.writeFileSync(timingPath, JSON.stringify(audioTimings, null, 2), "utf-8");
        stages.push({
          name: STAGE_NAMES[2],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: timingPath,
        });
        emit(3, STAGE_NAMES[2], `Done (${audioTimings.length} segments)`);
      }

      // --- Stage 4: Transcription ---
      const wordsDir = path.join(transcribeDir, "words");
      let subtitleData: WordTimestamp[][] = [];

      if (!runConfig.forceRestart && fs.existsSync(wordsDir) && fs.readdirSync(wordsDir).length >= script.segments.length) {
        // Load existing word files
        for (let i = 0; i < script.segments.length; i++) {
          const wordsPath = path.join(wordsDir, `segment-${i}-words.json`);
          if (fs.existsSync(wordsPath)) {
            subtitleData.push(JSON.parse(fs.readFileSync(wordsPath, "utf-8")));
          } else {
            subtitleData.push([]);
          }
        }
        stages.push({ name: STAGE_NAMES[3], status: "skipped", durationMs: 0, artifactPath: wordsDir });
        emit(4, STAGE_NAMES[3], "Skipped (words/ directory exists)");
      } else {
        const start = Date.now();
        emit(4, STAGE_NAMES[3], `Transcribing ${audioTimings.length} segments...`);
        fs.mkdirSync(wordsDir, { recursive: true });
        subtitleData = [];

        for (let i = 0; i < audioTimings.length; i++) {
          const timing = audioTimings[i];
          const wordsPath = path.join(wordsDir, `segment-${i}-words.json`);

          if (!runConfig.forceRestart && fs.existsSync(wordsPath)) {
            subtitleData.push(JSON.parse(fs.readFileSync(wordsPath, "utf-8")));
            continue;
          }

          const words = await this.whisperTranscriber.transcribe(timing.audioPath, {
            fps: this.config.render.fps,
          });
          fs.writeFileSync(wordsPath, JSON.stringify(words, null, 2), "utf-8");
          subtitleData.push(words);
        }

        stages.push({
          name: STAGE_NAMES[3],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: wordsDir,
        });
        emit(4, STAGE_NAMES[3], `Done (${subtitleData.length} segments)`);
      }

      // --- Stage 5: Storyboard (Agent Stage) ---
      const storyboardPath = path.join(storyboardDir, "storyboard.json");
      if (!runConfig.forceRestart && fs.existsSync(storyboardPath)) {
        stages.push({ name: STAGE_NAMES[4], status: "skipped", durationMs: 0, artifactPath: storyboardPath });
        emit(5, STAGE_NAMES[4], "Skipped (storyboard.json exists)");
      } else {
        throw new Error(
          "Stage 5 (Storyboard) requires agent-produced storyboard.json.\n" +
          "The agent should:\n" +
          "  1. Draw ASCII frame drafts for ALL segments (see skills/contentflow-storyboard.md)\n" +
          "  2. Self-review against the checklist\n" +
          "  3. Adjust until all frames pass\n" +
          "  4. Write final storyboard to: " + storyboardPath + "\n" +
          "  5. Re-run the pipeline"
        );
      }

      // --- Stage 6: Scenes & Timeline ---
      let sceneList: SceneList;
      let frameAllocations: FrameAllocationResult;
      const scenesPath = path.join(scenesDir, "scenes.json");
      const timelinePath = path.join(scenesDir, "timeline.json");
      const bothExist = fs.existsSync(scenesPath) && fs.existsSync(timelinePath);

      if (!runConfig.forceRestart && bothExist) {
        sceneList = JSON.parse(fs.readFileSync(scenesPath, "utf-8"));
        frameAllocations = JSON.parse(fs.readFileSync(timelinePath, "utf-8"));
        stages.push({ name: STAGE_NAMES[5], status: "skipped", durationMs: 0, artifactPath: scenesPath });
        emit(6, STAGE_NAMES[5], "Skipped (scenes.json + timeline.json exist)");
      } else {
        const start = Date.now();
        emit(6, STAGE_NAMES[5], "Selecting components & building timeline...");

        // --- Component Selection ---
        if (!runConfig.forceRestart && fs.existsSync(scenesPath)) {
          sceneList = JSON.parse(fs.readFileSync(scenesPath, "utf-8"));
        } else {
          // Strip speaker prefixes from narration before passing to ComponentSelector
          // so visual props (titles, text, code) don't contain 男：/女：
          const cleanScript: VideoScript = {
            ...script,
            segments: script.segments.map((seg) => ({
              ...seg,
              narration: stripSpeakerPrefix(seg.narration),
            })),
          };
          sceneList = await this.componentSelector.select(cleanScript);

          // Fix scene 0: ensure HeroTitle uses the script title, not narration text
          if (sceneList.scenes.length > 0 && sceneList.scenes[0].componentName === "HeroTitle") {
            const firstScene = sceneList.scenes[0];
            const topic = cleanScript.title || runConfig.topic;
            if (!firstScene.props || firstScene.props.title !== topic) {
              firstScene.props = {
                title: topic,
                subtitle: cleanScript.topic || topic,
                tags: firstScene.props?.tags || [],
              };
            }
          }

          fs.writeFileSync(scenesPath, JSON.stringify(sceneList, null, 2), "utf-8");
        }

        // --- Timeline Build ---
        if (!runConfig.forceRestart && fs.existsSync(timelinePath)) {
          frameAllocations = JSON.parse(fs.readFileSync(timelinePath, "utf-8"));
        } else {
          // Build SceneConfig[] from raw TTS audio timings (not mixed — mixing happens later)
          const sceneConfigs: SceneConfig[] = script.segments.map((segment, i) => {
            const timing = audioTimings.find((t) => t.segmentIndex === i);
            return {
              id: String(i),
              audioPath: timing?.audioPath ? path.resolve(timing.audioPath) : null,
              durationSeconds: timing?.durationSeconds,
              minDuration: Math.max(0.5, segment.durationHint * 0.5),
              maxDuration: Math.max(1, segment.durationHint * 2),
            };
          });

          frameAllocations = await TimelineBuilder.build(
            sceneConfigs,
            this.config.render.fps,
            15, // transition duration in frames
          );

          fs.writeFileSync(timelinePath, JSON.stringify(frameAllocations, null, 2), "utf-8");
        }

        stages.push({
          name: STAGE_NAMES[5],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: scenesPath,
        });
        emit(6, STAGE_NAMES[5], `Done (${sceneList.scenes.length} scenes, ${frameAllocations.totalFrames} frames)`);
      }

      // --- Stage 7: Audio Mixing ---
      const mixedJsonPath = path.join(mixDir, "mixed.json");
      let mixedAudioTimings: Array<{ segmentIndex: number; audioPath: string; durationSeconds: number }>;

      if (!runConfig.forceRestart && fs.existsSync(mixedJsonPath)) {
        mixedAudioTimings = JSON.parse(fs.readFileSync(mixedJsonPath, "utf-8"));
        stages.push({ name: STAGE_NAMES[6], status: "skipped", durationMs: 0, artifactPath: mixedJsonPath });
        emit(7, STAGE_NAMES[6], "Skipped (mixed.json exists)");
      } else {
        const start = Date.now();
        emit(7, STAGE_NAMES[6], `Mixing ${audioTimings.length} segments...`);
        mixedAudioTimings = [];

        for (const timing of audioTimings) {
          const mixResult = await this.audioMixer.mix({
            voiceoverPath: timing.audioPath,
            outputPath: path.join(mixDir, `mixed-segment-${timing.segmentIndex}.wav`),
            bgmPath: runConfig.bgmPath,
            fadeInDuration: 0.3,
            fadeOutDuration: 0.3,
          });
          mixedAudioTimings.push({
            segmentIndex: timing.segmentIndex,
            audioPath: mixResult.outputPath,
            durationSeconds: mixResult.durationSeconds,
          });
        }

        fs.writeFileSync(mixedJsonPath, JSON.stringify(mixedAudioTimings, null, 2), "utf-8");
        stages.push({
          name: STAGE_NAMES[6],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: mixedJsonPath,
        });
        emit(7, STAGE_NAMES[6], `Done (${mixedAudioTimings.length} segments mixed)`);
      }

      // --- Stage 8: Video Render ---
      // Style resolution (in-memory, merged into render stage)
      const styleName = runConfig.style ?? "apple-tech";
      const preset = this.styleRegistry.resolve(styleName);
      const styleTokens = preset.tokens;

      // Determine output path extension based on render profile format
      const outputFormat = runConfig.renderProfile?.format ?? "mp4";
      const outputFileName = `video.${outputFormat}`;
      const outputPath = path.join(renderDir, outputFileName);

      if (!runConfig.forceRestart && fs.existsSync(outputPath)) {
        stages.push({ name: STAGE_NAMES[7], status: "skipped", durationMs: 0, artifactPath: outputPath });
        emit(8, STAGE_NAMES[7], "Skipped (video.mp4 exists)");
      } else {
        const start = Date.now();
        emit(8, STAGE_NAMES[7], `Rendering video (style: ${preset.displayName})...`);

        // Build audio paths relative to public/ for staticFile() — use mixed audio paths
        const audioPathsForComposition = mixedAudioTimings.map((t) => {
          const absPath = path.resolve(t.audioPath);
          const publicDir = path.resolve("public");
          if (absPath.startsWith(publicDir)) {
            return path.relative(publicDir, absPath);
          }
          // Copy audio files to public directory so Remotion can access them
          const publicAudioDir = path.join(publicDir, "assets", "audio", projectId);
          fs.mkdirSync(publicAudioDir, { recursive: true });
          const destPath = path.join(publicAudioDir, path.basename(t.audioPath));
          // Only copy if source exists (skip in test/mock scenarios)
          if (fs.existsSync(absPath)) {
            fs.copyFileSync(absPath, destPath);
          }
          return path.relative(publicDir, destPath);
        });

        await this.renderVideo({
          sceneList,
          videoScript: script,
          frameAllocations,
          subtitleData,
          audioPaths: audioPathsForComposition,
          styleTokens,
          outputPath,
          renderProfile: runConfig.renderProfile,
        });

        stages.push({
          name: STAGE_NAMES[7],
          status: "completed",
          durationMs: Date.now() - start,
          artifactPath: outputPath,
        });
        emit(8, STAGE_NAMES[7], `Done -> ${outputPath}`);
      }

      // --- Stage 9: Quality Review ---
      const reviewPath = path.join(reviewDir, "review.json");

      if (!runConfig.forceRestart && fs.existsSync(reviewPath)) {
        stages.push({ name: STAGE_NAMES[8], status: "skipped", durationMs: 0, artifactPath: reviewPath });
        emit(9, STAGE_NAMES[8], "Skipped (review.json exists)");
      } else {
        const start = Date.now();
        emit(9, STAGE_NAMES[8], "Reviewing video quality...");

        try {
          // Dynamically import to avoid bundling
          const { VideoReviewer } = await import("./VideoReviewer");
          const reviewer = new VideoReviewer(this.llmClient);
          const reviewResult = await reviewer.review({
            videoPath: outputPath,
            sceneList,
            fps: this.config.render.fps,
          });

          fs.writeFileSync(reviewPath, JSON.stringify(reviewResult, null, 2), "utf-8");
          stages.push({
            name: STAGE_NAMES[8],
            status: "completed",
            durationMs: Date.now() - start,
            artifactPath: reviewPath,
          });

          if (reviewResult.pass) {
            emit(9, STAGE_NAMES[8], `Passed (score: ${reviewResult.score}/10)`);
          } else {
            emit(9, STAGE_NAMES[8], `Needs improvement (score: ${reviewResult.score}/10)`);
          }
        } catch (reviewError) {
          // Graceful degradation: if review fails (e.g., no vision model), skip it
          const msg = reviewError instanceof Error ? reviewError.message : "Unknown error";
          stages.push({
            name: STAGE_NAMES[8],
            status: "skipped",
            durationMs: 0,
          });
          emit(9, STAGE_NAMES[8], `Skipped (${msg})`);
        }
      }

      return {
        projectId,
        projectDir,
        outputPath,
        stages,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown error";
      const failedStage = STAGE_NAMES[stages.length] ?? "Unknown";
      throw new Error(
        `Pipeline failed at stage "${failedStage}": ${message}`,
      );
    }
  }

  /**
   * Render the DynamicVideo composition using @remotion/bundler + @remotion/renderer.
   *
   * Supports multi-format output via RenderProfile:
   * - MP4: h264/h265 via renderMedia
   * - WebM: vp8/vp9 via renderMedia
   * - GIF: render frames then convert with FFmpeg
   *
   * When no profile is provided, falls back to this.config.render defaults.
   */
  private async renderVideo(params: {
    sceneList: SceneList;
    videoScript: VideoScript;
    frameAllocations: FrameAllocationResult;
    subtitleData: WordTimestamp[][];
    audioPaths: string[];
    styleTokens: import("../styles/registry").StyleTokens;
    outputPath: string;
    renderProfile?: RenderProfile;
  }): Promise<void> {
    // Dynamic imports to avoid bundling these in the Remotion composition
    const { bundle } = await import("@remotion/bundler");
    const { renderMedia } = await import("@remotion/renderer");

    const profile = params.renderProfile;
    const width = profile?.width ?? this.config.render.width;
    const height = profile?.height ?? this.config.render.height;
    const fps = profile?.fps ?? this.config.render.fps;
    const codec = profile?.codec ?? this.config.render.codec;

    // Bundle the Remotion entry point
    const bundleLocation = await bundle({
      entryPoint: path.resolve("src/index.ts"),
    });

    // Prepare inputProps for the DynamicVideo composition
    const inputProps = {
      sceneList: params.sceneList,
      videoScript: params.videoScript,
      frameAllocations: params.frameAllocations,
      subtitleData: params.subtitleData,
      audioPaths: params.audioPaths,
      styleTokens: params.styleTokens,
      styleName: this.currentStyle,
    };

    // GIF export: render as image sequence, then convert with FFmpeg
    if (profile?.format === "gif") {
      await this.renderGif({
        bundleLocation,
        inputProps,
        width,
        height,
        fps,
        outputPath: params.outputPath,
        totalFrames: params.frameAllocations.totalFrames,
      });
      return;
    }

    // Standard render (MP4 / WebM)
    await renderMedia({
      composition: {
        id: "DynamicVideo",
        durationInFrames: params.frameAllocations.totalFrames,
        fps,
        width,
        height,
        defaultProps: inputProps,
        props: inputProps,
        defaultCodec: null,
        defaultOutName: null,
        defaultVideoImageFormat: null,
        defaultPixelFormat: null,
        defaultProResProfile: null,
        defaultSampleRate: null,
      },
      serveUrl: bundleLocation,
      codec,
      outputLocation: params.outputPath,
      inputProps,
      onProgress: () => {
        // Progress is reported internally; could add callback later
      },
    });
  }

  /**
   * Render GIF output via image sequence + FFmpeg conversion.
   *
   * 1. Render frames as PNG image sequence via renderFrames
   * 2. Convert the frame sequence to GIF using FFmpeg with
   *    configurable fps (default 15) and quality (quantizer 20)
   *
   * Uses execFile with argument array (not shell) for security.
   */
  private async renderGif(params: {
    bundleLocation: string;
    inputProps: Record<string, unknown>;
    width: number;
    height: number;
    fps: number;
    outputPath: string;
    totalFrames: number;
  }): Promise<void> {
    const { renderStill } = await import("@remotion/renderer");
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const execFileAsync = promisify(execFile);

    // Use a temp directory for the image sequence
    const framesDir = path.join(path.dirname(params.outputPath), ".gif-frames");
    fs.mkdirSync(framesDir, { recursive: true });

    try {
      // Render each frame as PNG
      // Note: For production, renderFrames would be more efficient,
      // but it requires stitchFramesToVideo which doesn't support GIF natively.
      // Using renderStill per frame is the supported approach for GIF output.
      const gifFps = Math.min(params.fps, 15); // Cap GIF at 15fps for file size
      const frameStep = Math.max(1, Math.round(params.fps / gifFps));

      for (let frame = 0; frame < params.totalFrames; frame += frameStep) {
        await renderStill({
          composition: {
            id: "DynamicVideo",
            durationInFrames: params.totalFrames,
            fps: params.fps,
            width: params.width,
            height: params.height,
            defaultProps: {},
            props: params.inputProps ?? {},
            defaultCodec: null,
            defaultOutName: null,
            defaultVideoImageFormat: null,
            defaultPixelFormat: null,
            defaultProResProfile: null,
            defaultSampleRate: null,
          },
          serveUrl: params.bundleLocation,
          frame,
          output: path.join(framesDir, `frame-${String(frame).padStart(6, "0")}.png`),
          inputProps: params.inputProps,
        });
      }

      // Use path.resolve to ensure clean absolute paths (T-07-02 mitigation)
      const resolvedOutput = path.resolve(params.outputPath);
      const framePattern = path.resolve(framesDir, "frame-%06d.png");

      // Use execFile with argument array (NOT shell string) for security
      await execFileAsync("ffmpeg", [
        "-y",
        "-framerate", String(gifFps),
        "-i", framePattern,
        "-vf", `fps=${gifFps},scale=${params.width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`,
        "-loop", "0",
        resolvedOutput,
      ]);
    } finally {
      // Clean up temp frames directory
      fs.rmSync(framesDir, { recursive: true, force: true });
    }
  }
}
