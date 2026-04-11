# Architecture Patterns: CreatorOS (Remotion AI Video Production System)

**Domain:** AI video production system built on Remotion
**Researched:** 2026-04-11
**Confidence:** HIGH (based on thorough codebase analysis + Remotion skill documentation)

---

## Recommended Architecture

CreatorOS is a **Content Agent Workspace**, not a traditional application. It follows a three-layer architecture: Skills (atomic capabilities), Agents (role-based orchestrators), and Workflows (pipeline definitions). Remotion sits as the rendering engine at the foundation, with the component library as the visual execution layer.

```
Layer 4: Workflows          (pipeline definitions that chain Skills)
Layer 3: Agents             (role-based orchestrators that invoke Skills)
Layer 2: Skills             (atomic, composable capability modules)
Layer 1: Remotion Engine    (rendering + component library + design system)
Layer 0: Foundation         (TypeScript + React + Tailwind + Node.js)
```

### Overall System Diagram

```
                    +---------------------------+
                    |       CLAUDE.md           |  <-- World view / global rules
                    |   (Global conventions)    |
                    +---------------------------+
                               |
                    +---------------------------+
                    |       Workflows/          |  <-- Pipeline templates
                    |  short-video.md           |      (orchestrate Skills)
                    |  tutorial.md              |
                    |  explainer.md             |
                    +---------------------------+
                               |
          +--------------------+--------------------+
          |                    |                     |
  +-------v------+   +--------v------+   +----------v------+
  | Agent:       |   | Agent:        |   | Agent:          |
  | ScriptWriter |   | VisualDesigner|   | AudioEngineer   |
  +-------+------+   +--------+------+   +----------+------+
          |                    |                     |
          +--------------------+---------------------+
                               |
          +----+----+----+----+----+----+----+----+
          |    |    |    |    |    |    |    |    |
         S1   S2   S3   S4   S5   S6   S7   S8   S9
      topic  script scene comp- trans- audio render capt- export
      -gen   -gen   break ition ition  -gen  -video ions
                           -map              -tts
```

---

## Component Boundaries

### Layer 1: Remotion Rendering Engine

This is the foundation. Everything visual runs through Remotion's rendering pipeline.

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Design System** (`src/design-system/`) | Color tokens, font tokens, size tokens, animation presets, spring presets | All visual components import from here |
| **Atomic Components** (`src/components/atoms/`) | Single-purpose, non-composable UI primitives: Icon, AnimatedNumber, GradientText, ProgressBar, Badge | Composite components compose these |
| **Composite Components** (`src/components/new/`) | Feature-rich visual blocks: HeroTitle, CodeTerminal, FeatureGrid, MetricCard, ProcessFlow, etc. | Scene templates compose these |
| **Scene Templates** (`src/scenes/templates/`) | Full-screen scene layouts with transitions: HeroScene, FeatureScene, CodeDemoScene, ComparisonScene | Compositions assemble these |
| **Compositions** (`src/compositions/`) | Complete video definitions that wire scenes together with Series/TransitionSeries | Root.tsx registers these |
| **Transitions Library** (`src/transitions/`) | Reusable transition effects: LightSweep, Fade, Slide, CurtainReveal, ZoomBlur | Scene templates apply these between scenes |

### Layer 2: Skills (Atomic Capabilities)

Skills are self-contained capability modules. Each skill does one thing well. Skills live in `.claude/skills/` and `skills/`.

| Skill | Responsibility | Input | Output |
|-------|---------------|-------|--------|
| **topic-gen** | Generate video topics from niche/audience | niche, audience, platform | List of ranked topic ideas |
| **script-gen** | Generate video script from topic | topic, style, duration, platform | Script JSON (segments with narration, visual cues, timing) |
| **scene-breakdown** | Decompose script into Remotion scenes | Script JSON | Scene list with component assignments, props, durations |
| **component-map** | Map visual descriptions to Remotion components | Scene descriptions | Component names + props configs |
| **transition-select** | Choose appropriate transitions between scenes | Scene types, mood | Transition type + timing config |
| **audio-tts** | Generate TTS voiceover from narration text | Narration text, voice, speed | Audio file + word-level timing (SRT/captions) |
| **audio-sync** | Synchronize visual timing to audio duration | Audio files, scene list | Adjusted scene durations, caption timing |
| **caption-gen** | Generate captions from audio | Audio file + transcript | Caption data (TikTok-style pages) |
| **render-video** | Execute Remotion render pipeline | Composition ID, output settings | Rendered video file |
| **style-template** | Apply visual style template to composition | Template name, composition | Themed color/font/animation tokens |
| **asset-manage** | Generate, cache, and serve visual assets | Asset requests (SVG, image, font) | File paths for Remotion `staticFile()` |

### Layer 3: Agents (Role-Based Orchestrators)

Agents coordinate multiple skills to fulfill a role. They make decisions about which skills to invoke and in what order.

| Agent | Responsibility | Skills Invoked | Decision Logic |
|-------|---------------|----------------|----------------|
| **planner** | Project planning, topic selection, scope definition | topic-gen, script-gen | Selects topic, defines video scope, triggers downstream |
| **writer** | Script creation, narration writing, pacing | script-gen, scene-breakdown | Writes narration, splits into timed segments |
| **designer** | Visual composition, component selection, style | component-map, transition-select, style-template | Picks components, designs scene layouts, applies style |
| **audio-engineer** | Voice generation, audio sync, caption alignment | audio-tts, audio-sync, caption-gen | Generates voice, syncs to visuals, produces captions |
| **renderer** | Final composition, render execution, quality check | render-video, asset-manage | Assembles final composition, renders, validates output |

### Layer 4: Workflows (Pipeline Templates)

Workflows define the end-to-end production pipeline. They are markdown files that specify skill invocation order, data contracts between skills, and error handling.

| Workflow | Pipeline | Target |
|----------|----------|--------|
| **tech-tutorial** | topic -> script -> scenes -> components -> audio -> compose -> render | 16:9, 3-10 min, Bilibili/YouTube |
| **short-video** | topic -> script -> scenes -> components -> audio -> compose -> render | 9:16, 15-60s, Douyin/Xiaohongshu |
| **explainer** | topic -> script -> scenes -> components -> audio -> compose -> render | 16:9, 1-3 min, product/concept explainer |
| **data-visual** | data -> script -> charts -> animations -> audio -> compose -> render | 16:9, 1-2 min, data-driven stories |

---

## Data Flow

### Primary Pipeline: Topic -> Video

```
[User Input: Topic]
        |
        v
  +------------------+     +------------------+
  | 1. topic-gen     | --> | 2. script-gen    |
  |    Skill          |     |    Skill          |
  | Input: niche,    |     | Input: topic,    |
  |   audience       |     |   style, duration |
  | Output: ranked   |     | Output: Script   |
  |   topic ideas    |     |   JSON           |
  +------------------+     +--------+---------+
                                    |
                           +--------v---------+
                           | 3. scene-breakdown|
                           |    Skill          |
                           | Input: Script JSON|
                           | Output: SceneList |
                           |   (component +    |
                           |    props + timing) |
                           +--------+---------+
                                    |
                     +--------------+--------------+
                     |                             |
            +--------v---------+          +--------v---------+
            | 4a. audio-tts    |          | 4b. component-map|
            |    Skill         |          |    Skill         |
            | Input: narration |          | Input: scene     |
            |   text, voice    |          |   descriptions   |
            | Output: audio    |          | Output: component|
            |   files + timing |          |   + props config |
            +--------+---------+          +--------+---------+
                     |                             |
                     +--------------+--------------+
                                    |
                           +--------v---------+
                           | 5. audio-sync    |
                           |    Skill         |
                           | Input: audio     |
                           |   timing + scenes|
                           | Output: adjusted |
                           |   scene durations|
                           +--------+---------+
                                    |
                           +--------v---------+
                           | 6. caption-gen   |
                           |    Skill         |
                           | Input: audio +   |
                           |   transcript     |
                           | Output: caption  |
                           |   pages          |
                           +--------+---------+
                                    |
                           +--------v---------+
                           | 7. Compose       |
                           | (Remotion)       |
                           | Input: SceneList |
                           |   + audio + caps |
                           | Output: Composi- |
                           |   tion definition|
                           +--------+---------+
                                    |
                           +--------v---------+
                           | 8. render-video  |
                           |    Skill         |
                           | Input: composi-  |
                           |   tion + config  |
                           | Output: .mp4     |
                           +------------------+
```

### Data Contracts (Critical for Pipeline Integrity)

Each skill must produce and consume JSON with a strict schema. This is non-negotiable because the pipeline falls apart if any skill emits malformed data.

```typescript
// Script JSON (output of script-gen, input to scene-breakdown)
type VideoScript = {
  title: string;
  style: 'apple-tech' | 'fast-code' | 'data-viz' | 'cinematic';
  platform: 'youtube' | 'bilibili' | 'douyin' | 'xiaohongshu';
  duration: number; // seconds
  segments: ScriptSegment[];
};

type ScriptSegment = {
  id: string;
  type: 'hero' | 'section' | 'features' | 'code-demo' | 'comparison'
      | 'process' | 'timeline' | 'metric' | 'cta' | 'quote';
  narration: string;
  visualDescription: string;
  durationHint: number; // seconds
  sectionNumber?: number;
};

// SceneList JSON (output of scene-breakdown, input to compose)
type SceneList = {
  scenes: SceneConfig[];
  totalDurationFrames: number;
  fps: number;
  width: number;
  height: number;
};

type SceneConfig = {
  id: string;
  componentType: string; // e.g. 'HeroTitle', 'FeatureGrid', 'CodeTerminal'
  props: Record<string, unknown>; // Component-specific props
  durationFrames: number;
  transition?: {
    type: 'fade' | 'slide' | 'lightSweep' | 'curtainReveal' | 'zoomBlur';
    durationFrames: number;
  };
  audioSync?: {
    audioFile: string;
    startFrame: number;
    durationFrames: number;
  };
  captions?: CaptionPage[];
};
```

---

## Component Hierarchy

### Remotion Component Layers (Bottom-Up)

```
Layer 0: Design Tokens
  tokens.ts          -- COLORS, FONTS, SIZES, DURATIONS, STAGGER
  animations.ts      -- SPRING_PRESETS, EASING_PRESETS, entranceAnimations

Layer 1: Atomic Components (NEW - to be created)
  src/components/atoms/
    AnimatedText.tsx     -- Text with entrance animation (fade, slideUp, scale)
    AnimatedNumber.tsx   -- Number with counting animation
    Badge.tsx            -- Small label/tag component
    ProgressBar.tsx      -- Horizontal progress indicator
    GradientBg.tsx       -- Reusable gradient background
    Icon.tsx             -- Wrapper around Icons.tsx with animation support
    GlowEffect.tsx       -- Reusable glow/shimmer overlay

Layer 2: Composite Components (EXISTING - already built)
  src/components/new/
    HeroTitle.tsx        -- Opening title with reveal animation
    SectionTitle.tsx     -- Chapter header with progress indicator
    CodeTerminal.tsx     -- macOS-style code display with typing
    AnimatedList.tsx     -- Staggered list with icons
    FeatureCard.tsx      -- Icon + title + description card
    FeatureGrid.tsx      -- Grid of FeatureCards
    MetricCard.tsx       -- Animated number counter
    MetricRow.tsx        -- Row of MetricCards
    DataTable.tsx        -- Data table with row animations
    TypewriterText.tsx   -- Character-by-character reveal
    CommentBubble.tsx    -- Chat/comment UI
    CausalGraph.tsx      -- Cause-effect relationship diagram
    ComparisonCards.tsx   -- Side-by-side comparison
    ProcessFlow.tsx      -- Step-by-step flow diagram
    EvolutionTree.tsx    -- Timeline/evolution visualization
    KnowledgeWeb.tsx     -- Network/relationship graph
    ProductIntro.tsx     -- App/product showcase
    HighlightQuote.tsx   -- Emphasized quote block
    Transitions.tsx      -- FadeTransition, SlideTransition, LightSweep, etc.
    Icons.tsx            -- 50+ SVG icons

Layer 3: Scene Templates (NEW - to be created)
  src/scenes/templates/
    HeroScene.tsx          -- Full scene wrapping HeroTitle + transition
    FeatureScene.tsx       -- Full scene wrapping FeatureGrid + audio sync
    CodeDemoScene.tsx      -- Full scene wrapping CodeTerminal + explanation
    ComparisonScene.tsx    -- Full scene wrapping ComparisonCards
    ProcessScene.tsx       -- Full scene wrapping ProcessFlow
    TimelineScene.tsx      -- Full scene wrapping EvolutionTree
    MetricScene.tsx        -- Full scene wrapping MetricRow
    CTAScene.tsx           -- Full scene wrapping closing call-to-action
    DataVizScene.tsx       -- Full scene for charts/data visualization

Layer 4: Style-Themed Templates (NEW)
  src/styles/
    apple-tech/            -- Apple minimal style (current default)
      tokens.override.ts
      scene-presets.ts
    fast-code/             -- Fast-paced coding tutorial style
      tokens.override.ts
      scene-presets.ts
    data-viz/              -- Data visualization / infographic style
      tokens.override.ts
      scene-presets.ts
    cinematic/             -- Cinematic / documentary style
      tokens.override.ts
      scene-presets.ts

Layer 5: Compositions (partially existing, to expand)
  src/compositions/
    TechTutorial.tsx       -- Full tutorial video composition
    ShortVideo.tsx         -- Short-form vertical video
    ExplainerVideo.tsx     -- Product/concept explainer
    DataStoryVideo.tsx     -- Data-driven narrative

Layer 6: Root Registration
  src/Root.tsx            -- Registers all compositions with Remotion
```

---

## Template System Architecture

### How Style Templates Work

The template system operates through **token overrides**. Each style template provides alternative values for the design system tokens. Components never hardcode colors or fonts; they always read from the token system.

```typescript
// src/styles/template-types.ts
type StyleTemplate = {
  id: string;
  name: string;
  colors: typeof COLORS;        // Same shape, different values
  fonts: typeof FONTS;
  sizes: typeof SIZES;
  animationDefaults: {
    springPreset: keyof typeof SPRING_PRESETS;
    transitionDuration: number;
    staggerDelay: number;
  };
};

// src/styles/registry.ts
// Templates are registered and selected by name
const templates: Record<string, StyleTemplate> = {
  'apple-tech': { /* current Apple-style tokens */ },
  'fast-code':  { /* green-on-dark, monospace-heavy */ },
  'data-viz':   { /* colorful, chart-focused */ },
  'cinematic':  { /* warm tones, slow fades */ },
};
```

### Template Application Pattern

Templates are applied at the Composition level via React context, not by modifying individual components. This keeps every component template-agnostic.

```typescript
// Style context flows into every component
// Components read from context, not directly from tokens.ts
const StyleContext = React.createContext<StyleTemplate>(appleTechTemplate);

// In a composition:
<StyleContext.Provider value={templates['fast-code']}>
  <Series>
    <Series.Sequence durationInFrames={120}>
      <HeroScene title="..." />
    </Series.Sequence>
  </Series>
</StyleContext.Provider>
```

---

## Asset Pipeline

### Asset Types and Generation

| Asset Type | Generation Method | Storage | Usage in Remotion |
|------------|------------------|---------|-------------------|
| **SVG icons** | Hand-crafted (already 50+ in Icons.tsx) | `src/components/new/Icons.tsx` | Direct import |
| **SVG illustrations** | AI-generated SVG code via skill | `public/assets/svg/` | `staticFile()` |
| **Audio (TTS)** | Local Ollama TTS or Edge TTS | `public/assets/audio/{project}/` | `staticFile()` + `<Audio>` |
| **Audio (music/SFX)** | Curated library or AI generation | `public/assets/music/` | `staticFile()` + `<Audio>` |
| **Fonts** | `@remotion/google-fonts` or local | Bundled via Remotion | `loadFont()` in composition |
| **Images** | AI-generated (rare, code-first approach) | `public/assets/images/{project}/` | `staticFile()` + `<Img>` |
| **Captions** | Transcribed from TTS audio | Generated at compose time | `@remotion/captions` |

### Asset Caching Strategy

```
public/
  assets/
    audio/
      {project-id}/
        segment-0.mp3        # TTS audio per segment
        segment-0.timing.json # Word-level timing
    music/
      background/
        tech-ambient.mp3     # Reusable background tracks
    images/
      {project-id}/
        *.png, *.jpg         # AI-generated images (if any)
    svg/
      diagrams/              # Reusable SVG diagrams
    fonts/                   # Custom font files (if not using Google Fonts)
```

Assets are cached by content hash. If the same narration text produces the same TTS output (deterministic voices), the cached file is reused. This is critical for iteration speed.

---

## Configuration System

### Video Configuration Hierarchy

```
1. Global defaults    (src/config/defaults.ts)
2. Style template     (src/styles/{template}/tokens.override.ts)
3. Workflow preset    (workflows/{type}.md specifies platform, aspect ratio)
4. Project-specific   (Generated per video: script JSON, scene list JSON)
5. CLI overrides      (render command flags override everything)
```

```typescript
// src/config/defaults.ts
type VideoConfig = {
  fps: 30;
  width: 1920;
  height: 1080;
  codec: 'h264' | 'h265';
  quality: 'high'; // JPEG quality for frames
  outputFormat: 'mp4';
  defaultStyle: 'apple-tech';
};

type PlatformPreset = {
  platform: string;
  aspectRatio: '16:9' | '9:16' | '1:1';
  width: number;
  height: number;
  maxDuration: number; // seconds
  targetBitrate: string;
};
```

---

## File and Directory Structure

This adapts the CreatorOS pattern from the project vision, integrating with the existing Remotion codebase.

```
ContentFlow/
  CLAUDE.md                     # World view, global conventions, project rules
  AGENTS.md                     # Agent definitions and coordination rules

  .claude/
    skills/                     # Claude Code skills (context-loaded by Claude)
      remotion-components/      #   Existing: component library skill
        SKILL.md
      script-writer/            #   NEW: script generation skill
        SKILL.md
      scene-composer/           #   NEW: scene composition skill
        SKILL.md
      audio-engine/             #   NEW: TTS + audio sync skill
        SKILL.md
      video-renderer/           #   NEW: render pipeline skill
        SKILL.md
    agents/                     # Claude Code agents (if needed)
      planner.md
      writer.md
      designer.md
      audio-engineer.md
      renderer.md
    rules/                      # Persistent context rules
      style.md                  #   Visual style rules
      tone.md                   #   Narration tone rules
      brand.md                  #   Brand identity rules

  skills/                       # Skill reference documentation
    remotion/                   #   Existing: Remotion best practices (30 rules)
      SKILL.md
      rules/
    ai-video-script/            #   Existing: script generation reference
      SKILL.md
    video-cog/                  #   Existing: CellCog video generation
      SKILL.md
    code2animation/             #   Existing: code-to-animation pipeline
      skill.md

  workflows/                    # Workflow templates (NEW)
    tech-tutorial.md            #   Full tutorial video pipeline
    short-video.md              #   Short-form video pipeline
    explainer.md                #   Explainer video pipeline
    data-story.md               #   Data visualization pipeline

  src/
    config/                     # Configuration (NEW)
      defaults.ts               #   Default video settings
      platforms.ts              #   Platform presets (YouTube, Bilibili, etc.)
      templates.ts              #   Style template registry

    design-system/              # Design tokens (EXISTING)
      tokens.ts
      animations.ts

    styles/                     # Style templates (NEW)
      template-types.ts
      registry.ts
      apple-tech/
        tokens.override.ts
        scene-presets.ts
      fast-code/
        tokens.override.ts
        scene-presets.ts
      data-viz/
        tokens.override.ts
        scene-presets.ts

    components/
      atoms/                    # Atomic primitives (NEW)
        AnimatedText.tsx
        AnimatedNumber.tsx
        Badge.tsx
        ProgressBar.tsx
        GradientBg.tsx
        GlowEffect.tsx
      new/                      # Composite components (EXISTING)
        index.ts
        HeroTitle.tsx
        SectionTitle.tsx
        CodeTerminal.tsx
        AnimatedList.tsx
        FeatureCard.tsx
        MetricCard.tsx
        DataTable.tsx
        TypewriterText.tsx
        CommentBubble.tsx
        CausalGraph.tsx
        ComparisonCards.tsx
        ProcessFlow.tsx
        EvolutionTree.tsx
        KnowledgeWeb.tsx
        ProductIntro.tsx
        HighlightQuote.tsx
        Transitions.tsx
        Icons.tsx

    scenes/
      templates/                # Scene templates (NEW)
        HeroScene.tsx
        FeatureScene.tsx
        CodeDemoScene.tsx
        ComparisonScene.tsx
        ProcessScene.tsx
        TimelineScene.tsx
        MetricScene.tsx
        CTAScene.tsx
        DataVizScene.tsx
        CaptionOverlay.tsx      # Caption rendering layer
      demo/                     # Demo compositions (EXISTING)
        DemoScenes.tsx
        NewComponentsDemo.tsx
        RemotionIntro.tsx
        RemotionBestPracticesIntro.tsx

    compositions/               # Full video compositions (NEW)
      TechTutorial.tsx
      ShortVideo.tsx
      ExplainerVideo.tsx
      DataStoryVideo.tsx

    pipeline/                   # Production pipeline (NEW)
      types.ts                  #   Data contracts (Script, SceneList, etc.)
      script-parser.ts          #   Parse script JSON -> SceneList
      audio-sync.ts             #   Sync scene timing to audio duration
      caption-sync.ts           #   Generate caption timing from audio
      asset-resolver.ts         #   Resolve asset paths for composition
      composer.ts               #   Assemble composition from SceneList

    utils/                      # Shared utilities (NEW)
      timing.ts                 #   Frame/time conversion helpers
      color.ts                  #   Color manipulation utilities
      text.ts                   #   Text measurement and layout helpers

    assets/                     # Static assets (EXISTING, expand)
      intro-audio.mp3

    Root.tsx                    # Composition registration (EXISTING)
    index.ts                    # Entry point (EXISTING)
    index.css                   # Global styles (EXISTING)

  public/
    assets/                     # Public static assets (EXPAND)
      audio/
      music/
      images/
      svg/
      fonts/

  remotion.config.ts            # Remotion configuration (EXISTING)
  package.json
  tsconfig.json
```

---

## State Management

### Video Project State Flow

The system is fundamentally a **data transformation pipeline**. State flows in one direction: text in, video out. There is no interactive UI state to manage (this is not a web app). State is represented as JSON documents that flow between skills.

```
Topic (string)
  -> Script (VideoScript JSON)
    -> SceneList (SceneList JSON)
      -> Composition (React component tree with props)
        -> Video (.mp4)
```

### State at Each Stage

| Stage | State Format | Persistence | Mutability |
|-------|-------------|-------------|------------|
| Topic | Plain string | User input | Immutable |
| Script | `VideoScript` JSON | `projects/{id}/script.json` | Immutable once generated |
| SceneList | `SceneList` JSON | `projects/{id}/scenes.json` | Updated by audio-sync |
| Audio files | `.mp3` + `.timing.json` | `public/assets/audio/{id}/` | Immutable once generated |
| Captions | `CaptionPage[]` JSON | Generated at compose time | Derived from audio |
| Composition | React component tree | In-memory only | Ephemeral |
| Output | `.mp4` file | `out/{id}.mp4` | Final artifact |

### No Client State Store Needed

Because this is a pipeline tool (not an interactive app), there is no need for Zustand, Redux, or any client state management. State lives in:
1. **JSON files** on disk (project artifacts)
2. **React props** passed into Remotion compositions (ephemeral)
3. **`calculateMetadata`** for dynamic composition properties (duration, dimensions)

---

## Patterns to Follow

### Pattern 1: Frame-Driven Animation

**What:** All visual animation derives from `useCurrentFrame()`.
**When:** Always. This is the fundamental Remotion rule.
**Why:** Remotion renders each frame independently. CSS animations, `requestAnimationFrame`, and `Date.now()` produce non-deterministic output during rendering.

```typescript
// CORRECT
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const opacity = interpolate(frame, [0, 2 * fps], [0, 1], {
  extrapolateRight: 'clamp',
});

// FORBIDDEN: CSS animations, Tailwind animate-*, setTimeout, Date.now()
```

### Pattern 2: Composition from SceneList (Data-Driven Video)

**What:** Compositions are assembled programmatically from a SceneList JSON, not hand-coded scene by scene.
**When:** All production compositions (demos can be hand-coded).
**Why:** This is what enables the "one topic in, video out" pipeline.

```typescript
// src/pipeline/composer.ts
function composeVideo(sceneList: SceneList, audioFiles: AudioMapping) {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      <Audio src={staticFile(audioFiles.mainTrack)} />
      <TransitionSeries>
        {sceneList.scenes.map((scene, i) => (
          <React.Fragment key={scene.id}>
            <TransitionSeries.Sequence durationInFrames={scene.durationFrames}>
              <SceneRenderer scene={scene} />
              {scene.captions && <CaptionOverlay pages={scene.captions} />}
            </TransitionSeries.Sequence>
            {scene.transition && (
              <TransitionSeries.Transition
                presentation={getTransition(scene.transition.type)}
                timing={linearTiming({ durationInFrames: scene.transition.durationFrames })}
              />
            )}
          </React.Fragment>
        ))}
      </TransitionSeries>
    </AbsoluteFill>
  );
}
```

### Pattern 3: Skill Output Schema Validation

**What:** Every skill must validate its output against a strict schema before passing data downstream.
**When:** Always. Pipeline integrity depends on it.
**Why:** A malformed Script JSON breaks scene-breakdown, which breaks composition, which breaks render. Catch errors at the boundary.

```typescript
import { z } from 'zod';

const ScriptSegmentSchema = z.object({
  id: z.string(),
  type: z.enum(['hero', 'section', 'features', /* ... */]),
  narration: z.string().min(1),
  visualDescription: z.string().min(1),
  durationHint: z.number().positive(),
  sectionNumber: z.number().optional(),
});

const VideoScriptSchema = z.object({
  title: z.string(),
  style: z.enum(['apple-tech', 'fast-code', 'data-viz', 'cinematic']),
  platform: z.enum(['youtube', 'bilibili', 'douyin', 'xiaohongshu']),
  duration: z.number().positive(),
  segments: z.array(ScriptSegmentSchema).min(1),
});
```

### Pattern 4: Style Context for Template Switching

**What:** Components read style tokens from React context, not from direct imports.
**When:** Any component that uses colors, fonts, or sizes.
**Why:** Enables template switching without modifying component code.

```typescript
// Components use a hook to get current style tokens
const { colors, fonts, sizes } = useStyleTokens();

// Instead of:
// import { COLORS } from '../design-system/tokens'; // This hardcodes one template
```

### Pattern 5: Audio-First Timing

**What:** Scene durations are determined by audio duration, not by arbitrary frame counts.
**When:** All production compositions with voiceover.
**Why:** Audio is the fixed constraint. Visuals must adapt to audio, not the other way around. If a TTS segment is 3.2 seconds, the corresponding scene is 96 frames at 30fps.

```typescript
// calculateMetadata reads audio durations and sets total composition length
const calculateMetadata: CalculateMetadataFunction<Props> = async ({ props }) => {
  const audioMetadata = await getAudioDurationInSeconds(props.audioFile);
  return {
    durationInFrames: Math.ceil(audioMetadata * props.fps),
  };
};
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Monolithic Skill

**What:** One skill that handles the entire pipeline from topic to video.
**Why bad:** Not composable, not testable, not reusable. If TTS changes, the whole skill breaks.
**Instead:** Atomic skills with strict input/output contracts. One skill per capability.

### Anti-Pattern 2: Hardcoded Scene Composition

**What:** Hand-coding every scene transition and duration in a composition file.
**Why bad:** Does not scale. Each new video requires manual React coding. Defeats the "one topic in, video out" goal.
**Instead:** Data-driven composition from SceneList JSON.

### Anti-Pattern 3: CSS Animations in Remotion

**What:** Using `@keyframes`, `animation`, `transition`, or Tailwind `animate-*` classes.
**Why bad:** Remotion renders frames independently. CSS animations produce flickering or blank frames during server-side rendering.
**Instead:** `useCurrentFrame()` + `interpolate()` + `spring()` for all animation.

### Anti-Pattern 4: Premature Cloud Rendering

**What:** Setting up Lambda/CloudRun for rendering before the local pipeline works end-to-end.
**Why bad:** Adds infrastructure complexity before the core value (topic-to-video pipeline) is validated.
**Instead:** Local rendering first with `npx remotion render`. Cloud rendering is explicitly out of scope for initial phases.

### Anti-Pattern 5: Single Template for All Content

**What:** Using the Apple-tech style for every video type.
**Why bad:** Short-form Douyin content needs a fundamentally different visual language than a 10-minute YouTube tutorial. Forcing one style produces mediocre output across all formats.
**Instead:** Style template system with context-based token switching.

---

## Scalability Considerations

| Concern | At 1 video/month | At 1 video/day | At 10 videos/day |
|---------|-------------------|-----------------|-------------------|
| **Render time** | No concern (M4 Pro handles it) | Queue renders sequentially | Need render queue system or cloud rendering |
| **Asset storage** | Negligible (< 1GB) | Manageable (~30GB/month) | Need asset lifecycle management, prune old projects |
| **TTS generation** | On-demand is fine | Cache by content hash essential | Consider pre-warming cache for common voices |
| **Skill execution** | Sequential is fine | Parallel audio + visual generation | Agent parallelism becomes critical |
| **Template variety** | 1-2 templates sufficient | 3-5 templates needed | Continuous template expansion, community templates |

---

## Build Order (Dependency Analysis)

What to build first based on what depends on what.

```
Phase 1: Foundation (no dependencies)
  [ ] Design system token restructuring (add template types)
  [ ] Data contract types (pipeline/types.ts)
  [ ] Style template infrastructure (context + registry)
  [ ] Configuration system (defaults + platform presets)

Phase 2: Atomic Components (depends on Phase 1)
  [ ] Extract atomic components from existing composites
  [ ] Make all existing components style-context-aware
  [ ] Add new atomic components (AnimatedText, AnimatedNumber, etc.)

Phase 3: Scene Templates (depends on Phase 2)
  [ ] HeroScene, FeatureScene, CodeDemoScene templates
  [ ] Transition integration in scene templates
  [ ] Caption overlay component
  [ ] Audio overlay component

Phase 4: Pipeline Skills (depends on Phase 1 types)
  [ ] script-gen skill (Script JSON output)
  [ ] scene-breakdown skill (Script -> SceneList)
  [ ] component-map skill (description -> component + props)
  [ ] These can be built in parallel with Phase 2/3

Phase 5: Audio Pipeline (depends on Phase 3)
  [ ] audio-tts skill (Ollama TTS integration)
  [ ] audio-sync skill (adjust scene timing to audio)
  [ ] caption-gen skill (audio -> caption pages)
  [ ] Audio file management and caching

Phase 6: Composition & Render (depends on Phase 3 + 5)
  [ ] Data-driven composer (SceneList -> React tree)
  [ ] calculateMetadata for dynamic duration
  [ ] render-video skill
  [ ] First end-to-end workflow: tech-tutorial

Phase 7: Multi-Style Templates (depends on Phase 6)
  [ ] fast-code style template
  [ ] data-viz style template
  [ ] cinematic style template
  [ ] Template auto-selection based on content type

Phase 8: Multi-Format Support (depends on Phase 7)
  [ ] Short video workflow (9:16)
  [ ] Explainer workflow
  [ ] Platform-specific optimizations
  [ ] Batch rendering support
```

---

## Key Architectural Decisions

### 1. Data-Driven Composition over Hand-Coded Scenes

**Decision:** Compositions are assembled from SceneList JSON, not hand-coded.
**Rationale:** The system goal is "one topic in, video out." Hand-coded scenes require developer intervention for every video. Data-driven composition enables fully automated production.
**Tradeoff:** Less pixel-perfect control per-video, but the component library provides structured visual consistency.

### 2. Style Context over Direct Token Imports

**Decision:** Components read tokens from React context, not direct imports.
**Rationale:** Direct imports lock components to one visual style. Context enables runtime template switching without modifying any component code.
**Tradeoff:** Slightly more complex component implementation, but massive gains in template flexibility.

### 3. Local-First Pipeline over Cloud Services

**Decision:** All processing (TTS, rendering, asset generation) happens locally on M4 Pro.
**Rationale:** Zero marginal cost, no API keys to manage, no rate limits, full privacy. M4 Pro with 48GB RAM is more than capable for the workload.
**Tradeoff:** Render time scales linearly with video count. Cloud rendering is deferred to a later phase.

### 4. Skill-as-Prompt over Skill-as-Code

**Decision:** Skills are SKILL.md files (prompt + rules + examples), not executable code modules.
**Rationale:** This follows the CreatorOS vision. Skills are consumed by Claude as context, not executed as functions. This means the pipeline is orchestrated by Claude reading skill docs and generating code, not by a runtime pipeline runner.
**Tradeoff:** Less deterministic than a code pipeline. Quality depends on prompt engineering and Claude's ability to follow contracts. Mitigated by strict schema validation at each stage.

### 5. Zod Schema Validation at Skill Boundaries

**Decision:** Every data contract between skills has a Zod schema.
**Rationale:** Without validation, a malformed Script JSON silently corrupts the entire pipeline. Zod catches type errors at the boundary.
**Tradeoff:** Schemas must be maintained as data formats evolve. The investment pays off immediately in debug time saved.

---

## Sources

- Remotion skill rules (30 files in `skills/remotion/rules/`) -- HIGH confidence
- Existing codebase analysis (`src/`, `Root.tsx`, design system, components) -- HIGH confidence
- Project vision document (`想法.md`) -- HIGH confidence (primary source for architecture direction)
- PROJECT.md requirements -- HIGH confidence
- Remotion official documentation patterns (composition, sequencing, transitions, audio, captions) -- HIGH confidence
- CellCog video-cog skill (reference for multi-agent video production) -- MEDIUM confidence (informative but not directly used)
- code2animation skill (reference for CSS-variable timeline pattern) -- MEDIUM confidence (different approach, Remotion handles timeline natively)
