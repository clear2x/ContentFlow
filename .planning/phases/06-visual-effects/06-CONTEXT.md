# Phase 6: Visual Effects - Context

**Gathered:** 2026-04-12
**Status:** Ready for planning

<domain>
## Phase Boundary

视觉效果拉满 — 数据可视化图表、3D 场景、运动模糊、电影级光效、Lottie 动画全部可用。本阶段交付：3 种图表组件（BarChart/LineChart/PieChart）、Three.js 3D 场景集成、运动模糊效果、电影光效叠加、Lottie 动画播放。

</domain>

<decisions>
## Implementation Decisions

### Chart Components
- 图表库：Recharts 3.x — 声明式 React API，SVG 输出适配 Remotion 帧渲染，LLM 容易生成配置
- 图表动画：Recharts 内置 isAnimationActive + Remotion useCurrentFrame 驱动 — 帧精确控制动画进度
- 数据输入：JSON 数组 → Zod schema 验证 — 与 VideoScript 数据流一致
- 3 种图表：BarChart（柱状增长）、LineChart（折线描绘）、PieChart（饼图展开）

### 3D Scene Integration
- 3D 框架：@remotion/three + @react-three/fiber + three — Remotion 官方 Three.js 集成
- 3D 场景：至少 1 个 demo 渲染旋转 3D 物体（torus knot 或 icosahedron）
- 性能约束：30 秒 1080p 渲染 < 5 分钟 — 简单几何体，无复杂着色器
- 安装：@remotion/three@4.0.448、@react-three/fiber@9.5.x、three@0.183.x

### Motion Blur
- 包：@remotion/motion-blur@4.0.448 — Remotion 官方运动模糊
- 用法：包裹运动元素，<MotionBlur> 组件
- Demo：应用于已有动画组件（HeroTitle 或 MetricCard）

### Light Leaks
- 包：@remotion/light-leaks@4.0.448 — WebGL 电影光效叠加
- 用法：<LightLeak> 组件，可调节强度和颜色
- Demo：叠加在 demo 场景上，展示效果

### Lottie Animation
- 包：@remotion/lottie@4.0.448 + lottie-web@5.13.x
- 用法：加载 Lottie JSON 文件，帧同步渲染
- Demo：内嵌一个简单 Lottie JSON 动画

### Package Installation
- 所有 @remotion/* 包锁定 4.0.448 版本
- 一次性 npm install 所有新增包
- Recharts 作为图表库（不需要 D3）

### Claude's Discretion
- 每个图表组件的具体 props 设计
- 3D demo 场景的具体几何体和材质
- Lottie demo 动画的选择（内嵌简单 JSON）
- 各效果的 demo 组合方式
- 单元测试的具体用例

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- src/design-system/tokens.ts — COLORS、FONTS、DURATIONS（图表配色基础）
- src/design-system/animations.ts — Spring 预设、入场动画（效果增强基础）
- src/components/new/MetricCard.tsx — 数字动画计数（图表可复用类似模式）
- src/components/new/Transitions.tsx — 转场效果（可叠加运动模糊和光效）
- src/components/new/componentCatalog.ts — 组件目录（新组件需要注册）
- src/compositions/componentMap.ts — 组件映射（新组件需要添加）
- src/compositions/DynamicVideo.tsx — 动态组合（效果可在此集成）

### Established Patterns
- FPS = 30，1920x1080
- 所有动画通过 useCurrentFrame() + spring() 驱动
- 组件 props 用 Zod schema 验证
- 组件接受数据 props，通过 interpolate/spring 驱动视觉变化

### Integration Points
- src/components/new/ — 新图表和效果组件目录
- src/components/new/componentCatalog.ts — 组件注册
- src/compositions/componentMap.ts — 组件映射
- src/scenes/demo/ — demo 场景展示新组件

</code_context>

<specifics>
## Specific Ideas

- ROADMAP 要求：BarChart、LineChart、PieChart 接受 JSON 数据，渲染动画图表
- ROADMAP 要求：ThreeCanvas 集成，至少 1 个旋转 3D 物体 demo
- ROADMAP 要求：@remotion/motion-blur 应用于运动元素
- ROADMAP 要求：@remotion/light-leaks 电影光效叠加
- ROADMAP 要求：@remotion/lottie 加载 Lottie JSON 动画
- 需要安装 Recharts、@remotion/three、@react-three/fiber、three、@remotion/motion-blur、@remotion/light-leaks、@remotion/lottie、lottie-web
- 所有新包版本需与 Remotion 4.0.448 对齐

</specifics>

<deferred>
## Deferred Ideas

- 复杂 3D 场景（GLTF 模型加载、PBR 材质）— v2
- 自定义着色器效果 — v2
- 更多图表类型（Area、Scatter、Radar）— v2
- GPU 粒子系统 — v2

</deferred>
