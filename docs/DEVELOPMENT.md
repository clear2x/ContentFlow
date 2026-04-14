# 🛠️ 开发指南

## 本地环境

### 前置要求

- **Node.js** >= 18（推荐 LTS）
- **npm** >= 10
- **Ollama**（AI 管道需要）— 运行在 `localhost:11434`
- **FFmpeg** — 音频处理

### 安装

```bash
git clone https://github.com/clear2x/ContentFlow.git
cd ContentFlow
npm install
```

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 🖥️ 启动 Remotion Studio（`http://localhost:3000`） |
| `npm run build` | 📦 打包用于生产渲染 |
| `npm run lint` | 🔍 ESLint + TypeScript 检查 |
| `npm run test` | 🧪 运行全部测试 |
| `npm run test:watch` | 👀 测试监听模式 |
| `npm run upgrade` | ⬆️ 升级 Remotion 全家桶 |

## 代码规范

### ESLint

配置文件：`eslint.config.mjs`，基于 `@remotion/eslint-config-flat`。

**自定义规则：**

- **禁止 CSS 动画** — `animation`、`@keyframes`、Tailwind `animate-*` 在 Remotion 组件中禁止使用（逐帧渲染会导致闪烁）
- 使用 `useCurrentFrame()` + `spring()`/`interpolate()` 代替

```bash
npm run lint
```

### Prettier

配置文件：`.prettierrc`

```bash
npx prettier --write src/
```

### TypeScript

严格模式（`strict: true`），类型检查包含在 `npm run lint` 中。

## 动画规范

| ✅ 允许 | ❌ 禁止 |
|---------|---------|
| `useCurrentFrame()` | CSS `@keyframes` / `animation` |
| `spring()` | Tailwind `animate-*` |
| `interpolate()` | Framer Motion / react-spring |
| Remotion easing 函数 | `setTimeout` / `requestAnimationFrame` |

> **原因**：Remotion 逐帧渲染时帧是乱序的，CSS 动画会导致严重闪烁。

## 创建新组件

```tsx
// src/components/new/MyComponent.tsx
import React from 'react';
import { useCurrentFrame, interpolate, AbsoluteFill } from 'remotion';
import { useStyleTokens } from '../../compositions/StyleContext';

export const MyComponent: React.FC<{ title?: string }> = ({ title }) => {
  const frame = useCurrentFrame();
  const { colors, fonts, sizes } = useStyleTokens();

  const opacity = interpolate(frame, [0, 30], [0, 1], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.background }}>
      <div style={{ opacity, color: colors.text, fontSize: sizes.h1 }}>
        {title ?? 'Hello'}
      </div>
    </AbsoluteFill>
  );
};
```

别忘了在 `componentCatalog.ts` 和 `componentMap.ts` 中注册新组件。

## 分支规范

- `feat/xxx` — 新功能
- `fix/xxx` — Bug 修复
- `docs/xxx` — 文档更新
- `chore/xxx` — 维护任务

主分支：`main`

## PR 流程

1. Fork 并从 `main` 创建特性分支
2. 确保通过检查：`npm run lint && npm run test`
3. 新管道代码需附带 Vitest 测试
4. 提交 PR，描述清楚改动内容

## 测试

详见 [测试文档](TESTING.md)。

```bash
npm run test              # 运行全部测试
npm run test:watch        # 监听模式
npx vitest run --coverage # 覆盖率
```
