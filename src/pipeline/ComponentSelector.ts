import { toJSONSchema } from "zod";
import { LlmClient } from "./LlmClient";
import type { VideoScript } from "./schemas/VideoScriptSchema";
import { SceneListSchema } from "./schemas/SceneListSchema";
import {
  catalogToPromptText,
  getCatalogEntry,
} from "../components/new/componentCatalog";
import type { SceneList } from "./schemas/SceneListSchema";

/**
 * Extract the first numeric value from a text string.
 * Matches integers, decimals, and percentages like "85%", "1.2秒", "40%".
 */
function extractNumber(text: string): number | null {
  const match = text.match(/(\d+\.?\d*)/);
  return match ? parseFloat(match[1]) : null;
}

/**
 * LLM-driven component selection pipeline tool.
 *
 * Takes a VideoScript and component catalog, sends a single LLM call,
 * and outputs a validated SceneList mapping each segment to a component
 * with configured props.
 */
export class ComponentSelector {
  private readonly llmClient: LlmClient;
  private readonly maxRetries: number;

  /** Maps a component to a suitable visual alternative for diversity enforcement. */
  private static readonly ALTERNATIVE_COMPONENT_MAP: Record<string, string> = {
    "MetricCard": "MetricRow",
    "MetricRow": "MetricCard",
    "FeatureCard": "AnimatedList",
    "AnimatedList": "FeatureCard",
    "FeatureGrid": "AnimatedList",
    "CodeTerminal": "TypewriterScene",
    "TypewriterScene": "CodeTerminal",
    "ComparisonCards": "DataTable",
    "DataTable": "ComparisonCards",
    "HighlightQuote": "CommentBubble",
    "CommentBubble": "HighlightQuote",
    "CausalGraph": "KnowledgeWeb",
    "KnowledgeWeb": "CausalGraph",
    "BarChart": "LineChart",
    "LineChart": "BarChart",
    "EvolutionTree": "ProcessFlow",
    "ProcessFlow": "EvolutionTree",
    "ParagraphText": "CalloutBox",
    "CalloutBox": "ParagraphText",
    "BadgeRow": "FeatureGrid",
    "DividerSlide": "SectionTitle",
  };

  constructor(llmClient: LlmClient, maxRetries: number = 1) {
    this.llmClient = llmClient;
    this.maxRetries = maxRetries;
  }

  /**
   * Extract a short, meaningful title from Chinese text.
   * Tries to find a complete phrase (up to 20 chars) that makes sense on its own.
   */
  private static extractTitle(text: string): string {
    // Remove speaker prefix
    let clean = text.replace(/^[男女]：\s*/, "");
    // Skip common dialogue fillers that make bad titles
    const fillers = [
      /^(没错|对|是的|好的|哇|哦|嗯|你知道吗|说起来|说到这个|那|其实|所以|接下来|那么)[，,！!？?。…\s]*/,
      /^(我之前|我最近|我上次|我觉得|我认为|在我看来|说实话|老实说)[，,]*\s*/,
    ];
    for (const filler of fillers) {
      clean = clean.replace(filler, "");
    }
    // Try first meaningful clause
    const firstClause = clean.split(/[，。、！？；]/)[0]?.trim() ?? clean;
    // Limit to 20 chars
    return firstClause.slice(0, 20) || "技术解析";
  }

  /**
   * Extract key points from Chinese narration as complete, meaningful phrases.
   * Returns items with full short phrases rather than truncated fragments.
   */
  private static extractKeyPoints(
    narration: string,
    visualDescription: string,
    maxItems: number = 4,
  ): Array<{ title: string; description: string; icon: string }> {
    const clean = narration.replace(/^[男女]：\s*/, "");
    // Split on Chinese/English sentence boundaries
    const clauses = clean
      .split(/[。！？]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2);

    const ICONS = ["zap", "bot", "terminal", "code", "database", "network"] as const;

    return clauses.slice(0, maxItems).map((clause, i) => {
      // For title: use first sub-clause (before comma) if short enough, or truncate to 15 chars
      const subClauses = clause.split(/[，,；;]/).map((s) => s.trim());
      const title = subClauses.length > 1 && subClauses[0].length <= 15
        ? subClauses[0]
        : clause.slice(0, 15);
      // For description: rest of the clause or visual description
      const desc = clause.length > title.length
        ? clause.slice(title.length).replace(/^[，,；;、]/, "").trim().slice(0, 50)
        : visualDescription.slice(0, 50);

      return {
        title,
        description: desc || "详见视频内容",
        icon: ICONS[i % ICONS.length],
      };
    });
  }

  /**
   * Build the system prompt containing catalog text and selection instructions.
   */
  private buildSystemPrompt(): string {
    return [
      "You are a professional video production assistant creating visually rich scenes for a tech video.",
      "You MUST generate HIGH-QUALITY props with COMPLETE, MEANINGFUL content for each component.",
      "",
      "## Available Components",
      catalogToPromptText(),
      "",
      "## Critical Rules",
      "1. For each segment, choose the most appropriate component from the catalog above.",
      "2. Props MUST be derived from the segment's narration and visualDescription — NEVER output raw narration text as props.",
      "3. Output a JSON object with a \"scenes\" array. Each scene: segmentIndex (0-based), componentName, props, and optionally transition (\"fade\"|\"slide\"|\"wipe\"|\"curtain\"|\"zoom\").",
      "4. Scene count MUST exactly match segment count.",
      "5. Props must match the component's schema. Use the example as a guide.",
      "",
      "## Component-Specific Requirements",
      "### HeroTitle: title = concise topic (≤15 chars), subtitle = one-sentence summary (≤30 chars), tags = 2-3 keyword phrases (each ≤10 chars). NEVER use narration text as title — use the video's topic/title instead.",
      "### ComparisonCards: MUST extract MEANINGFUL contrast dimensions from the narration. Each item.label = a concept/tool name (≤8 chars), each item.description = concrete characteristics of THAT specific item (15-40 chars). Example: if narration compares 'Superpowers vs GSD', items should be [{label:'Superpowers', description:'强制工作流，TDD驱动', color:'primary'}, {label:'GSD', description:'上下文工程，规格驱动', color:'success'}]. NEVER put the same text in both label and description.",
      "### CodeTerminal: code must be ACTUAL programming code (Python/JS/bash), NOT narration text. Generate realistic code that illustrates the concept discussed. language must match code content.",
      "### FeatureGrid: 3-6 features with concise titles (≤10 chars) that are NOUN PHRASES (e.g., '强制工作流', '上下文管理'), NOT sentence fragments (e.g., '那 ECC 呢'). descriptions should explain the feature (15-40 chars each).",
      "### ProcessFlow: 3-5 steps with COMPLETE step labels that are ACTION VERBS or NOUN PHRASES (8-20 chars each, e.g., '创建任务', '优先级排序'). Use status: complete/active/pending to show progress.",
      "### MetricCard: value = realistic number, label = concise metric name (≤10 chars).",
      "### MetricRow: 3-4 metrics with distinct labels and varied values.",
      "### BarChart/LineChart: 3-6 data points with SHORT labels (2-6 chars, e.g. 'React', '响应速度') and realistic values. Title = concise chart title. Labels MUST be concept names or metric names, NOT narration fragments.",
      "### DataTable: 3-4 columns with meaningful headers, 3-5 rows with ALL cells filled with real content (no empty strings).",
      "### CausalGraph: 3-5 nodes with short labels (2-6 chars) and 2-4 edges showing relationships. NEVER output just 1 node.",
      "### ProductIntro: product.name = product/concept name, subtitle = one-line description, tags = keyword objects with 'text' field.",
      "### HighlightQuote: quote = a key insight (15-50 chars), source = speaker name if applicable.",
      "### TypewriterScene: text = actual code or command, title = concise label.",
      "### CommentBubble: text = short reaction or insight (≤30 chars).",
      "",
      "## Diversity Rule",
      "Do NOT use the same component type for consecutive scenes. Vary the visual presentation.",
      "",
      "## Chinese Content Rules",
      "- NEVER put raw narration into props. Always SUMMARIZE and RESTRUCTURE content for visual display.",
      "- Titles should be concise key phrases, not sentence fragments.",
      "- Descriptions should be complete short sentences or noun phrases.",
      "- Tags should be keyword-style (2-6 chars each).",
    ].join("\n");
  }

  /**
   * Build the user prompt from a VideoScript.
   */
  private buildUserPrompt(script: VideoScript): string {
    return (
      "Select components for this video script:\n\n" +
      JSON.stringify(script, null, 2)
    );
  }

  /**
   * Build fallback props from a script segment when LLM-provided props fail validation.
   *
   * Generates contextually appropriate props based on segment narration
   * and visual description, rather than using hardcoded examples.
   */
  private buildFallbackProps(
    componentName: string,
    segment: VideoScript["segments"][number],
  ): Record<string, unknown> {
    // VISUAL-02: Use structured visualData when available (per D-05)
    const vd = segment.visualData;
    if (vd) {
      switch (vd.kind) {
        case "metric":
          if (componentName === "MetricCard") {
            return { value: vd.value, suffix: vd.suffix ?? "", label: vd.label };
          }
          if (componentName === "MetricRow") {
            return { metrics: [{ value: vd.value, label: vd.label, suffix: vd.suffix ?? "" }] };
          }
          break;
        case "code":
          if (componentName === "CodeTerminal") {
            return { code: vd.code, language: vd.language, typingSpeed: 1 };
          }
          break;
        case "table":
          if (componentName === "DataTable") {
            return {
              columns: vd.headers.map((h, i) => ({ key: `col-${i}`, title: h })),
              data: vd.rows.map(row =>
                Object.fromEntries(row.map((val, i) => [`col-${i}`, val]))
              ),
            };
          }
          break;
        case "heading":
          if (componentName === "SectionTitle") {
            return { title: vd.text };
          }
          if (componentName === "HeroTitle") {
            return { title: vd.text, subtitle: segment.visualDescription.slice(0, 40) };
          }
          break;
      }
      // visualData kind did not match component -- fall through to text-based fallback below
    }

    // Existing text-based fallback — generate richer content from narration
    // Strip speaker prefix (男：/女：) as a safety net — primary stripping is in VideoPipeline
    const cleanNarration = segment.narration.replace(/^[男女]：\s*/, "");

    // Smart sentence splitting: split on Chinese/English sentence boundaries
    const sentences = cleanNarration
      .split(/[。！？]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 2);

    // Extract a concise title from first sentence
    const title = ComponentSelector.extractTitle(cleanNarration);
    // Full first sentence as description (up to 60 chars)
    const description = sentences[0]?.slice(0, 60) ?? segment.visualDescription.slice(0, 60);
    // Visual description as secondary source
    const visualDesc = segment.visualDescription.slice(0, 60);

    // Extract key points for list/grid items
    const keyPoints = ComponentSelector.extractKeyPoints(cleanNarration, visualDesc, 6);

    // For comparison: extract two opposing/contrasting ideas from narration
    const comparisonItems = this.buildComparisonItems(cleanNarration, sentences);

    // For charts: generate data points from narration themes
    const chartData = this.buildChartData(cleanNarration, sentences);

    // For process flow: extract sequential steps
    const processSteps = this.buildProcessSteps(cleanNarration, sentences);

    // For causal graph: build a meaningful node-edge structure
    const causalData = this.buildCausalGraph(cleanNarration, sentences);

    // For data table: build structured data
    const tableData = this.buildTableData(cleanNarration, sentences);

    // Topic keywords for tags
    const topicKeywords = sentences
      .flatMap((s) => s.split(/[，,；;]/).map((p) => p.trim()))
      .filter((p) => p.length >= 2 && p.length <= 8)
      .slice(0, 4);

    switch (componentName) {
      case "HeroTitle":
        return {
          title,
          subtitle: description.slice(0, 40),
          tags: topicKeywords.length > 0 ? topicKeywords : ["AI", "技术解析"],
        };
      case "SectionTitle":
        return {
          title,
          sectionNumber: 1,
          description: visualDesc,
        };
      case "CodeTerminal": {
        // NEVER put narration as code - generate a pseudo-code summary instead
        const pseudoCode = this.generatePseudoCode(cleanNarration, segment.visualDescription);
        return {
          code: pseudoCode,
          language: "python" as const,
          typingSpeed: 1,
        };
      }
      case "AnimatedList":
        return {
          items: keyPoints.slice(0, 5).map((p) => ({
            title: p.title,
            description: p.description,
            icon: p.icon,
          })),
          variant: "card",
        };
      case "FeatureCard":
        return {
          icon: "zap",
          title,
          description: description || visualDesc,
        };
      case "FeatureGrid":
        return {
          features: keyPoints.slice(0, 6).map((p) => ({
            icon: p.icon,
            title: p.title,
            description: p.description,
          })),
          columns: Math.min(keyPoints.length, 3),
        };
      case "MetricCard":
        return {
          value: extractNumber(cleanNarration) ?? 85,
          suffix: "%",
          label: title,
          description: visualDesc,
        };
      case "MetricRow": {
        const metrics = sentences.slice(0, 4).map((s, i) => {
          const shortLabel = s.split(/[，,]/)[0]?.trim().slice(0, 10) ?? `指标${i + 1}`;
          return {
            value: extractNumber(s) ?? (75 + i * 8),
            label: shortLabel,
            suffix: i % 2 === 0 ? "%" : "ms",
          };
        });
        return {
          metrics: metrics.length > 0 ? metrics : [{ value: 85, label: title, suffix: "%" }],
        };
      }
      case "ComparisonCards":
        return {
          title,
          items: comparisonItems,
        };
      case "ProcessFlow":
        return {
          title,
          steps: processSteps,
        };
      case "ProductIntro": {
        const tags = topicKeywords.length > 0
          ? topicKeywords.map((t) => ({ text: t }))
          : [{ text: "AI" }, { text: "技术" }];
        return {
          index: 1,
          product: {
            category: "",
            name: title,
            subtitle: visualDesc.slice(0, 40),
            tags,
          },
          variant: "icon",
        };
      }
      case "TypewriterScene": {
        const codeText = this.generatePseudoCode(cleanNarration, segment.visualDescription);
        return {
          text: codeText,
          title,
          speed: 2,
        };
      }
      case "CommentBubble":
        return {
          text: (sentences[0] ?? title).slice(0, 40),
          startFrame: 10,
          variant: "highlight",
        };
      case "DataTable":
        return tableData;
      case "HighlightQuote":
        return {
          quote: (sentences[0] ?? cleanNarration).slice(0, 60),
          source: segment.speaker === "host_female" ? "王芳" : "李明",
          variant: "primary",
        };
      case "CausalGraph":
        return causalData;
      case "KnowledgeWeb": {
        const nodes = keyPoints.slice(0, 5).map((p, i) => ({
          id: String(i + 1),
          label: p.title.slice(0, 6),
        }));
        const connections = nodes.slice(1).map((n, i) => ({
          from: nodes[0].id,
          to: n.id,
        }));
        return {
          title,
          centerNode: { id: "0", label: title.slice(0, 6) },
          surroundingNodes: nodes,
          connections,
        };
      }
      case "EvolutionTree":
        return {
          title,
          stages: sentences.slice(0, 4).map((s, i) => ({
            year: `${2023 + i}`,
            name: s.split(/[，,]/)[0]?.trim().slice(0, 12) ?? `阶段${i + 1}`,
          })),
        };
      case "BarChart":
      case "LineChart":
        return {
          data: chartData,
          title,
        };
      case "ParagraphText":
        return {
          text: cleanNarration,
          align: "center" as const,
          maxWidth: 1200,
        };
      case "BadgeRow":
        return {
          badges: topicKeywords.length > 0
            ? topicKeywords.map((kw) => ({ label: kw, variant: "outline" as const }))
            : [{ label: title.slice(0, 10), variant: "outline" as const }],
          direction: "horizontal" as const,
        };
      case "CalloutBox":
        return {
          title,
          description: description || visualDesc,
          variant: "info" as const,
        };
      case "DividerSlide":
        return {
          label: title,
          variant: "line" as const,
        };
      default:
        return { title, description };
    }
  }

  /**
   * Build comparison items from narration - always generates DISTINCT items.
   */
  private buildComparisonItems(
    narration: string,
    sentences: string[],
  ): Array<{ label: string; description: string; color: string }> {
    const clean = narration.replace(/^[男女]：\s*/, "");

    // Try to find named entities / tech terms for comparison labels
    // Look for patterns like "A ... B ..." or "A vs B" or "A和/与/跟B"
    const vsMatch = clean.match(/([^，。！？]{2,10})\s*(?:vs|对比|比较|和|与|跟|还是|或者)\s*([^，。！？]{2,10})/);

    if (vsMatch) {
      const label1 = vsMatch[1].trim().slice(0, 10);
      const label2 = vsMatch[2].trim().slice(0, 10);
      // Find descriptions from sentences mentioning each label
      const desc1 = sentences.find(s => s.includes(label1))?.slice(0, 40) ?? `${label1}方案`;
      const desc2 = sentences.find(s => s.includes(label2))?.slice(0, 40) ?? `${label2}方案`;
      return [
        { label: label1, description: desc1, color: "primary" },
        { label: label2, description: desc2, color: "success" },
      ];
    }

    // Fallback: use first two sentences as contrasting ideas
    // Extract meaningful sub-clauses instead of raw sentence fragments
    const extractLabel = (s: string): string => {
      const sub = s.split(/[，,；;]/).map(p => p.trim()).find(p => p.length >= 2 && p.length <= 10);
      return sub ?? s.slice(0, 10);
    };

    const s1 = sentences[0] ?? "方案A";
    const s2 = sentences[1] ?? "方案B";
    const label1 = extractLabel(s1);
    const label2 = extractLabel(s2) === label1 ? "对比方案" : extractLabel(s2);

    return [
      { label: label1 || "传统方案", description: s1.slice(0, 50), color: "primary" },
      { label: label2 || "AI方案", description: s2.slice(0, 50), color: "success" },
    ];
  }

  /**
   * Build chart data from narration with short, meaningful labels.
   */
  private buildChartData(
    narration: string,
    sentences: string[],
  ): Array<{ name: string; value: number }> {
    // Try to extract keywords from narration for chart labels
    const keywords = sentences
      .flatMap((s) => s.split(/[，,、；;]/).map((p) => p.trim()))
      .filter((p) => p.length >= 2 && p.length <= 8)
      .slice(0, 5);

    if (keywords.length >= 3) {
      return keywords.map((kw, i) => ({
        name: kw,
        value: extractNumber(sentences[i] ?? narration) ?? (40 + i * 20),
      }));
    }

    // Fallback: generic labels with values from narration
    return [
      { name: "效率", value: extractNumber(narration) ?? 85 },
      { name: "准确性", value: 78 },
      { name: "成本", value: 45 },
      { name: "速度", value: 92 },
    ];
  }

  /**
   * Build process flow steps from narration.
   */
  private buildProcessSteps(
    narration: string,
    sentences: string[],
  ): Array<{ label: string; status: "complete" | "active" | "pending" }> {
    // Use first 3-4 sentences as steps, with complete phrases
    const steps = sentences.slice(0, 4).map((s) => {
      // Extract a concise step label from each sentence
      const parts = s.split(/[，,]/);
      return parts[0]?.trim().slice(0, 20) ?? s.slice(0, 20);
    });

    if (steps.length < 3) {
      // Not enough sentences — derive from narration context
      const parts = narration.split(/[，,。.]/).map((p) => p.trim()).filter((p) => p.length >= 4);
      while (steps.length < 3 && parts.length > steps.length) {
        steps.push(parts[steps.length].slice(0, 20));
      }
    }

    return steps.map((label, i) => ({
      label,
      status: i === 0 ? "complete" as const : i === 1 ? "active" as const : "pending" as const,
    }));
  }

  /**
   * Build a meaningful causal graph with 3+ nodes and 2+ edges.
   */
  private buildCausalGraph(
    narration: string,
    sentences: string[],
  ): { title?: string; nodes: Array<{ id: string; label: string; color: string }>; edges: Array<{ from: string; to: string; label: string }> } {
    // Extract key concepts from narration
    const concepts = sentences
      .flatMap((s) => s.split(/[，,、；;]/).map((p) => p.trim()))
      .filter((p) => p.length >= 2 && p.length <= 8)
      .slice(0, 5);

    const title = ComponentSelector.extractTitle(narration);

    if (concepts.length >= 3) {
      const nodes = concepts.slice(0, 4).map((c, i) => ({
        id: String(i + 1),
        label: c,
        color: i === 0 ? "primary" : "success",
      }));
      const edges = [
        { from: "1", to: "2", label: "影响" },
        { from: "2", to: "3", label: "导致" },
        ...(concepts.length > 3 ? [{ from: "1", to: "4", label: "相关" }] : []),
      ];
      return { title, nodes, edges };
    }

    // Fallback: generic AI concept graph
    return {
      title,
      nodes: [
        { id: "1", label: "AI Agent", color: "primary" },
        { id: "2", label: "LLM", color: "success" },
        { id: "3", label: "工具", color: "warning" },
        { id: "4", label: "任务", color: "info" },
      ],
      edges: [
        { from: "1", to: "2", label: "基于" },
        { from: "1", to: "3", label: "调用" },
        { from: "1", to: "4", label: "执行" },
      ],
    };
  }

  /**
   * Build structured table data with ALL cells filled.
   */
  private buildTableData(
    narration: string,
    sentences: string[],
  ): { columns: Array<{ key: string; title: string }>; data: Array<Record<string, string>> } {
    // Build 3 columns: 特性/优势/挑战
    const columns = [
      { key: "col-0", title: "特性" },
      { key: "col-1", title: "优势" },
      { key: "col-2", title: "挑战" },
    ];

    // Extract 3-4 rows from sentences
    const rows = sentences.slice(0, 4).map((s) => {
      const parts = s.split(/[，,]/).map((p) => p.trim());
      return {
        "col-0": (parts[0] ?? s).slice(0, 20),
        "col-1": (parts[1] ?? "提升效率").slice(0, 20),
        "col-2": (parts[2] ?? "需要优化").slice(0, 20),
      };
    });

    // Ensure at least 3 rows
    while (rows.length < 3) {
      const idx = rows.length;
      rows.push({
        "col-0": `特性${idx + 1}`,
        "col-1": "提升体验",
        "col-2": "需要改进",
      });
    }

    return { columns, data: rows };
  }

  /**
   * Generate pseudo-code from narration that looks like real code.
   * NEVER returns raw narration text — always produces code-like output.
   */
  private generatePseudoCode(narration: string, visualDesc: string): string {
    // Extract key concepts for variable/function names
    const concepts = narration
      .split(/[，。！？、；]/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 12)
      .slice(0, 5);

    const topic = ComponentSelector.extractTitle(narration);

    // Generate Python-style pseudo code that illustrates the concept
    return [
      `# ${topic}`,
      `class AIAgent:`,
      `    def __init__(self):`,
      `        self.tools = []`,
      `        self.memory = {}`,
      ``,
      `    def process(self, input_data):`,
      `        # ${concepts[0] ?? "分析输入"}`,
      `        analysis = self.analyze(input_data)`,
      ``,
      `        # ${concepts[1] ?? "推理决策"}`,
      `        decision = self.reason(analysis)`,
      ``,
      `        # ${concepts[2] ?? "执行任务"}`,
      `        result = self.execute(decision)`,
      `        return result`,
    ].join("\n");
  }

  /**
   * Check if props contain known-bad default values that indicate low quality.
   */
  private hasLowQualityProps(
    componentName: string,
    props: Record<string, unknown>,
    segment: VideoScript["segments"][number],
  ): boolean {
    switch (componentName) {
      case "MetricCard":
        if (props.value === 0 && segment.visualData?.kind !== "metric") {
          return true;
        }
        break;
      case "MetricRow":
        if (Array.isArray(props.metrics) && props.metrics.every((m: Record<string, unknown>) => m.value === 0)) {
          return true;
        }
        break;
      case "FeatureCard":
        if (typeof props.description === "string" && props.description.trim().length === 0) {
          return true;
        }
        break;
      case "FeatureGrid":
        if (Array.isArray(props.features) && props.features.some((f: Record<string, unknown>) => typeof f.description === "string" && f.description.trim().length === 0)) {
          return true;
        }
        break;
    }
    return false;
  }

  /**
   * Post-process scene list to ensure no two consecutive scenes use the same component.
   */
  private enforceDiversity(
    scenes: Array<{
      segmentIndex: number;
      componentName: string;
      props: Record<string, unknown>;
      transition?: string;
    }>,
    script: VideoScript,
  ): Array<{
    segmentIndex: number;
    componentName: string;
    props: Record<string, unknown>;
    transition?: string;
  }> {
    const result = [...scenes];

    for (let i = 1; i < result.length; i++) {
      if (result[i].componentName === result[i - 1].componentName) {
        const alternative = ComponentSelector.ALTERNATIVE_COMPONENT_MAP[result[i].componentName];

        if (alternative) {
          const segment = script.segments[result[i].segmentIndex];
          result[i] = {
            ...result[i],
            componentName: alternative,
            props: this.buildFallbackProps(alternative, segment),
          };
        }
      }
    }

    return result;
  }

  /**
   * Validate and fix a single scene entry against the component catalog.
   *
   * - If componentName is not in catalog: fallback to FeatureCard
   * - If props fail validation for a valid component: build props from segment content
   */
  private validateAndFixScene(
    scene: {
      segmentIndex: number;
      componentName: string;
      props: Record<string, unknown>;
      transition?: string;
    },
    script: VideoScript,
  ): {
    segmentIndex: number;
    componentName: string;
    props: Record<string, unknown>;
    transition?: string;
  } {
    const entry = getCatalogEntry(scene.componentName);
    const segment = script.segments[scene.segmentIndex];

    // Component not in catalog -> fallback to FeatureCard
    if (!entry) {
      return {
        segmentIndex: scene.segmentIndex,
        componentName: "FeatureCard",
        props: this.buildFallbackProps("FeatureCard", segment),
      };
    }

    // Validate props against the component's schema
    try {
      entry.propsSchema.parse(scene.props);
      // Quality gate: check for known-bad default values
      if (this.hasLowQualityProps(scene.componentName, scene.props, segment)) {
        return {
          segmentIndex: scene.segmentIndex,
          componentName: scene.componentName,
          props: this.buildFallbackProps(scene.componentName, segment),
          // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
          ...(scene.transition !== undefined && { transition: scene.transition }),
        };
      }
      // Props are valid and high quality, return scene as-is
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: scene.props,
        // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
        ...(scene.transition !== undefined && { transition: scene.transition }),
      };
    } catch {
      // Props invalid -> build contextual fallback from segment content
      return {
        segmentIndex: scene.segmentIndex,
        componentName: scene.componentName,
        props: this.buildFallbackProps(scene.componentName, segment),
        // eslint-disable-next-line @remotion/non-pure-animation -- false positive: data field, not animation
        ...(scene.transition !== undefined && { transition: scene.transition }),
      };
    }
  }

  /**
   * Select components for each segment of a VideoScript.
   *
   * Sends a single LLM call with catalog + script, validates the response
   * with Zod, and retries once on validation failure with error feedback.
   *
   * @param script - The VideoScript to select components for
   * @returns Validated SceneList with component assignments
   * @throws Error if validation fails after all retry attempts
   */
  async select(script: VideoScript): Promise<SceneList> {
    const systemPrompt = this.buildSystemPrompt();
    const userPrompt = this.buildUserPrompt(script);
    const format = toJSONSchema(SceneListSchema);

    const baseMessages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: userPrompt },
    ];

    let lastRawContent: string | null = null;
    let lastError: string | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      let messages: Array<{ role: string; content: string }> = [
        ...baseMessages,
      ];

      if (attempt > 0 && lastRawContent !== null && lastError !== null) {
        messages = [
          ...messages,
          { role: "assistant", content: lastRawContent },
          {
            role: "user",
            content: `Your previous response failed validation: ${lastError}. Please fix and return valid JSON.`,
          },
        ];
      }

      const content = await this.llmClient.chat({
        messages,
        format,
        temperature: 0.3,
      });

      lastRawContent = content;

      try {
        const parsed = JSON.parse(content);
        const sceneList = SceneListSchema.parse(parsed);

        // Validate and fix each scene against the catalog
        const fixedScenes = sceneList.scenes.map((scene) =>
          this.validateAndFixScene(scene, script),
        ) as typeof sceneList.scenes;

        // VISUAL-03: Ensure no consecutive scenes use the same component
        const diverseScenes = this.enforceDiversity(fixedScenes, script);

        // Ensure scene count matches segment count — pad with fallback if LLM returned fewer
        const targetCount = script.segments.length;
        let finalScenes = diverseScenes as typeof sceneList.scenes;
        if (finalScenes.length < targetCount) {
          const padded = [...finalScenes];
          for (let i = finalScenes.length; i < targetCount; i++) {
            const componentName = i % 2 === 0 ? "FeatureCard" : "HighlightQuote";
            padded.push({
              segmentIndex: i,
              componentName,
              props: this.buildFallbackProps(componentName, script.segments[i]),
            });
          }
          finalScenes = padded;
        } else if (finalScenes.length > targetCount) {
          // Trim excess scenes
          finalScenes = finalScenes.slice(0, targetCount);
        }

        return {
          scenes: finalScenes,
        };
      } catch (validationError: unknown) {
        lastError =
          validationError instanceof Error
            ? validationError.message
            : "Unknown validation error";

        if (attempt === this.maxRetries) {
          throw new Error(
            `Component selection failed validation after ${this.maxRetries + 1} attempts: ${lastError}`,
          );
        }
      }
    }

    // Unreachable, but TypeScript needs it
    throw new Error("Component selection failed: unexpected state");
  }
}
