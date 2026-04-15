// componentCatalog.ts - Machine-readable component registry for LLM consumption
// Maps every Remotion content component to its props schema, content-type tags,
// description, and example usage.

import { z } from 'zod';

// ---------------------------------------------------------------------------
// ContentType - all 14 categories from CONTEXT.md decisions
// ---------------------------------------------------------------------------

export type ContentType =
  | 'hero'
  | 'section'
  | 'code'
  | 'list'
  | 'feature'
  | 'metric'
  | 'data'
  | 'comparison'
  | 'flow'
  | 'evolution'
  | 'knowledge'
  | 'transition'
  | 'subtitle'
  | 'product'
  | 'chart'
  | 'effect'
  | 'callout'
  | 'progress'
  | 'architecture'
  | 'engagement'
  | 'badge';

// ---------------------------------------------------------------------------
// ComponentCatalogEntry interface
// ---------------------------------------------------------------------------

export interface ComponentCatalogEntry {
  componentName: string;
  description: string;
  contentTypes: ContentType[];
  propsSchema: z.ZodType;
  requiredProps: string[];
  optionalProps: Record<string, unknown>;
  example: Record<string, unknown>;
  isFallback: boolean;
}

// ---------------------------------------------------------------------------
// Zod schemas for each component's props
// ---------------------------------------------------------------------------

const heroTitleSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  tags: z.array(z.string()).optional(),
  titleDelay: z.number().optional(),
  subtitleDelay: z.number().optional(),
  tagsDelay: z.number().optional(),
});

const sectionTitleSchema = z.object({
  title: z.string(),
  sectionNumber: z.number().optional(),
  description: z.string().optional(),
});

const codeTerminalSchema = z.object({
  code: z.string(),
  language: z
    .enum(['bash', 'json', 'javascript', 'typescript'])
    .optional(),
  filename: z.string().optional(),
  typingSpeed: z.number().optional(),
  lineDelay: z.number().optional(),
  showLineNumbers: z.boolean().optional(),
});

const listItemSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(),
});

const animatedListSchema = z.object({
  items: z.array(listItemSchema),
  variant: z.enum(['numbered', 'bulleted', 'card']).optional(),
  showCheck: z.boolean().optional(),
  startDelay: z.number().optional(),
});

const featureCardSchema = z.object({
  icon: z.string(),
  title: z.string(),
  description: z.string(),
  delay: z.number().optional(),
});

const featureGridSchema = z.object({
  features: z.array(
    z.object({
      icon: z.string(),
      title: z.string(),
      description: z.string(),
    }),
  ),
  columns: z.number().optional(),
  delay: z.number().optional(),
});

const metricCardSchema = z.object({
  value: z.number(),
  suffix: z.string().optional(),
  prefix: z.string().optional(),
  label: z.string(),
  description: z.string().optional(),
  delay: z.number().optional(),
});

const metricRowSchema = z.object({
  metrics: z.array(
    z.object({
      value: z.number(),
      label: z.string(),
    }),
  ),
});

const comparisonItemSchema = z.object({
  label: z.string(),
  description: z.string().optional(),
  color: z.string(),
  icon: z.string().optional(),
  details: z.array(z.string()).optional(),
});

const comparisonCardsSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  items: z.array(comparisonItemSchema),
  footer: z.string().optional(),
  highlightWords: z.record(z.string(), z.string()).optional(),
  layout: z.enum(['horizontal', 'vertical']).optional(),
  showParticles: z.boolean().optional(),
  startDelay: z.number().optional(),
});

const flowStepSchema = z.object({
  label: z.string(),
  description: z.string().optional(),
  status: z.enum(['complete', 'active', 'pending']),
  icon: z.string().optional(),
  color: z.string().optional(),
});

const processFlowSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  steps: z.array(flowStepSchema),
  direction: z.enum(['horizontal', 'vertical']).optional(),
  showProgress: z.boolean().optional(),
  startDelay: z.number().optional(),
  stepDelay: z.number().optional(),
});

const evolutionStageSchema = z.object({
  year: z.string(),
  name: z.string(),
  description: z.string().optional(),
  color: z.string().optional(),
  breakthrough: z.boolean().optional(),
  icon: z.string().optional(),
});

const evolutionTreeSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  stages: z.array(evolutionStageSchema),
  direction: z.enum(['horizontal', 'vertical']).optional(),
  showTimeline: z.boolean().optional(),
  startDelay: z.number().optional(),
  stageDelay: z.number().optional(),
});

const webNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.string().optional(),
  size: z.enum(['small', 'medium', 'large']).optional(),
  category: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
});

const webConnectionSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string().optional(),
  color: z.string().optional(),
  style: z.enum(['solid', 'dashed', 'dotted']).optional(),
});

const knowledgeWebSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  centerNode: webNodeSchema.optional(),
  surroundingNodes: z.array(webNodeSchema),
  connections: z.array(webConnectionSchema),
  showParticles: z.boolean().optional(),
  startDelay: z.number().optional(),
});

const tagItemSchema = z.object({
  text: z.string(),
  prefix: z.string().optional(),
});

const productInfoSchema = z.object({
  category: z.string(),
  name: z.string(),
  subtitle: z.string(),
  tags: z.array(tagItemSchema),
  featureTags: z.array(z.string()).optional(),
  featureList: z.array(z.string()).optional(),
});

const productIntroSchema = z.object({
  index: z.number(),
  totalCount: z.number().optional(),
  product: productInfoSchema,
  variant: z.enum(['icon', 'preview']),
  iconBgColor: z.string().optional(),
  showAudioWave: z.boolean().optional(),
  previewImage: z.string().optional(),
  rotatingTexts: z.array(z.string()).optional(),
  cornerTag: z.string().optional(),
  startDelay: z.number().optional(),
});

const causalNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.string(),
  x: z.number().optional(),
  y: z.number().optional(),
});

const causalEdgeSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string(),
  type: z.enum(['cause', 'fix', 'related', 'leadsTo']).optional(),
});

const causalGraphSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  highlightWords: z.record(z.string(), z.string()).optional(),
  nodes: z.array(causalNodeSchema).optional(),
  edges: z.array(causalEdgeSchema).optional(),
  quote: z
    .object({
      text: z.string(),
      source: z.string().optional(),
    })
    .optional(),
  showParticles: z.boolean().optional(),
  startDelay: z.number().optional(),
});

const tableColumnSchema = z.object({
  key: z.string(),
  title: z.string(),
  width: z.number().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
});

const dataTableSchema = z.object({
  columns: z.array(tableColumnSchema),
  data: z.array(z.record(z.string(), z.unknown())),
  highlightColumn: z.string().optional(),
  highlightRow: z.number().optional(),
  title: z.string().optional(),
  startDelay: z.number().optional(),
  rowDelay: z.number().optional(),
});

const highlightQuoteSchema = z.object({
  quote: z.string(),
  source: z.string().optional(),
  variant: z.enum(['primary', 'success', 'warning', 'info']).optional(),
  size: z.enum(['sm', 'md', 'lg']).optional(),
  startDelay: z.number().optional(),
  accentOnLeft: z.boolean().optional(),
});

const dataHighlightSchema = z.object({
  value: z.string(),
  label: z.string(),
  trend: z.string().optional(),
});

const typewriterTextSchema = z.object({
  text: z.string(),
  speed: z.number().optional(),
  cursorBlinkSpeed: z.number().optional(),
  showCursor: z.boolean().optional(),
  fontSize: z.number().optional(),
  color: z.string().optional(),
  fontFamily: z.string().optional(),
  startDelay: z.number().optional(),
  lineHeight: z.number().optional(),
  maxWidth: z.number().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
});

const typewriterSceneSchema = z.object({
  text: z.string(),
  title: z.string().optional(),
  speed: z.number().optional(),
  showCursor: z.boolean().optional(),
  startDelay: z.number().optional(),
});

const commentBubbleSchema = z.object({
  text: z.string(),
  startFrame: z.number(),
  duration: z.number().optional(),
  yPosition: z.number().optional(),
  direction: z.enum(['left', 'right']).optional(),
  variant: z
    .enum(['default', 'highlight', 'question', 'negative'])
    .optional(),
  avatar: z.string().optional(),
});

const subtitleWordSchema = z.object({
  text: z.string(),
  startFrame: z.number(),
  endFrame: z.number(),
});

const subtitleOverlaySchema = z.object({
  captions: z.array(subtitleWordSchema),
  mode: z.enum(['standard', 'karaoke']),
  style: z.enum(['bottom-center']).optional(),
  fontSize: z.number().optional(),
});

// Chart data schemas
const chartDataPointSchema = z.object({
  name: z.string(),
  value: z.number(),
});

const barChartCatalogSchema = z.object({
  data: z.array(chartDataPointSchema).min(1),
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  colors: z.array(z.string()).optional(),
  barRadius: z.number().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

const lineChartCatalogSchema = z.object({
  data: z.array(chartDataPointSchema).min(1),
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  color: z.string().optional(),
  lineWidth: z.number().optional(),
  showDots: z.boolean().optional(),
  showArea: z.boolean().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

const pieChartCatalogSchema = z.object({
  data: z.array(chartDataPointSchema).min(1),
  width: z.number().optional(),
  height: z.number().optional(),
  title: z.string().optional(),
  colors: z.array(z.string()).optional(),
  innerRadius: z.number().optional(),
  outerRadius: z.number().optional(),
  animationDuration: z.number().optional(),
  startDelay: z.number().optional(),
});

// Visual effect schemas
const threeSceneCatalogSchema = z.object({
  width: z.number().optional(),
  height: z.number().optional(),
  rotationSpeed: z.number().optional(),
  geometry: z.enum(['torusKnot', 'icosahedron', 'box']).optional(),
  color: z.string().optional(),
  metalness: z.number().optional(),
  roughness: z.number().optional(),
  backgroundColor: z.string().optional(),
  ambientIntensity: z.number().optional(),
  startDelay: z.number().optional(),
});

const motionBlurWrapperCatalogSchema = z.object({
  shutterAngle: z.number().optional(),
  samples: z.number().optional(),
});

const lightLeakOverlayCatalogSchema = z.object({
  intensity: z.number().optional(),
  seed: z.number().optional(),
  hueShift: z.number().optional(),
  startDelay: z.number().optional(),
});

const lottieAnimationCatalogSchema = z.object({
  animationData: z.record(z.string(), z.unknown()),
  width: z.number().optional(),
  height: z.number().optional(),
  loop: z.boolean().optional(),
  speed: z.number().optional(),
  startDelay: z.number().optional(),
});

// ParagraphText schema
const paragraphTextSchema = z.object({
  text: z.string(),
  maxWidth: z.number().optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  highlightWords: z.record(z.string(), z.string()).optional(),
  fontSize: z.number().optional(),
  startDelay: z.number().optional(),
});

// BadgeRow schema
const badgeItemSchema = z.object({
  label: z.string(),
  icon: z.string().optional(),
  variant: z.enum(['default', 'outline', 'filled']).optional(),
  color: z.string().optional(),
});

const badgeRowSchema = z.object({
  badges: z.array(badgeItemSchema).min(1),
  direction: z.enum(['horizontal', 'vertical']).optional(),
  startDelay: z.number().optional(),
});

// CalloutBox schema
const calloutBoxSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  variant: z.enum(['info', 'warning', 'success', 'error', 'tip']).optional(),
  icon: z.string().optional(),
  startDelay: z.number().optional(),
});

// DividerSlide schema
const dividerSlideSchema = z.object({
  label: z.string(),
  sectionNumber: z.number().optional(),
  variant: z.enum(['line', 'dots', 'gradient']).optional(),
  startDelay: z.number().optional(),
});

// ProgressBar schema
const progressBarSchema = z.object({
  label: z.string(),
  value: z.number(),
  max: z.number().optional(),
  suffix: z.string().optional(),
  color: z.string().optional(),
  height: z.number().optional(),
  showValue: z.boolean().optional(),
  variant: z.enum(['rounded', 'sharp', 'gradient']).optional(),
  startDelay: z.number().optional(),
});

// GaugeChart schema
const gaugeChartSchema = z.object({
  value: z.number(),
  max: z.number().optional(),
  label: z.string().optional(),
  suffix: z.string().optional(),
  color: z.string().optional(),
  size: z.number().optional(),
  thickness: z.number().optional(),
  showValue: z.boolean().optional(),
  startDelay: z.number().optional(),
});

// DonutChart schema
const donutChartSchema = z.object({
  data: z.array(z.object({ name: z.string(), value: z.number() })).min(1),
  title: z.string().optional(),
  centerLabel: z.string().optional(),
  centerValue: z.string().optional(),
  colors: z.array(z.string()).optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  innerRadius: z.number().optional(),
  outerRadius: z.number().optional(),
  startDelay: z.number().optional(),
});

// IconStat schema
const iconStatSchema = z.object({
  icon: z.string(),
  value: z.string(),
  label: z.string(),
  description: z.string().optional(),
  color: z.string().optional(),
  delay: z.number().optional(),
});

// LayeredStack schema
const layeredStackSchema = z.object({
  title: z.string().optional(),
  layers: z.array(z.object({
    label: z.string(),
    description: z.string().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
  })).min(1),
  direction: z.enum(['bottom-up', 'top-down']).optional(),
  showConnectors: z.boolean().optional(),
  startDelay: z.number().optional(),
});

// TreeDiagram schema
const treeNodeSchema: z.ZodType = z.lazy(() =>
  z.object({
    label: z.string(),
    children: z.array(treeNodeSchema).optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
  }),
);

const treeDiagramSchema = z.object({
  title: z.string().optional(),
  root: treeNodeSchema,
  direction: z.enum(['vertical', 'horizontal']).optional(),
  nodeWidth: z.number().optional(),
  nodeHeight: z.number().optional(),
  startDelay: z.number().optional(),
});

// KeyValueList schema
const keyValueListSchema = z.object({
  title: z.string().optional(),
  items: z.array(z.object({
    key: z.string(),
    value: z.string(),
    description: z.string().optional(),
    highlight: z.boolean().optional(),
  })).min(1),
  variant: z.enum(['table', 'card', 'compact']).optional(),
  startDelay: z.number().optional(),
});

// CodeDiff schema
const codeDiffSchema = z.object({
  filename: z.string().optional(),
  before: z.string(),
  after: z.string(),
  language: z.string().optional(),
  showLineNumbers: z.boolean().optional(),
  splitView: z.boolean().optional(),
  startDelay: z.number().optional(),
});

// SteppedTimeline schema
const steppedTimelineSchema = z.object({
  title: z.string().optional(),
  steps: z.array(z.object({
    time: z.string(),
    title: z.string(),
    description: z.string().optional(),
    icon: z.string().optional(),
    color: z.string().optional(),
  })).min(1),
  direction: z.enum(['horizontal', 'vertical']).optional(),
  startDelay: z.number().optional(),
});

// AccordionList schema
const accordionListSchema = z.object({
  title: z.string().optional(),
  items: z.array(z.object({
    question: z.string(),
    answer: z.string(),
    icon: z.string().optional(),
  })).min(1),
  expandIndex: z.number().optional(),
  startDelay: z.number().optional(),
});

// TabView schema
const tabViewSchema = z.object({
  title: z.string().optional(),
  tabs: z.array(z.object({
    label: z.string(),
    content: z.string(),
    icon: z.string().optional(),
  })).min(1),
  activeIndex: z.number().optional(),
  startDelay: z.number().optional(),
});

// ScoreCard schema
const scoreCardSchema = z.object({
  title: z.string().optional(),
  scores: z.array(z.object({
    label: z.string(),
    value: z.number(),
    maxValue: z.number().optional(),
    color: z.string().optional(),
  })).min(1),
  overallLabel: z.string().optional(),
  startDelay: z.number().optional(),
});

// ImageCaption schema
const imageCaptionSchema = z.object({
  imageUrl: z.string(),
  caption: z.string(),
  subcaption: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  objectFit: z.enum(['cover', 'contain']).optional(),
  startDelay: z.number().optional(),
});

// NetworkTopology schema
const networkTopologySchema = z.object({
  title: z.string().optional(),
  nodes: z.array(z.object({
    id: z.string(),
    label: z.string(),
    type: z.enum(['server', 'client', 'database', 'service', 'cloud']).optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    color: z.string().optional(),
  })).min(1),
  connections: z.array(z.object({
    from: z.string(),
    to: z.string(),
    label: z.string().optional(),
    style: z.enum(['solid', 'dashed']).optional(),
  })).min(1),
  width: z.number().optional(),
  height: z.number().optional(),
  startDelay: z.number().optional(),
});

// CountdownTimer schema
const countdownTimerSchema = z.object({
  target: z.string(),
  value: z.number(),
  unit: z.string().optional(),
  maxValue: z.number().optional(),
  label: z.string().optional(),
  color: z.string().optional(),
  size: z.number().optional(),
  startDelay: z.number().optional(),
});

// ---------------------------------------------------------------------------
// componentCatalog - the registry
// ---------------------------------------------------------------------------

export const componentCatalog: ComponentCatalogEntry[] = [
  {
    componentName: 'HeroTitle',
    description:
      'Opening title component with hero-scale text, optional subtitle, and tag pills. Used for video intros and chapter openings.',
    contentTypes: ['hero'],
    propsSchema: heroTitleSchema,
    requiredProps: ['title'],
    optionalProps: { subtitle: '', tags: [], titleDelay: 5, subtitleDelay: 25, tagsDelay: 45 },
    example: {
      title: 'Ollama Guide',
      subtitle: 'Local LLM',
      tags: ['AI', 'Open Source'],
    },
    isFallback: false,
  },
  {
    componentName: 'SectionTitle',
    description:
      'Section header with optional section number and description. Used as chapter dividers in video.',
    contentTypes: ['section'],
    propsSchema: sectionTitleSchema,
    requiredProps: ['title'],
    optionalProps: { sectionNumber: 1, description: '' },
    example: {
      title: 'Getting Started',
      sectionNumber: 1,
      description: 'Installation guide',
    },
    isFallback: false,
  },
  {
    componentName: 'CodeTerminal',
    description:
      'macOS-style terminal code display with syntax highlighting and line-by-line typing animation.',
    contentTypes: ['code'],
    propsSchema: codeTerminalSchema,
    requiredProps: ['code'],
    optionalProps: { language: 'bash', filename: '', typingSpeed: 1, lineDelay: 0, showLineNumbers: false },
    example: {
      code: 'npm install -g ollama',
      language: 'bash',
      filename: 'install.sh',
    },
    isFallback: false,
  },
  {
    componentName: 'AnimatedList',
    description:
      'Staggered entrance list with icons, supporting numbered, bulleted, and card variants.',
    contentTypes: ['list'],
    propsSchema: animatedListSchema,
    requiredProps: ['items'],
    optionalProps: { variant: 'card', showCheck: false, startDelay: 0 },
    example: {
      items: [
        { title: 'Fast', description: 'Quick inference', icon: 'zap' },
        { title: 'Secure', description: 'Local first', icon: 'lock' },
      ],
      variant: 'card',
    },
    isFallback: false,
  },
  {
    componentName: 'FeatureCard',
    description:
      'Single feature showcase card with icon, title, and description. Fallback component when no better match exists.',
    contentTypes: ['feature'],
    propsSchema: featureCardSchema,
    requiredProps: ['icon', 'title', 'description'],
    optionalProps: { delay: 0 },
    example: {
      icon: 'zap',
      title: 'Fast Inference',
      description: 'Quick response times',
    },
    isFallback: true,
  },
  {
    componentName: 'FeatureGrid',
    description:
      'Grid layout of FeatureCard components for showcasing multiple features side by side.',
    contentTypes: ['feature'],
    propsSchema: featureGridSchema,
    requiredProps: ['features'],
    optionalProps: { columns: 3, delay: 0 },
    example: {
      features: [{ icon: 'zap', title: 'Speed', description: 'Fast' }],
      columns: 3,
    },
    isFallback: false,
  },
  {
    componentName: 'MetricCard',
    description:
      'Data metric display with animated number counting and large typography.',
    contentTypes: ['metric'],
    propsSchema: metricCardSchema,
    requiredProps: ['value', 'label'],
    optionalProps: { suffix: '', prefix: '', description: '', delay: 0 },
    example: {
      value: 99.9,
      suffix: '%',
      label: 'Accuracy',
      description: 'Industry-leading precision',
    },
    isFallback: false,
  },
  {
    componentName: 'MetricRow',
    description:
      'Horizontal row of MetricCard components for side-by-side metric comparisons.',
    contentTypes: ['metric'],
    propsSchema: metricRowSchema,
    requiredProps: ['metrics'],
    optionalProps: {},
    example: {
      metrics: [
        { value: 99, label: 'Accuracy' },
        { value: 50, label: 'Speed' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'ComparisonCards',
    description:
      'Side-by-side comparison cards for contrasting two or more concepts, tools, or approaches.',
    contentTypes: ['comparison'],
    propsSchema: comparisonCardsSchema,
    requiredProps: ['items'],
    optionalProps: { title: '', subtitle: '', footer: '', highlightWords: {}, layout: 'horizontal', showParticles: true, startDelay: 0 },
    example: {
      title: 'Local vs Cloud',
      items: [
        { label: 'Local', description: 'Private', color: 'success' },
        { label: 'Cloud', description: 'Convenient', color: 'primary' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'ProcessFlow',
    description:
      'Step-by-step process visualization with horizontal or vertical flow and status indicators.',
    contentTypes: ['flow'],
    propsSchema: processFlowSchema,
    requiredProps: ['steps'],
    optionalProps: { title: '', subtitle: '', direction: 'horizontal', showProgress: true, startDelay: 0, stepDelay: 10 },
    example: {
      title: 'Pipeline',
      steps: [
        { label: 'Input', status: 'complete' },
        { label: 'Process', status: 'active' },
        { label: 'Output', status: 'pending' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'EvolutionTree',
    description:
      'Timeline-style visualization showing evolution or progression across stages with optional breakthrough markers.',
    contentTypes: ['evolution'],
    propsSchema: evolutionTreeSchema,
    requiredProps: ['stages'],
    optionalProps: { title: '', subtitle: '', direction: 'horizontal', showTimeline: true, startDelay: 0, stageDelay: 10 },
    example: {
      title: 'AI Evolution',
      stages: [
        { year: '2020', name: 'GPT-3' },
        { year: '2024', name: 'Qwen 3' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'KnowledgeWeb',
    description:
      'Network graph showing relationships between concepts, tools, or ideas with particle connections.',
    contentTypes: ['knowledge'],
    propsSchema: knowledgeWebSchema,
    requiredProps: ['surroundingNodes', 'connections'],
    optionalProps: { title: '', subtitle: '', centerNode: undefined, showParticles: true, startDelay: 0 },
    example: {
      title: 'AI Ecosystem',
      surroundingNodes: [{ id: '1', label: 'LLM' }],
      connections: [{ from: '1', to: '2' }],
    },
    isFallback: false,
  },
  {
    componentName: 'ProductIntro',
    description:
      'Product introduction page with two variants: icon-style for app/tool recommendations and preview-style for feature showcases.',
    contentTypes: ['product'],
    propsSchema: productIntroSchema,
    requiredProps: ['index', 'product', 'variant'],
    optionalProps: { totalCount: 4, iconBgColor: '#FF9500', showAudioWave: true, rotatingTexts: [], cornerTag: '', startDelay: 0 },
    example: {
      index: 1,
      product: {
        category: 'TTS',
        name: 'Kokoro',
        subtitle: 'Fast local TTS',
        tags: [{ text: 'Free' }],
      },
      variant: 'icon',
    },
    isFallback: false,
  },
  {
    componentName: 'CausalGraph',
    description:
      'Causal relationship diagram showing cause-effect chains between concepts with edge labels.',
    contentTypes: ['knowledge'],
    propsSchema: causalGraphSchema,
    requiredProps: [],
    optionalProps: { title: '', subtitle: '', highlightWords: {}, nodes: [], edges: [], quote: undefined, showParticles: true, startDelay: 0 },
    example: {
      title: 'Dependencies',
      nodes: [{ id: '1', label: 'GPU', color: 'primary' }],
      edges: [{ from: '1', to: '2', label: 'enables' }],
    },
    isFallback: false,
  },
  {
    componentName: 'DataTable',
    description:
      'Tabular data display with columns, rows, and optional row/column highlighting.',
    contentTypes: ['data'],
    propsSchema: dataTableSchema,
    requiredProps: ['columns', 'data'],
    optionalProps: { highlightColumn: '', highlightRow: -1, title: '', startDelay: 0, rowDelay: 5 },
    example: {
      columns: [{ key: 'name', title: 'Name' }],
      data: [{ name: 'Ollama' }],
    },
    isFallback: false,
  },
  {
    componentName: 'HighlightQuote',
    description:
      'Highlighted quote block with accent color variants and size options.',
    contentTypes: ['feature'],
    propsSchema: highlightQuoteSchema,
    requiredProps: ['quote'],
    optionalProps: { source: '', variant: 'primary', size: 'md', startDelay: 0, accentOnLeft: false },
    example: {
      quote: 'Local AI is the future',
      source: 'Expert',
      variant: 'primary',
    },
    isFallback: false,
  },
  {
    componentName: 'DataHighlight',
    description:
      'Compact data highlight showing a value with label and optional trend indicator.',
    contentTypes: ['data'],
    propsSchema: dataHighlightSchema,
    requiredProps: ['value', 'label'],
    optionalProps: { trend: '' },
    example: {
      value: '99.9%',
      label: 'Uptime',
      trend: 'up',
    },
    isFallback: false,
  },
  {
    componentName: 'TypewriterText',
    description:
      'Typewriter text effect with cursor blinking, suitable for code or text reveals.',
    contentTypes: ['code'],
    propsSchema: typewriterTextSchema,
    requiredProps: ['text'],
    optionalProps: { speed: 2, cursorBlinkSpeed: 30, showCursor: true, fontSize: 20, color: '#FFFFFF', fontFamily: 'monospace', startDelay: 0, lineHeight: 1.4, maxWidth: 800, align: 'left' },
    example: {
      text: 'Hello World',
      speed: 2,
      showCursor: true,
    },
    isFallback: false,
  },
  {
    componentName: 'TypewriterScene',
    description:
      'Full-scene typewriter effect with optional title header for code or command demonstrations.',
    contentTypes: ['code'],
    propsSchema: typewriterSceneSchema,
    requiredProps: ['text'],
    optionalProps: { title: '', speed: 2, showCursor: true, startDelay: 0 },
    example: {
      text: 'npm install ollama',
      title: 'Installation',
    },
    isFallback: false,
  },
  {
    componentName: 'CommentBubble',
    description:
      'Animated comment/danmaku bubble for showing user reactions, feedback, or annotations.',
    contentTypes: ['feature'],
    propsSchema: commentBubbleSchema,
    requiredProps: ['text', 'startFrame'],
    optionalProps: { duration: 150, yPosition: 50, direction: 'right', variant: 'default', avatar: '' },
    example: {
      text: 'This is amazing!',
      startFrame: 10,
      variant: 'highlight',
    },
    isFallback: false,
  },
  {
    componentName: 'SubtitleOverlay',
    description:
      'Subtitle overlay with standard and karaoke modes for voiceover synchronization.',
    contentTypes: ['subtitle'],
    propsSchema: subtitleOverlaySchema,
    requiredProps: ['captions', 'mode'],
    optionalProps: { style: 'bottom-center', fontSize: 24 },
    example: {
      captions: [{ text: 'Hello', startFrame: 0, endFrame: 30 }],
      mode: 'standard',
    },
    isFallback: false,
  },
  {
    componentName: 'BarChart',
    description:
      'Animated bar chart with growing bars driven by Remotion useCurrentFrame(). Accepts JSON data array [{name, value}], renders SVG bars with Apple-style color palette. Bars grow from zero to full height based on animation progress.',
    contentTypes: ['chart', 'data'],
    propsSchema: barChartCatalogSchema,
    requiredProps: ['data'],
    optionalProps: { width: 800, height: 500, title: '', colors: [], barRadius: 6, animationDuration: 30, startDelay: 0 },
    example: {
      data: [
        { name: 'React', value: 40 },
        { name: 'Vue', value: 30 },
        { name: 'Angular', value: 20 },
      ],
      title: 'Framework Popularity',
    },
    isFallback: false,
  },
  {
    componentName: 'LineChart',
    description:
      'Animated line chart with path-drawing effect driven by Remotion useCurrentFrame(). Accepts JSON data array [{name, value}], renders SVG line with progressive reveal and optional area fill. Stroke draws from left to right based on animation progress.',
    contentTypes: ['chart', 'data'],
    propsSchema: lineChartCatalogSchema,
    requiredProps: ['data'],
    optionalProps: { width: 800, height: 500, title: '', color: '#007AFF', lineWidth: 3, showDots: true, showArea: false, animationDuration: 30, startDelay: 0 },
    example: {
      data: [
        { name: 'Jan', value: 100 },
        { name: 'Feb', value: 150 },
        { name: 'Mar', value: 200 },
      ],
      title: 'Monthly Growth',
      showDots: true,
    },
    isFallback: false,
  },
  {
    componentName: 'PieChart',
    description:
      'Animated pie chart with expanding slices driven by Remotion useCurrentFrame() and spring(). Accepts JSON data array [{name, value}], renders SVG pie/donut chart with organic spring-based expansion from center. Supports innerRadius for donut mode.',
    contentTypes: ['chart', 'data'],
    propsSchema: pieChartCatalogSchema,
    requiredProps: ['data'],
    optionalProps: { width: 800, height: 500, title: '', colors: [], innerRadius: 0, outerRadius: 180, animationDuration: 30, startDelay: 0 },
    example: {
      data: [
        { name: 'Direct', value: 40 },
        { name: 'Organic', value: 35 },
        { name: 'Referral', value: 25 },
      ],
      title: 'Traffic Sources',
    },
    isFallback: false,
  },
  {
    componentName: 'ThreeScene',
    description:
      '3D scene rendering with rotating geometry (torus knot, icosahedron, or box) using Three.js via @remotion/three. Features metallic material, spring entrance animation, and frame-driven rotation.',
    contentTypes: ['effect'],
    propsSchema: threeSceneCatalogSchema,
    requiredProps: [],
    optionalProps: { width: 1920, height: 1080, rotationSpeed: 0.5, geometry: 'torusKnot', color: '#007AFF', metalness: 0.8, roughness: 0.2, backgroundColor: '#000000', ambientIntensity: 0.4, startDelay: 0 },
    example: {
      geometry: 'torusKnot',
      rotationSpeed: 0.5,
      color: '#007AFF',
    },
    isFallback: false,
  },
  {
    componentName: 'MotionBlurWrapper',
    description:
      'Motion blur effect wrapper that applies camera-based motion blur to animated children. Wraps any Remotion component to add natural blur trails during movement.',
    contentTypes: ['effect'],
    propsSchema: motionBlurWrapperCatalogSchema,
    requiredProps: [],
    optionalProps: { shutterAngle: 180, samples: 10 },
    example: {
      shutterAngle: 180,
      samples: 10,
    },
    isFallback: false,
  },
  {
    componentName: 'LightLeakOverlay',
    description:
      'Cinematic light leak overlay effect using WebGL rendering via @remotion/light-leaks. Adds organic light flares with adjustable intensity, seed, and hue shift. Overlay only (pointer-events none).',
    contentTypes: ['effect'],
    propsSchema: lightLeakOverlayCatalogSchema,
    requiredProps: [],
    optionalProps: { intensity: 0.5, seed: 1, hueShift: 0, startDelay: 0 },
    example: {
      intensity: 0.5,
      seed: 1,
    },
    isFallback: false,
  },
  {
    componentName: 'LottieAnimation',
    description:
      'Lottie animation player that renders Lottie JSON files frame-synchronized with Remotion. Supports playback rate control, loop mode, and spring entrance animation. Use for complex pre-built animations from After Effects.',
    contentTypes: ['effect'],
    propsSchema: lottieAnimationCatalogSchema,
    requiredProps: ['animationData'],
    optionalProps: { width: 400, height: 400, loop: false, speed: 1, startDelay: 0 },
    example: {
      animationData: { v: '5.7.4', fr: 30, ip: 0, op: 60, w: 200, h: 200, layers: [] },
      speed: 1,
    },
    isFallback: false,
  },
  {
    componentName: 'ParagraphText',
    description:
      'Multi-line body text with fade-in and slide-up animation. Supports word-level highlighting with custom colors. The foundational text block for video content paragraphs.',
    contentTypes: ['feature', 'callout'],
    propsSchema: paragraphTextSchema,
    requiredProps: ['text'],
    optionalProps: { maxWidth: 1200, align: 'center', highlightWords: {}, fontSize: 20, startDelay: 0 },
    example: {
      text: 'Local AI models provide privacy, speed, and offline capability for modern applications.',
      align: 'center',
      highlightWords: { privacy: '#34C759', speed: '#FF9500' },
    },
    isFallback: false,
  },
  {
    componentName: 'BadgeRow',
    description:
      'Row or column of badge/tag/chip elements with staggered spring pop-in animation. Supports default (outline), outline, and filled variants with optional icons.',
    contentTypes: ['badge', 'engagement'],
    propsSchema: badgeRowSchema,
    requiredProps: ['badges'],
    optionalProps: { direction: 'horizontal', startDelay: 0 },
    example: {
      badges: [
        { label: 'Open Source', variant: 'filled', color: '#007AFF' },
        { label: 'Local First', variant: 'outline' },
        { label: 'Free', variant: 'default' },
      ],
      direction: 'horizontal',
    },
    isFallback: false,
  },
  {
    componentName: 'CalloutBox',
    description:
      'Alert/callout box for warnings, tips, key takeaways, and important notes. Features a colored left border, variant-specific icon, and slide-in animation.',
    contentTypes: ['callout', 'feature'],
    propsSchema: calloutBoxSchema,
    requiredProps: ['title'],
    optionalProps: { description: '', variant: 'info', icon: '', startDelay: 0 },
    example: {
      title: 'Important Note',
      description: 'Always back up your data before upgrading.',
      variant: 'warning',
    },
    isFallback: false,
  },
  {
    componentName: 'DividerSlide',
    description:
      'Minimal section divider with animated separator. Supports line, dots, and gradient variants. Used as visual breaks between video sections.',
    contentTypes: ['section', 'progress'],
    propsSchema: dividerSlideSchema,
    requiredProps: ['label'],
    optionalProps: { sectionNumber: undefined, variant: 'line', startDelay: 0 },
    example: {
      label: 'Getting Started',
      sectionNumber: 2,
      variant: 'gradient',
    },
    isFallback: false,
  },
  {
    componentName: 'ProgressBar',
    description:
      'Animated progress bar with fill animation and optional value display. Supports rounded, sharp, and gradient variants. Ideal for completion status, scores, and ratings.',
    contentTypes: ['progress', 'metric'],
    propsSchema: progressBarSchema,
    requiredProps: ['label', 'value'],
    optionalProps: { max: 100, suffix: '%', color: '', height: 24, showValue: true, variant: 'rounded', startDelay: 0 },
    example: {
      label: 'Test Coverage',
      value: 92,
      max: 100,
      color: '#34C759',
    },
    isFallback: false,
  },
  {
    componentName: 'GaugeChart',
    description:
      'Semi-circular gauge/arc chart for displaying a single percentage or score value. Features spring-animated arc fill with glow effect and center value display.',
    contentTypes: ['metric', 'chart'],
    propsSchema: gaugeChartSchema,
    requiredProps: ['value'],
    optionalProps: { max: 100, label: '', suffix: '%', color: '', size: 300, thickness: 20, showValue: true, startDelay: 0 },
    example: {
      value: 85,
      max: 100,
      label: 'Performance Score',
      suffix: '%',
    },
    isFallback: false,
  },
  {
    componentName: 'DonutChart',
    description:
      'Donut/ring chart showing proportions with a hollow center. Supports center label for displaying totals or key metrics. Uses Recharts with spring expansion animation.',
    contentTypes: ['chart', 'data'],
    propsSchema: donutChartSchema,
    requiredProps: ['data'],
    optionalProps: { title: '', centerLabel: '', centerValue: '', colors: [], width: 1000, height: 700, innerRadius: 120, outerRadius: 200, startDelay: 0 },
    example: {
      data: [
        { name: 'Frontend', value: 45 },
        { name: 'Backend', value: 30 },
        { name: 'DevOps', value: 25 },
      ],
      title: 'Team Allocation',
      centerLabel: 'Total',
      centerValue: '100',
    },
    isFallback: false,
  },
  {
    componentName: 'IconStat',
    description:
      'Quick stat card with icon, large value, label, and optional description. Features spring pop-in animation and glass-morphism card style. Use for displaying key metrics with visual icons.',
    contentTypes: ['metric', 'data'],
    propsSchema: iconStatSchema,
    requiredProps: ['icon', 'value', 'label'],
    optionalProps: { description: '', color: '', delay: 0 },
    example: {
      icon: 'rocket',
      value: '3.2s',
      label: 'Startup Time',
      description: 'Cold start average',
    },
    isFallback: false,
  },
  {
    componentName: 'LayeredStack',
    description:
      'Layered architecture diagram showing stacked horizontal layers (bottom-up or top-down). Ideal for tech stack visualization, network protocol layers, and system architecture. Layers animate in sequentially with expanding width.',
    contentTypes: ['architecture', 'flow'],
    propsSchema: layeredStackSchema,
    requiredProps: ['layers'],
    optionalProps: { title: '', direction: 'bottom-up', showConnectors: true, startDelay: 0 },
    example: {
      title: 'Web Architecture',
      layers: [
        { label: 'Browser', description: 'Client-side' },
        { label: 'CDN / Nginx', description: 'Reverse proxy' },
        { label: 'API Server', description: 'Node.js' },
        { label: 'Redis', description: 'Cache layer' },
        { label: 'PostgreSQL', description: 'Database' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'TreeDiagram',
    description:
      'Hierarchical tree diagram for file trees, dependency trees, organizational structures. Nodes animate in with staggered spring effect and connecting lines.',
    contentTypes: ['architecture', 'data'],
    propsSchema: treeDiagramSchema,
    requiredProps: ['root'],
    optionalProps: { title: '', direction: 'vertical', nodeWidth: 140, nodeHeight: 40, startDelay: 0 },
    example: {
      title: 'Project Structure',
      root: {
        label: 'src/',
        children: [
          { label: 'components/', children: [{ label: 'Header.tsx' }, { label: 'Footer.tsx' }] },
          { label: 'pages/', children: [{ label: 'index.tsx' }] },
          { label: 'utils/', children: [{ label: 'helpers.ts' }] },
        ],
      },
    },
    isFallback: false,
  },
  {
    componentName: 'KeyValueList',
    description:
      'Key-value pair display for configuration, environment variables, settings. Supports table, card, and compact variants. Highlighted items get accent color treatment.',
    contentTypes: ['data', 'code'],
    propsSchema: keyValueListSchema,
    requiredProps: ['items'],
    optionalProps: { title: '', variant: 'table', startDelay: 0 },
    example: {
      title: 'Configuration',
      items: [
        { key: 'PORT', value: '3000', description: 'Server port' },
        { key: 'NODE_ENV', value: 'production', highlight: true },
        { key: 'DB_HOST', value: 'localhost:5432' },
      ],
      variant: 'card',
    },
    isFallback: false,
  },
  {
    componentName: 'CodeDiff',
    description:
      'Code diff/patch view showing before and after changes with line-by-line animation. Removed lines in red, added lines in green. macOS terminal styling with dot header.',
    contentTypes: ['code', 'comparison'],
    propsSchema: codeDiffSchema,
    requiredProps: ['before', 'after'],
    optionalProps: { filename: '', language: '', showLineNumbers: true, splitView: false, startDelay: 0 },
    example: {
      filename: 'package.json',
      before: '"version": "1.0.0"',
      after: '"version": "2.0.0"',
    },
    isFallback: false,
  },
  {
    componentName: 'SteppedTimeline',
    description:
      'Timeline with time-labeled steps showing progression of events, tutorial phases, or historical milestones. Supports horizontal and vertical layouts with animated node dots and connecting lines.',
    contentTypes: ['evolution', 'flow'],
    propsSchema: steppedTimelineSchema,
    requiredProps: ['steps'],
    optionalProps: { title: '', direction: 'vertical', startDelay: 0 },
    example: {
      title: 'Release Timeline',
      steps: [
        { time: '2024-Q1', title: 'Alpha', description: 'Internal testing' },
        { time: '2024-Q2', title: 'Beta', description: 'Public preview' },
        { time: '2024-Q3', title: 'GA', description: 'General availability' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'AccordionList',
    description:
      'FAQ-style expandable list with one item expanded by default. Features numbered indicators, slide-in animation, and highlighted active item. Ideal for Q&A, tips, and expandable details.',
    contentTypes: ['list', 'callout'],
    propsSchema: accordionListSchema,
    requiredProps: ['items'],
    optionalProps: { title: '', expandIndex: 0, startDelay: 0 },
    example: {
      title: 'Common Questions',
      items: [
        { question: 'How to install?', answer: 'Run npm install -g tool' },
        { question: 'Is it free?', answer: 'Yes, MIT licensed.' },
      ],
      expandIndex: 0,
    },
    isFallback: false,
  },
  {
    componentName: 'TabView',
    description:
      'Tabbed content switcher showing one tab active at a time. Use for comparing perspectives, multi-language code, or categorized content. Active tab has accent underline and highlight background.',
    contentTypes: ['comparison', 'data'],
    propsSchema: tabViewSchema,
    requiredProps: ['tabs'],
    optionalProps: { title: '', activeIndex: 0, startDelay: 0 },
    example: {
      title: 'Installation Methods',
      tabs: [
        { label: 'npm', content: 'npm install package' },
        { label: 'yarn', content: 'yarn add package' },
        { label: 'pnpm', content: 'pnpm add package' },
      ],
      activeIndex: 0,
    },
    isFallback: false,
  },
  {
    componentName: 'ScoreCard',
    description:
      'Rating/evaluation card with multiple scored dimensions and animated progress bars. Shows individual scores and an overall total. Ideal for reviews, comparisons, and assessments.',
    contentTypes: ['metric', 'comparison'],
    propsSchema: scoreCardSchema,
    requiredProps: ['scores'],
    optionalProps: { title: '', overallLabel: '总分', startDelay: 0 },
    example: {
      title: 'Framework Rating',
      scores: [
        { label: 'Performance', value: 9, maxValue: 10 },
        { label: 'DX', value: 8.5, maxValue: 10 },
        { label: 'Ecosystem', value: 9.2, maxValue: 10 },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'ImageCaption',
    description:
      'Image display with caption and optional subcaption. Features zoom-in entrance animation, border styling, and delayed caption fade-in. Use for screenshots, diagrams, and visual references.',
    contentTypes: ['feature', 'data'],
    propsSchema: imageCaptionSchema,
    requiredProps: ['imageUrl', 'caption'],
    optionalProps: { subcaption: '', width: 1200, height: 720, objectFit: 'contain', startDelay: 0 },
    example: {
      imageUrl: 'https://example.com/screenshot.png',
      caption: 'Dashboard Overview',
      subcaption: 'v2.0 release',
    },
    isFallback: false,
  },
  {
    componentName: 'NetworkTopology',
    description:
      'Network/system topology diagram with nodes and labeled connections. Nodes auto-layout if positions not specified. Animated line drawing and node pop-in. Ideal for infrastructure, architecture, and system diagrams.',
    contentTypes: ['architecture', 'knowledge'],
    propsSchema: networkTopologySchema,
    requiredProps: ['nodes', 'connections'],
    optionalProps: { title: '', width: 1200, height: 600, startDelay: 0 },
    example: {
      title: 'Microservices Architecture',
      nodes: [
        { id: 'gateway', label: 'API Gateway', type: 'service' },
        { id: 'user', label: 'User Service', type: 'service' },
        { id: 'db', label: 'Database', type: 'database' },
      ],
      connections: [
        { from: 'gateway', to: 'user', label: 'REST' },
        { from: 'user', to: 'db', label: 'TCP' },
      ],
    },
    isFallback: false,
  },
  {
    componentName: 'CountdownTimer',
    description:
      'Circular countdown display with animated ring progress and large center value. Shows remaining days/hours/minutes with a unit label and optional description. Ideal for launch countdowns and milestone tracking.',
    contentTypes: ['metric', 'engagement'],
    propsSchema: countdownTimerSchema,
    requiredProps: ['target', 'value'],
    optionalProps: { unit: '天', maxValue: undefined, label: '', color: '', size: 280, startDelay: 0 },
    example: {
      target: '发布倒计时',
      value: 14,
      unit: '天',
      label: '距离正式发布还有两周',
    },
    isFallback: false,
  },
];

// ---------------------------------------------------------------------------
// catalogToPromptText - serialize catalog for LLM prompt embedding
// ---------------------------------------------------------------------------

export function catalogToPromptText(
  catalog?: ComponentCatalogEntry[],
): string {
  const entries = catalog ?? componentCatalog;
  return entries
    .map((entry) => {
      const schemaObj = z.toJSONSchema(entry.propsSchema) as {
        properties?: Record<
          string,
          { type?: string; description?: string }
        >;
        required?: string[];
      };
      const propsDesc = Object.entries(schemaObj.properties ?? {})
        .map(([key, val]) => {
          const req = entry.requiredProps.includes(key)
            ? ' (required)'
            : ' (optional)';
          return `${key}${req}: ${val.type ?? 'any'}`;
        })
        .join(', ');
      return [
        `### ${entry.componentName}`,
        `Description: ${entry.description}`,
        `Types: ${entry.contentTypes.join(', ')}`,
        `Props: ${propsDesc}`,
        `Example: ${JSON.stringify(entry.example)}`,
      ].join('\n');
    })
    .join('\n\n');
}

// ---------------------------------------------------------------------------
// getCatalogEntry - lookup by component name
// ---------------------------------------------------------------------------

export function getCatalogEntry(
  name: string,
): ComponentCatalogEntry | undefined {
  return componentCatalog.find(
    (entry) => entry.componentName === name,
  );
}
