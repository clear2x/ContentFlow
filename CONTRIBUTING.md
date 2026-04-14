# 贡献指南

感谢你对 ContentFlow 的关注！本文档介绍如何参与项目开发。

## 🚀 开发环境搭建

### 前置要求

- **Node.js** >= 18（推荐 v22 LTS）
- **npm** >= 10
- **Ollama**（AI 管道需要，可选）

### 安装步骤

```bash
git clone https://github.com/clear2x/ContentFlow.git
cd ContentFlow
npm install
```

验证安装：

```bash
npm run lint   # ESLint + TypeScript 检查
npm run test   # 运行全部测试
```

详见 [快速开始文档](docs/GETTING-STARTED.md)。

## 📐 代码规范

### ESLint

配置文件：`eslint.config.mjs`，基于 `@remotion/eslint-config-flat`。

**自定义规则：**

- ❌ **禁止 CSS 动画** — `animation` / `@keyframes` / Tailwind `animate-*` 均不允许
- ✅ 使用 `useCurrentFrame()` + `spring()` / `interpolate()` 代替

```bash
npm run lint
```

### Prettier

配置文件：`.prettierrc`

```bash
npx prettier --write src/
```

### TypeScript

严格模式已启用（`"strict": true`）。

## 🎬 动画规范

Remotion 逐帧渲染模式下的硬性规定：

| ✅ 允许 | ❌ 禁止 |
|---------|---------|
| `useCurrentFrame()` | CSS `@keyframes` |
| `spring()` | Framer Motion |
| `interpolate()` | react-spring |
| Remotion easing 函数 | `setTimeout` / `requestAnimationFrame` |

> CSS 动画在 Remotion 渲染时会导致闪烁，因为帧是乱序渲染的。

## 🌿 分支规范

使用语义化前缀：

- `feat/xxx` — 新功能
- `fix/xxx` — Bug 修复
- `docs/xxx` — 文档更新
- `chore/xxx` — 维护任务

主分支：`main`

## 📋 PR 流程

1. Fork 本仓库，从 `main` 创建特性分支
2. 确保代码通过检查：`npm run lint && npm run test`
3. 新功能需附带测试
4. 提交 PR，描述清楚改动内容
5. 等待 Review

### PR 检查清单

- [ ] `npm run lint` 无错误
- [ ] `npm run test` 全部通过
- [ ] 新代码有对应测试
- [ ] 不包含 Emoji（组件中请使用 SVG 图标）
- [ ] 不使用 CSS 动画

## 🐛 问题反馈

通过 [GitHub Issues](https://github.com/clear2x/ContentFlow/issues) 提交：

**Bug 报告**请包含：
- 复现步骤
- 期望行为 vs 实际行为
- 运行环境（Node.js 版本、操作系统、Remotion 版本）

**功能请求**请包含：
- 功能描述
- 使用场景
- 参考示例

## 🧪 测试

测试框架：[Vitest](https://vitest.dev/)

```bash
npm run test                # 运行全部测试
npm run test:watch          # 监听模式
npx vitest run --coverage   # 覆盖率报告
```

测试文件位于 `src/**/__tests__/` 目录，命名格式 `*.test.ts`。

详见 [测试文档](docs/TESTING.md)。

## 📄 许可证

贡献即表示你同意代码以 [MIT License](LICENSE) 发布。
