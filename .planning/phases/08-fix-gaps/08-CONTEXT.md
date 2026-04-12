# Phase 8: Fix Gaps - Context

**Gathered:** 2026-04-12
**Status:** Ready for planning

<domain>
## Phase Boundary

Fix all known v1.0 gaps — connect StyleContext to components, fix TypeScript errors, clean up component registry. This phase makes the style switching system actually work.

</domain>

<decisions>
## Implementation Decisions

### StyleContext Integration
- 方案：创建 useStyleTokens() hook，所有组件通过 hook 获取 tokens 而非静态 import
- 优先级：颜色 > 动画时长 > 字体 — 颜色差异最直观
- DynamicVideo 的 backgroundColor 必须从 StyleContext 读取
- 保持向后兼容：useStyleTokens() 无 provider 时返回默认 tokens

### TypeScript Fixes
- DynamicVideo iris() 调用修正为正确的参数签名
- SceneRenderer 移除未使用的 useMemo 和 isPortrait imports
- VideoPipeline renderGif 返回类型修正
- 目标：tsc --noEmit 零错误

### Component Registry
- componentCatalog.ts、componentMap.ts、index.ts 三者必须一致
- 测试常量 EXPECTED_COMPONENTS 和 VALID_CONTENT_TYPES 必须与实际匹配

### Claude's Discretion
- useStyleTokens() hook 的具体实现方式
- 各组件从静态 import 迁移到 hook 的具体改动
- 需要修改的具体文件列表

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/styles/registry.ts — StyleRegistry class + useStyleTokens() hook (needs creation or may exist)
- src/styles/apple-tech.ts, fast-code.ts, data-viz.ts — 3 style presets
- src/styles/index.ts — StyleContext provider
- src/compositions/DynamicVideo.tsx — provides StyleContext but background is hardcoded #000000
- src/compositions/SceneRenderer.tsx — has unused imports
- src/components/new/componentCatalog.ts — component registry
- src/compositions/componentMap.ts — component name → React component map
- src/components/new/index.ts — barrel exports
- src/design-system/tokens.ts — default COLORS, FONTS, DURATIONS

### Known Issues
- src/compositions/DynamicVideo.tsx line ~175: backgroundColor: '#000000' hardcoded
- src/compositions/DynamicVideo.tsx line ~58: iris() wrong argument count
- src/compositions/DynamicVideo.tsx line ~132: TransitionPresentation type mismatch
- src/compositions/SceneRenderer.tsx: unused imports (useMemo, isPortrait)
- src/pipeline/VideoPipeline.ts line ~562: renderGif type issue
- All components use static `import { COLORS } from '../../design-system/tokens'` instead of StyleContext

</code_context>

<specifics>
## Specific Ideas

- VERIFICATION.md from Phase 5 identified StyleContext gap as blocking
- 21+ components need migration from static imports to useStyleTokens()
- Style switching must produce visually different output
- tsc --noEmit must pass with zero errors
- Test constants must match actual catalog entries

</specifics>

<deferred>
## Deferred Ideas

- Animation duration style overrides (lower priority than color) — can include if straightforward
- Font family style overrides — lower priority

</deferred>
