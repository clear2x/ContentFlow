# Domain Pitfalls: CreatorOS (Remotion-based AI Video Production)

**Domain:** AI video production system built on Remotion 4.x + React + TypeScript
**Researched:** 2026-04-11
**Confidence:** HIGH (verified against Remotion official docs, GitHub issues, and codebase audit)

---

## Critical Pitfalls

Mistakes that cause rewrites, broken renders, or project failure.

---

### Pitfall 1: CSS Animations and Time-Based Logic in Remotion

**What goes wrong:** Using CSS `transition`, `@keyframes`, `animation`, Tailwind animation classes, `setTimeout`, `setInterval`, `Date.now()`, or `requestAnimationFrame` inside Remotion components. These work in the Studio preview but produce flickering, inconsistency, or wrong timing in the final rendered video.

**Why it happens:** Remotion renders frames out of order across multiple browser tabs for parallelism. Frame 50 may render before frame 10. CSS animations are time-based (they measure wall-clock time since page load), so frame 50 in tab A will show a different animation state than frame 50 in tab B. The same applies to any `Date.now()` or `setTimeout` calls.

**Consequences:** Flickering video, non-deterministic renders, animations that look correct in preview but break in production. This is the single most common mistake reported by new Remotion users.

**Prevention:**
- All animation values MUST derive from `useCurrentFrame()` and `useVideoConfig().fps`
- Use `spring()` and `interpolate()` from Remotion for all motion
- Use the `Random` helper from Remotion if you need deterministic randomness
- Never use CSS `transition`, `animation`, or Tailwind `animate-*` classes
- Never use `setTimeout`, `setInterval`, or `Date.now()` for animation timing
- Audit every component: "If I call this component with frame=30 twice, does it produce the same visual?"

**Detection:** Video looks perfect in Studio preview but flickers or has inconsistent animation when rendered with `npx remotion render`.

**Phase:** Must be enforced from Phase 1 (project restructuring). Add a lint rule or code review checklist that flags any CSS animation property or `setTimeout`/`setInterval` in component files.

**Source:** [Remotion Flickering Docs](https://www.remotion.dev/docs/flickering) (HIGH confidence), [LinkedIn discussion](https://www.linkedin.com/posts/matthew-mcgillivray-68295a55_a-common-question-when-first-learning-about-activity-7336011344543920130-rQeD) (HIGH confidence)

---

### Pitfall 2: Asset Loading Without delayRender (Blank Frames)

**What goes wrong:** Images, fonts, data, or audio that load asynchronously appear blank or show a loading state in random frames during render. The renderer takes a screenshot of the current DOM state, and if an asset has not finished loading, it captures an incomplete frame.

**Why it happens:** Remotion does not know an asset is loading unless you explicitly tell it. Unlike a normal React app where the user waits for content to appear, Remotion captures frames instantly.

**Consequences:** Blank images, missing text (fonts not loaded), broken data visualizations, empty CodeTerminal renders. Intermittent and frame-dependent -- different renders may fail on different frames.

**Prevention:**
- Always use Remotion's built-in media components: `<Img>`, `<Audio>`, `<Video>`, `<OffthreadVideo>`, `<Gif>`
- For custom data loading: use `delayRender()` in `useState`, load in `useEffect`, call `continueRender()` on completion
- For fonts: use `@remotion/google-fonts` or load via `staticFile()` with `delayRender()`
- For JSON/data files: use `fetch(staticFile('data.json'))` with the `delayRender()` pattern
- Never use `background-image` or `mask-image` CSS properties (they load silently without blocking render)

**Detection:** Render with `--log=verbose` and look for frames with "cache pruning" messages or unusually fast render times (indicating incomplete frame evaluation).

**Phase:** Phase 1 for the core pattern, Phase 2 for font loading specifically.

**Source:** [Remotion Flickering Docs - Asset Loading](https://www.remotion.dev/docs/flickering) (HIGH confidence)

---

### Pitfall 3: Hardcoded Composition Duration vs Audio-Driven Duration

**What goes wrong:** The composition `durationInFrames` is hardcoded (as seen in the current codebase: `durationInFrames={4 * FPS}`), but the actual content -- especially TTS-generated audio -- has a variable duration. This causes either (a) the video cuts off before the audio finishes, or (b) the video has dead air after the content ends.

**Why it happens:** The current codebase uses `4 * FPS`, `8 * FPS`, `10 * FPS` etc. as fixed values. When TTS audio is introduced, each narration segment will have a different length. Hardcoded durations cannot adapt.

**Consequences:** Audio-video desync, content cut short, awkward pauses. As the template library grows, maintaining correct durations manually becomes impossible.

**Prevention:**
- Use `calculateMetadata()` on `<Composition>` to dynamically set `durationInFrames` based on audio duration
- Use `getAudioDurationInSeconds()` from `@remotion/media-utils` to get the actual TTS audio length
- Convert seconds to frames: `Math.ceil(durationSeconds * fps)`
- Add buffer frames (15-30) for transitions and padding
- Build a `SceneTimingCalculator` utility that takes an array of audio files and outputs the correct `<Series>` timing

**Detection:** After rendering, check if the video ends exactly when the audio ends, or if there are silent trailing frames.

**Phase:** Phase 2 (TTS integration). This is a prerequisite for any audio-driven video generation.

**Source:** [Remotion Dynamic Metadata](https://www.remotion.dev/docs/dynamic-metadata) (HIGH confidence), [Remotion Align Duration Snippet](https://www.remotion.dev/docs/miscellaneous/snippets/align-duration) (HIGH confidence)

---

### Pitfall 4: Spring Animation Duration Mismatch (Cut-off Animations)

**What goes wrong:** A `spring()` animation has not settled by the time the `<Sequence>` or `<Composition>` ends, causing the animation to be abruptly cut off. Springs have no fixed duration -- they settle based on their `damping`, `stiffness`, and `mass` parameters.

**Why it happens:** Developers estimate how many frames a spring animation needs rather than measuring it. The `bouncy` preset (`damping: 15, stiffness: 120`) may take 60+ frames to fully settle, but the sequence is only 40 frames long.

**Consequences:** Jerky endings, animations that feel incomplete, unprofessional visual quality. Hard to notice in preview because the viewer may not watch to the exact end.

**Prevention:**
- Use `measureSpring()` from Remotion to calculate the exact frame count needed for a spring to settle
- Always ensure `durationInFrames` for a sequence exceeds the longest spring animation inside it
- Add a utility: `getSpringDuration(config, fps)` that returns the minimum frame count
- When designing component presets, document the minimum recommended sequence length

**Detection:** Scrub to the last few frames of a sequence and check if any animated element is still moving.

**Phase:** Phase 1 (existing codebase already has this issue -- `SPRING_PRESETS.bouncy` may not settle within 30-frame sequences).

**Source:** [Remotion measureSpring Docs](https://www.remotion.dev/docs/measure-spring) (HIGH confidence)

---

### Pitfall 5: Local TTS Quality and Chinese Language Pitfalls

**What goes wrong:** Local TTS models (CosyVoice2, FishTTS, etc.) produce speech that sounds robotic, has wrong tone/pronunciation for Chinese characters, inconsistent pacing between sentences, or audio artifacts. The output does not match the "FilmStorm-level quality" requirement.

**Why it happens:** Chinese TTS is harder than English TTS because: (a) Chinese has four tones plus tone sandhi, (b) homophones require context for correct pronunciation, (c) numbers, dates, and technical terms have specific reading conventions, (d) local models have limited quality compared to cloud APIs like Alibaba Cloud TTS.

**Consequences:** Videos with bad voiceover undermine the entire visual quality. Users will judge the video by audio quality first.

**Prevention:**
- Do NOT commit to a single TTS model early. Design the TTS layer as a pluggable interface
- Evaluate CosyVoice2 (best quality) vs FishTTS (best intelligibility) on actual Chinese tech content
- Test with real scripts -- measure pronunciation accuracy on technical terms (API names, library names, numbers)
- Implement a preview-listening step in the pipeline before full video render
- Keep Alibaba Cloud TTS as a fallback option for production-quality output
- Normalize audio output: consistent sample rate (48kHz), consistent volume, trim silence

**Detection:** Have a native Chinese speaker review TTS output on 5+ real scripts. Check for wrong tone, mispronunciation, unnatural pacing.

**Phase:** Phase 2. Allocate significant time for TTS evaluation -- this is a high-risk area.

**Source:** [CosyVoice2 vs FishTTS comparison](https://arxiv.org/html/2503.23848v1) (HIGH confidence - academic paper), community reports (MEDIUM confidence)

---

### Pitfall 6: Audio-Video Sync Drift in Long Compositions

**What goes wrong:** In videos longer than 2-3 minutes, the audio and video gradually drift out of sync. The narration says something at 2:30 but the corresponding visual appears at 2:28 or 2:32.

**Why it happens:** Accumulation of small timing errors. If each scene's duration is calculated independently and rounded to frame boundaries, the total accumulated error grows with video length. Additionally, if TTS audio has silence at the start/end that was not accounted for, each segment introduces offset.

**Consequences:** The video feels "off" in a way that is hard to diagnose. Sync drift is most noticeable in tutorial videos where the voiceover must match code typing or visual transitions exactly.

**Prevention:**
- Never calculate scene timing by summing individual audio durations -- calculate from a single timeline
- Use Remotion's `<Series>` component with absolute timing rather than relative offsets
- Validate total duration after assembling the timeline: sum of all scene frames should equal composition `durationInFrames`
- Build a `TimelineBuilder` that takes audio segments and outputs an exact frame-accurate timeline
- Test with a 5-minute video early -- if sync drifts in 5 minutes, it will be worse in 10

**Detection:** Render a test video with a visible frame counter overlay, play alongside the audio, and check alignment at 30-second intervals.

**Phase:** Phase 2 (TTS integration) and Phase 3 (full pipeline).

**Source:** General video production principle, [Remotion Series Docs](https://www.remotion.dev/docs/series) (HIGH confidence)

---

### Pitfall 7: Template Rigidity and Template Explosion

**What goes wrong:** Two opposite failure modes:
- **Rigidity:** Templates are too specific -- a "React Tutorial" template cannot be adapted for a "Python Tutorial" without rewriting components
- **Explosion:** Too many templates -- maintaining 20+ templates for every content variation becomes unsustainable

**Why it happens:** Templates are designed around content rather than structure. A "React Tutorial" template encodes React-specific visual elements instead of abstracting them into composable parts.

**Consequences:** Cannot cover new content types without building new templates from scratch. Template maintenance becomes a bottleneck.

**Prevention:**
- Design templates as compositions of atomic Skills, not monolithic compositions
- Each Skill (HeroTitle, CodeTerminal, AnimatedList, etc.) should accept generic data through props
- A template is a layout recipe + animation timing + color scheme -- not hardcoded content
- Use `calculateMetadata()` and dynamic props to drive template variation from a single composition
- Target 3-5 meta-templates (tutorial, explainer, demo, comparison, announcement) that adapt via props rather than 30+ specific templates

**Detection:** If you find yourself creating a new `.tsx` file for each content type rather than passing different props to the same component, you have template rigidity.

**Phase:** Phase 1 (architecture) and Phase 3 (template library).

**Source:** [Remotion Parameterized Rendering](https://www.remotion.dev/docs/parameterized-rendering) (HIGH confidence), [Remotion Reusability](https://www.remotion.dev/docs/reusability) (HIGH confidence)

---

### Pitfall 8: Font Loading Failures with CJK Characters

**What goes wrong:** Chinese characters render as tofu squares (boxes), fall back to a system font with wrong metrics, or render with inconsistent line heights. This is especially severe for the codebase's existing design system which references "SF Pro Display" and "SF Pro Text" -- fonts that do NOT include Chinese character coverage.

**Why it happens:** The current `tokens.ts` defines `FONTS.display` as `'-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif'`. SF Pro Display does not contain Chinese glyphs. When Chinese text is rendered, the browser falls back to the system CJK font, which has completely different metrics (line height, weight, character width). This creates visual inconsistency.

**Consequences:** Chinese subtitles or titles look wrong -- wrong font, wrong size, wrong spacing. A video with mixed English and Chinese text shows jarring differences.

**Prevention:**
- Bundle CJK-capable fonts: use Noto Sans SC (Simplified Chinese) alongside the display font
- Load fonts via `@remotion/google-fonts` (includes Noto Sans SC) or via `staticFile()` with `delayRender()`
- Define a `FONTS.displayCJK` token for Chinese text and use it conditionally
- Test with a string containing both English and Chinese characters early
- Ensure the font fallback chain explicitly includes the CJK font: `'SF Pro Display', 'Noto Sans SC', sans-serif`
- Account for CJK font metrics in typography scale -- CJK characters are typically wider and may need adjusted `lineHeight` and `letterSpacing`

**Detection:** Render a frame with Chinese text and zoom in to check for tofu squares or mismatched fonts.

**Phase:** Phase 1 (fix existing tokens.ts) before any Chinese content is rendered.

**Source:** General CJK font rendering knowledge (HIGH confidence), [Remotion Font Loading](https://www.remotion.dev/docs/fonts) (HIGH confidence)

---

## Moderate Pitfalls

---

### Pitfall 9: Memory Growth During Long Renders

**What goes wrong:** Rendering a 5+ minute video causes memory usage to grow steadily, eventually slowing to a crawl or crashing. Cache pruning messages appear in logs.

**Why it happens:** Large compositions with many components, assets, or complex visualizations accumulate DOM nodes and JavaScript objects. Each frame creates new React state. Without proper cleanup, memory grows linearly with frame count.

**Consequences:** Render times increase dramatically for the last 20-30% of the video. The final render may fail entirely on longer videos.

**Prevention:**
- Use `OffthreadVideo` instead of `<Video>` or `<Html5Video>` for video assets (separate thread, less memory pressure)
- Use `useWindowedAudioData()` instead of `useAudioData()` for audio visualization (loads only needed data via HTTP range requests)
- Profile render times with `--log=verbose` to identify slow frames
- Use `useMemo()` and `useCallback()` to prevent unnecessary recalculation
- Consider splitting long videos into segments, rendering separately, then concatenating with FFmpeg

**Detection:** Run `npx remotion benchmark` and monitor memory usage. If it grows linearly, there is a leak.

**Phase:** Phase 3 (when producing real long-form content).

**Source:** [Remotion Performance Docs](https://www.remotion.dev/docs/performance) (HIGH confidence), [GitHub Discussion #3070](https://github.com/orgs/remotion-dev/discussions/3070) (HIGH confidence)

---

### Pitfall 10: GPU Effects Slowing Render to a Crawl

**What goes wrong:** CSS effects like `filter: blur()`, `box-shadow`, `text-shadow`, `background-image: radial-gradient()`, and `backdrop-filter: blur()` work fine in preview but cause extremely slow renders because headless Chrome must compute them on the CPU (no GPU in headless mode).

**Why it happens:** The current HeroTitle component uses `filter: 'blur(80px)'` and `backdropFilter: 'blur(10px)'`. These are GPU-accelerated in a normal browser but fall back to CPU computation in headless Chrome used by Remotion's renderer.

**Consequences:** A 30-second video that previews smoothly might take 10+ minutes to render. A 5-minute video could take an hour.

**Prevention:**
- Minimize use of `filter: blur()` -- pre-compute blurred backgrounds as static images if possible
- Replace `backdrop-filter` with a pre-blurred background image or SVG
- Use `box-shadow` sparingly (prefer solid borders or gradients)
- Profile each component with `npx remotion benchmark` to identify GPU-bound components
- For the HeroTitle glow effect specifically: consider replacing `filter: blur(80px)` with a pre-rendered blurred image or a simpler radial gradient that does not use blur

**Detection:** Compare preview FPS with render speed. If a component renders at less than 5 frames/second, it is GPU-bound.

**Phase:** Phase 1 (audit existing components for GPU effects).

**Source:** [Remotion Performance Docs - GPU Effects](https://www.remotion.dev/docs/performance) (HIGH confidence)

---

### Pitfall 11: Rendering Differences Between Mac Development and Docker/Linux Production

**What goes wrong:** A video renders perfectly on the developer's Mac but looks different when rendered in a Docker container or on a Linux server. Differences include: missing fonts, wrong subpixel rendering, different default font metrics, different Chrome version behavior.

**Why it happens:** macOS ships with system fonts (SF Pro, Helvetica Neue) that do not exist in Docker/Linux. Chrome Headless Shell behaves slightly differently from Chrome for Testing. Subpixel antialiasing differs between platforms.

**Consequences:** "Works on my machine" rendering. If you ever move to cloud rendering (Lambda, Docker), videos look different.

**Prevention:**
- Bundle ALL fonts with the project -- never rely on system fonts
- Use `@remotion/google-fonts` for web fonts, or include `.ttf`/`.woff2` files in `public/fonts/`
- If using Docker later, follow the [official Remotion Docker guide](https://www.remotion.dev/docs/docker) exactly
- Test renders on the target platform early, even if the target is currently local-only
- The current codebase uses `-apple-system` in font stacks -- this will break on Linux

**Detection:** Compare frame screenshots from Mac vs Docker render. Pixel diff them.

**Phase:** Phase 1 (fix font dependencies) before any production rendering.

**Source:** [Remotion Docker Guide](https://www.remotion.dev/docs/docker) (HIGH confidence), [Remotion Chrome Headless Shell](https://www.remotion.dev/docs/miscellaneous/chrome-headless-shell) (HIGH confidence)

---

### Pitfall 12: Fragile Pipeline with No Error Recovery

**What goes wrong:** The AI video generation pipeline (topic -> script -> TTS -> Remotion render) fails at any step and the entire pipeline must be restarted from scratch. No partial results are saved. No meaningful error messages guide debugging.

**Why it happens:** The pipeline is designed as a single happy-path script. Each step depends on the previous step's output but there is no checkpointing, no retry logic, and no graceful degradation.

**Consequences:** A 10-minute pipeline fails at minute 9 (rendering stage) and must restart from minute 0. Repeated failures waste time and discourage iteration.

**Prevention:**
- Design the pipeline as discrete, checkpointed stages: each stage saves its output to disk
- Stage 1: Script generation -> save to `output/{project}/script.json`
- Stage 2: TTS generation -> save to `output/{project}/audio/`
- Stage 3: Timeline assembly -> save to `output/{project}/timeline.json`
- Stage 4: Remotion render -> save to `output/{project}/video.mp4`
- Each stage can be run independently if its input exists
- Add retry logic for TTS API calls (if using cloud) and for Remotion render (which may fail on specific frames)
- Log which stage failed and why, with the exact command to retry that stage

**Detection:** If restarting a failed pipeline requires regenerating the script, the pipeline lacks checkpointing.

**Phase:** Phase 3 (pipeline orchestration).

**Source:** General software engineering principle, validated by [AI video pipeline architecture discussion](https://medium.com/@tubarehman444/planning-before-generating-a-better-ai-video-generation-pipeline-96d8cc24e0c7) (MEDIUM confidence)

---

### Pitfall 13: Over-Engineering the Architecture Before Ship

**What goes wrong:** Spending months building the Skills + Agents + Workflows architecture, template system, and plugin interfaces before ever producing a single complete video. The architecture is beautiful but unvalidated.

**Why it happens:** The PROJECT.md vision is ambitious -- Skills + Agents + Workflows + Rules. It is tempting to build the entire system before producing any output. But Remotion's API is straightforward and the real challenges are in TTS quality, audio sync, and visual quality -- not in architecture.

**Consequences:** Delayed first video, untested assumptions about what abstractions are needed, potential architecture that does not match actual requirements.

**Prevention:**
- Ship the FIRST complete video before building any abstraction layer
- The pipeline for video #1 can be manual: write script, generate TTS, assemble in Remotion, render
- Extract Skills and patterns from 3+ real videos, not from theory
- The Skills + Agents + Workflows architecture should emerge from repetition, not precede it
- Follow the principle: "Build one to throw away, then build the system"

**Detection:** If more time is spent on file structure and interfaces than on actual video content, the project is over-engineering.

**Phase:** All phases. Guard against this continuously.

**Source:** General engineering principle (HIGH confidence)

---

### Pitfall 14: Audio Codec and Sample Rate Mismatches

**What goes wrong:** TTS output audio is in one format (e.g., WAV 44.1kHz) but Remotion expects 48kHz. The audio plays at the wrong speed, or Remotion's FFmpeg pipeline fails with a codec error. Alternatively, the final video has no audio because the codec/container combination is incompatible.

**Why it happens:** Different TTS models output different formats. Remotion defaults to AAC at 48kHz for H.264 output. If the TTS produces MP3 at 22kHz, FFmpeg must resample, which can introduce artifacts or fail silently.

**Consequences:** No audio in final video, audio distortion, or render failure.

**Prevention:**
- Standardize all TTS output to WAV 48kHz mono before feeding into Remotion
- Use FFmpeg to normalize: `ffmpeg -i input.wav -ar 48000 -ac 1 output.wav`
- Explicitly set `--audio-codec aac` when rendering H.264 output
- Validate audio files before rendering: check sample rate, codec, and duration
- Build an audio preprocessing step into the pipeline

**Detection:** Render a test video and play it -- if no audio or distorted audio, check the source audio format.

**Phase:** Phase 2 (TTS integration).

**Source:** [Remotion Encoding Guide](https://www.remotion.dev/docs/encoding) (HIGH confidence), [Remotion getAudioData sample rate issue](https://github.com/remotion-dev/remotion/issues/1370) (HIGH confidence)

---

### Pitfall 15: background-image and mask-image Causing Flickering

**What goes wrong:** Using CSS `background-image` or `mask-image` in components causes flickering during render because these properties load asynchronously without notifying Remotion.

**Why it happens:** Unlike `<Img>` which integrates with Remotion's loading system, CSS background images load silently. Remotion takes a screenshot before the image has loaded.

**Consequences:** Frames where the background is blank or showing a fallback color, creating a flicker effect.

**Prevention:**
- Replace `background-image: url(...)` with the `<Img>` component where possible
- If you must use background-image (e.g., for `linear-gradient`), ensure the gradient does not reference external URLs
- For external images, preload with `delayRender()` + `new Image().onload` + `continueRender()`
- The current codebase uses `background-image: radial-gradient(...)` which is fine (no external URL), but be careful with any future additions

**Detection:** Render with `--concurrency=1` -- if flickering stops, it is a multi-threading issue (often caused by background-image loading).

**Phase:** Phase 1 (audit existing components).

**Source:** [Remotion Flickering with background-image](https://www.remotion.dev/docs/troubleshooting/flickering-with-background-image) (HIGH confidence)

---

## Minor Pitfalls

---

### Pitfall 16: Hardcoded Pixel Values That Break at Different Resolutions

**What goes wrong:** Components use hardcoded pixel values (e.g., `width: 400`, `height: 200`, `left: 100`) that look correct at 1920x1080 but break at 1080x1920 (9:16 vertical video for Douyin/Xiaohongshu).

**Why it happens:** The current design system uses fixed pixel sizes (`SIZES.hero: 120`, `SIZES.h1: 88`). These do not scale proportionally when the composition dimensions change.

**Consequences:** When adding 9:16 vertical format support, all components need manual adjustment.

**Prevention:**
- Use `useVideoConfig().width` and `.height` to calculate relative sizes
- Create scaling utilities: `scaleForResolution(value, baseWidth, currentWidth)`
- Test key components at both 1920x1080 and 1080x1920 early

**Detection:** Render a composition at 1080x1920 and check for overflow or tiny text.

**Phase:** Phase 3 (when adding vertical video support).

---

### Pitfall 17: TTS Pronunciation of Technical Terms

**What goes wrong:** Chinese TTS mispronounces English technical terms embedded in Chinese text. "React" becomes "ree-AKT", "npm" is read letter by letter, "API" is pronounced as a Chinese word.

**Why it happens:** Most Chinese TTS models handle mixed-language text poorly. They either apply Chinese pronunciation rules to English words or produce awkward phonetic approximations.

**Consequences:** The voiceover sounds unprofessional and may confuse viewers about what tool or concept is being discussed.

**Prevention:**
- Pre-process scripts to wrap English terms with pronunciation hints or SSML tags (if supported)
- Consider a mixed-language approach: Chinese narration with English terms inserted as separate audio clips
- Test each TTS model specifically on mixed Chinese-English technical content
- Maintain a pronunciation dictionary for common tech terms

**Detection:** Listen to TTS output for any English technical term in a Chinese sentence.

**Phase:** Phase 2 (TTS evaluation).

---

### Pitfall 18: Unbounded Concurrency Slowing Renders

**What goes wrong:** Setting `--concurrency` too high (or leaving it at default) actually slows rendering because too many Chrome tabs compete for CPU, memory, and disk I/O.

**Why it happens:** More tabs does not always mean faster rendering. Each tab consumes memory and CPU. On an M4 Pro with limited RAM bandwidth, excessive tabs cause thrashing.

**Consequences:** Slower renders than expected, high memory usage, possible system instability.

**Prevention:**
- Run `npx remotion benchmark` to find optimal concurrency for your hardware
- Start with `--concurrency=4` and adjust from there
- On M4 Pro 48G, optimal concurrency for 1080p rendering is likely 4-8, not higher
- Monitor system resources during rendering

**Detection:** Render time increases when you increase concurrency.

**Phase:** Phase 1 (test on actual hardware).

**Source:** [Remotion Performance Docs - Concurrency](https://www.remotion.dev/docs/performance) (HIGH confidence)

---

### Pitfall 19: delayRender Timeout Causing Stuck Renders

**What goes wrong:** A `delayRender()` call is never matched with a `continueRender()`, or the async operation takes longer than the default timeout. The render hangs indefinitely.

**Why it happens:** Network errors, missing files, or unhandled promise rejections in the loading code prevent `continueRender()` from being called.

**Consequences:** Render hangs forever with no output and no error message.

**Prevention:**
- Always pair `delayRender()` with `continueRender()` in the same scope
- Always add `.catch()` handlers that call `continueRender()` (or `cancelRender()` with an error message)
- Set explicit timeouts for network operations
- Use Remotion's `cancelRender()` to fail fast with a meaningful error rather than hanging

**Detection:** Render appears to hang at a specific frame with no progress.

**Phase:** Phase 1 (code review for all `delayRender` usage).

**Source:** [Remotion Stuck Renders Docs](https://www.remotion.dev/docs/troubleshooting/stuck-render) (HIGH confidence)

---

### Pitfall 20: defaultProps Size Limit in Compositions

**What goes wrong:** Passing large data structures (entire script JSON, multiple audio file references, large configuration objects) as default props to `<Composition>` causes Remotion Studio to become sluggish or fail to load.

**Why it happens:** Remotion serializes default props for the Studio UI. Very large props objects create performance issues in the Studio sidebar and preview.

**Consequences:** Studio takes minutes to load, preview is laggy, editing props through the UI is impractical.

**Prevention:**
- Keep composition props minimal: pass references (file paths, IDs) rather than inline data
- Load actual data inside the component using `delayRender()` + `fetch(staticFile(...))`
- Use `calculateMetadata()` to transform input props into the full data needed
- If Studio performance is an issue, use `inputProps` passed via CLI instead of `defaultProps`

**Detection:** Studio sidebar shows "Loading..." for more than a few seconds.

**Phase:** Phase 3 (when compositions accept complex data).

**Source:** [Remotion defaultProps too big](https://www.remotion.dev/docs/troubleshooting/default-props-too-big) (HIGH confidence)

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation | Severity |
|-------------|---------------|------------|----------|
| Project restructuring | Over-engineering Skills architecture | Ship one video first | CRITICAL |
| Component library audit | CSS animations, GPU effects, font CJK gaps | Lint rules + code audit | CRITICAL |
| TTS model selection | Chinese pronunciation quality, tech term handling | Test 5+ real scripts per model | CRITICAL |
| TTS integration | Audio-video sync drift, codec mismatch | Normalize audio, validate timeline | CRITICAL |
| Template library design | Template rigidity or explosion | Prop-driven composable templates | HIGH |
| Dynamic duration | Hardcoded frames vs audio length | `calculateMetadata()` pattern | CRITICAL |
| Long video rendering | Memory growth, slow GPU effects | Profile + optimize | MODERATE |
| Cross-platform rendering | Missing fonts, subpixel differences | Bundle all fonts | MODERATE |
| Pipeline automation | No checkpointing, no error recovery | Stage-by-stage with persistence | HIGH |
| 9:16 vertical video | Hardcoded pixel values | Resolution-relative sizing | LOW |

## Codebase-Specific Issues Found

The following issues were identified in the current ContentFlow codebase during this research:

1. **`tokens.ts` font stack** references `-apple-system` and `SF Pro Display` -- no CJK font in the chain. Must add `Noto Sans SC` or equivalent.

2. **`Root.tsx`** uses hardcoded `durationInFrames` for all compositions. This will break when TTS audio is introduced.

3. **`HeroTitle.tsx`** uses `filter: 'blur(80px)'` and `backdropFilter: 'blur(10px)'` which are GPU-bound and will slow renders.

4. **`animations.ts`** `SPRING_PRESETS.bouncy` (`damping: 15`) may take 60+ frames to settle -- sequences shorter than 60 frames will cut off the animation.

5. **`Transitions.tsx`** `LightSweep` has a hardcoded `height` parameter default of `1080` -- this is documented as a known fix in CLAUDE.md but is still a fragility.

6. No `delayRender()` usage anywhere in the codebase -- any future async asset loading will silently break.

## Sources

- [Remotion Flickering Docs](https://www.remotion.dev/docs/flickering) - Official, HIGH confidence
- [Remotion Performance Docs](https://www.remotion.dev/docs/performance) - Official, HIGH confidence
- [Remotion Encoding Guide](https://www.remotion.dev/docs/encoding) - Official, HIGH confidence
- [Remotion Dynamic Metadata](https://www.remotion.dev/docs/dynamic-metadata) - Official, HIGH confidence
- [Remotion measureSpring](https://www.remotion.dev/docs/measure-spring) - Official, HIGH confidence
- [Remotion Docker Guide](https://www.remotion.dev/docs/docker) - Official, HIGH confidence
- [Remotion Chrome Headless Shell](https://www.remotion.dev/docs/miscellaneous/chrome-headless-shell) - Official, HIGH confidence
- [Remotion Stuck Renders](https://www.remotion.dev/docs/troubleshooting/stuck-render) - Official, HIGH confidence
- [Remotion Reusability](https://www.remotion.dev/docs/reusability) - Official, HIGH confidence
- [Remotion Parameterized Rendering](https://www.remotion.dev/docs/parameterized-rendering) - Official, HIGH confidence
- [Remotion Series Docs](https://www.remotion.dev/docs/series) - Official, HIGH confidence
- [Remotion Align Duration Snippet](https://www.remotion.dev/docs/miscellaneous/snippets/align-duration) - Official, HIGH confidence
- [GitHub Discussion #3070 - Slow rendering with OffthreadVideo](https://github.com/orgs/remotion-dev/discussions/3070) - Community, HIGH confidence
- [GitHub Issue #1370 - getAudioData sample rate](https://github.com/remotion-dev/remotion/issues/1370) - Official issue, HIGH confidence
- [GitHub Issue #4723 - Dynamic composition duration with Lambda](https://github.com/remotion-dev/remotion/issues/4723) - Official issue, MEDIUM confidence
- [CosyVoice2 vs FishTTS comparison paper](https://arxiv.org/html/2503.23848v1) - Academic, HIGH confidence
- [AI Video Pipeline Architecture](https://medium.com/@tubarehman444/planning-before-generating-a-better-ai-video-generation-pipeline-96d8cc24e0c7) - Blog, MEDIUM confidence
