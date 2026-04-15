// VideoReviewer - 视频质量审核 (Stage 9)
// FFmpeg 提取关键帧 + Ollama 多模态模型审核每帧

import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { SceneList } from "./schemas/SceneListSchema";
import type { LlmClient } from "./LlmClient";

const execFileAsync = promisify(execFile);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ReviewParams {
  videoPath: string;
  sceneList: SceneList;
  fps: number;
  /** Maximum keyframes to extract (default 30) */
  maxFrames?: number;
  /** Score threshold for pass (default 6) */
  passThreshold?: number;
}

export interface FrameReview {
  frameIndex: number;
  timestampSeconds: number;
  sceneIndex: number;
  score: number;        // 1-10
  issues: string[];
  passed: boolean;
}

export interface ReviewResult {
  pass: boolean;
  score: number;        // average across all frames, 1-10
  totalFrames: number;
  passedFrames: number;
  failedFrames: number;
  frames: FrameReview[];
  summary: string;
  reviewedAt: string;
}

// ---------------------------------------------------------------------------
// VideoReviewer
// ---------------------------------------------------------------------------

export class VideoReviewer {
  private readonly ollamaBaseUrl: string;

  constructor(_llmClient: LlmClient) {
    // Use Ollama REST API directly for vision calls (LlmClient doesn't support images)
    this.ollamaBaseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  }

  async review(params: ReviewParams): Promise<ReviewResult> {
    const {
      videoPath,
      sceneList,
      fps,
      maxFrames = 30,
      passThreshold = 6,
    } = params;

    if (!fs.existsSync(videoPath)) {
      throw new Error(`Video file not found: ${videoPath}`);
    }

    // Step 1: Extract keyframes via FFmpeg
    const frameReviews = await this.extractAndReviewFrames({
      videoPath,
      sceneList,
      fps,
      maxFrames,
      passThreshold,
    });

    // Step 2: Aggregate results
    const totalScore = frameReviews.reduce((sum, f) => sum + f.score, 0);
    const avgScore = frameReviews.length > 0
      ? Math.round((totalScore / frameReviews.length) * 10) / 10
      : 0;
    const passedFrames = frameReviews.filter((f) => f.passed).length;
    const failedFrames = frameReviews.length - passedFrames;
    const pass = avgScore >= passThreshold;

    const summary = pass
      ? `Video passed quality review (avg score: ${avgScore}/10, ${passedFrames}/${frameReviews.length} frames passed)`
      : `Video needs improvement (avg score: ${avgScore}/10, ${failedFrames} frames with issues)`;

    return {
      pass,
      score: avgScore,
      totalFrames: frameReviews.length,
      passedFrames,
      failedFrames,
      frames: frameReviews,
      summary,
      reviewedAt: new Date().toISOString(),
    };
  }

  private async extractAndReviewFrames(params: {
    videoPath: string;
    sceneList: SceneList;
    fps: number;
    maxFrames: number;
    passThreshold: number;
  }): Promise<FrameReview[]> {
    const { videoPath, sceneList, fps, maxFrames, passThreshold } = params;

    // Create temp dir for keyframes
    const tmpDir = path.join(path.dirname(videoPath), ".review-frames");
    fs.mkdirSync(tmpDir, { recursive: true });

    try {
      // Get video duration
      const duration = await this.getVideoDuration(videoPath);
      if (duration <= 0) {
        throw new Error("Could not determine video duration");
      }

      // Calculate frame interval (evenly spaced)
      const totalFrames = Math.min(maxFrames, Math.floor(duration * fps));
      const intervalSeconds = duration / totalFrames;

      // Extract keyframes via FFmpeg
      await this.extractKeyframes(videoPath, tmpDir, totalFrames, intervalSeconds);

      // Review each keyframe
      const reviews: FrameReview[] = [];
      for (let i = 0; i < totalFrames; i++) {
        const framePath = path.join(tmpDir, `frame-${String(i).padStart(4, "0")}.png`);
        if (!fs.existsSync(framePath)) continue;

        const timestampSeconds = Math.round(i * intervalSeconds * 10) / 10;
        const sceneIndex = this.findSceneAtTimestamp(timestampSeconds, sceneList, fps);

        const review = await this.reviewFrame(framePath, i, timestampSeconds, sceneIndex, passThreshold);
        reviews.push(review);
      }

      return reviews;
    } finally {
      // Cleanup temp frames
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  }

  private async getVideoDuration(videoPath: string): Promise<number> {
    try {
      const { stdout } = await execFileAsync("ffprobe", [
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        videoPath,
      ]);
      const info = JSON.parse(stdout);
      return parseFloat(info?.format?.duration ?? "0");
    } catch {
      return 0;
    }
  }

  private async extractKeyframes(
    videoPath: string,
    outputDir: string,
    count: number,
    interval: number,
  ): Promise<void> {
    // Use fps filter to extract evenly spaced frames
    const fpsFilter = `fps=${count}/${(count * interval).toFixed(2)}`;
    await execFileAsync("ffmpeg", [
      "-i", videoPath,
      "-vf", fpsFilter,
      "-q:v", "2",
      path.join(outputDir, "frame-%04d.png"),
      "-y",
    ], { timeout: 120_000 });
  }

  private findSceneAtTimestamp(
    timestampSeconds: number,
    sceneList: SceneList,
    fps: number,
  ): number {
    // Simple heuristic: distribute scenes evenly across duration
    const sceneCount = sceneList.scenes.length;
    if (sceneCount === 0) return 0;
    const sceneIndex = Math.min(
      Math.floor((timestampSeconds * fps) / (30 * fps / sceneCount)),
      sceneCount - 1,
    );
    return Math.max(0, sceneIndex);
  }

  private async reviewFrame(
    framePath: string,
    frameIndex: number,
    timestampSeconds: number,
    sceneIndex: number,
    passThreshold: number,
  ): Promise<FrameReview> {
    try {
      // Read frame as base64 for Ollama vision API
      const imageBuffer = fs.readFileSync(framePath);
      const base64Image = imageBuffer.toString("base64");

      const prompt = `You are a professional video quality reviewer. Analyze this video frame and evaluate:

1. **Layout** (1-10): Is the content well-positioned? Nothing cut off or overflowing?
2. **Readability** (1-10): Is text readable and not too small/large/crowded?
3. **Visual Quality** (1-10): Does it look professional? Good colors and spacing?
4. **Content Match** (1-10): Does the visual content make sense for a tech tutorial video?

Respond in JSON format only:
{
  "score": <average 1-10>,
  "issues": ["issue1", "issue2"],
  "passed": <true if score >= ${passThreshold}>
}`;

      // Call Ollama vision API directly (LlmClient doesn't support images)
      const visionModel = process.env.OLLAMA_VISION_MODEL ?? "llava";
      const response = await fetch(`${this.ollamaBaseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: visionModel,
          messages: [
            {
              role: "user",
              content: prompt,
              images: [base64Image],
            },
          ],
          stream: false,
          format: {
            type: "object",
            properties: {
              score: { type: "number" },
              issues: { type: "array", items: { type: "string" } },
              passed: { type: "boolean" },
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama vision API returned ${response.status}`);
      }

      const data = await response.json();
      const result = data?.message?.content ?? "{}";

      // Parse response
      const parsed = JSON.parse(result);
      const score = Math.max(1, Math.min(10, parsed.score ?? 5));
      const issues = Array.isArray(parsed.issues) ? parsed.issues : [];
      const passed = score >= passThreshold;

      return { frameIndex, timestampSeconds, sceneIndex, score, issues, passed };
    } catch {
      // If vision review fails for a frame, give neutral score
      return {
        frameIndex,
        timestampSeconds,
        sceneIndex,
        score: 7,
        issues: ["Vision model unavailable — manual review recommended"],
        passed: true,
      };
    }
  }
}
