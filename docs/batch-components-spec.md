# 批量统计组件构建规范（60 件）

> 本文件由协调者编写，供本批次所有 worker 读取。**先读它，再读参考文件，再动手。**
> 组件面向 Agent HUD / Magpie 清点报告中的统计与会话场景，全部数据驱动，不写死业务文案。

## 0. 权威参考（先读）

动手前依次阅读，照抄其代码风格、注释语气、令牌用法：

1. `registry-web/registry/blocks/dashboard/kpi-row.tsx`（本批的样板：类型、空态、骨架、tabular-nums）
2. `registry-web/registry/motion/surfaces/trend-sparkline.tsx`（纯 SVG 自绘、ResizeObserver、减少动效）
3. `registry-web/registry/motion/text/count-up.tsx`
4. `registry-web/registry/lib/kpi-format.ts`
5. `registry-web/registry/blocks/agent-ui/ai-profile/*.tsx`（复杂复合块的布局参考）
6. `registry-web/registry/ui/{card,empty,skeleton,badge,progress}.tsx`（可复用原子）
7. `docs/batch-components-spec.md` 即本文件

## 1. 不可违反的规则

1. **只写自己 slice 的文件**。不得修改任何既有文件、其他 slice 的文件、`registry.json`、`public/r/**`、`app/page.tsx`、`app/_demos/` 下既有文件。
2. **不运行** `pnpm dev`、`pnpm build`、`pnpm registry:build`、`pnpm typecheck`。项目级校验由 verifier 统一做。只允许运行 `npx oxlint <你自己的文件...>`（可选）。
3. **Token 纯净化**：只允许语义类（`bg-card`、`text-muted-foreground`、`border-border`、`bg-primary/15`、`var(--chart-1)`）。禁止 `#fff`、`rgba()`、`bg-blue-500`、`text-gray-400` 等。半透明用 `color-mix(in oklab, var(--primary) 15%, transparent)` 或 `bg-primary/15`。
4. **依赖方向**：`blocks → motion/ui/lib`，`motion → ui/lib`，`ui → lib`。**blocks 之间禁止互相 import**。不得新增 npm 依赖；允许 `react`、`lucide-react`、`motion`（仅 `registry/motion/**`）。
5. **React 19 写法**：函数组件、`ref` 作为 prop 直接接收（不要 `forwardRef`）；`"use client"` 只在用到 state/effect/浏览器 API 时加。
6. **可访问性**：根元素 `data-slot="<kebab-name>"`；图表给 `role="img"` + `aria-label`；交互控件有 `aria-label`；纯装饰 `aria-hidden`。
7. **密度与响应式**：复合块根元素加 `@container/<name>`，用 `@lg/…`、`@3xl/…` 等容器变体；数字一律 `tabular-nums`；超长文本 `truncate` / `line-clamp-2`。
8. **边界状态**：数据驱动组件必须有 `loading`（Skeleton 骨架）与空数据（`Empty` 或简洁占位）分支；数值缺失用 `—`，不得显示 0。
9. **动效预算**：Dashboard 域只允许数字滚动、条形/环形过渡、淡入；`motion/*` 必须尊重 `prefers-reduced-motion`（`useReducedMotion` 或 `motion-reduce:*`）。
10. **类型化 Props**：每个组件导出 `XxxProps` 与命名组件；列表项类型一并导出（如 `QuotaWindowItem`）。禁止 `any`。
11. **文件长度** 60–220 行；组件单一职责；注释用中文，解释“为什么”而非“是什么”。
12. **元数据**：block 与 motion 组件在同目录放 `<basename>.meta.json`：`{"title":"中文名","description":"一句话"}`。`registry/ui/**` 不需要 meta（同步脚本不读）。
13. **完成定义**：文件写齐 + 本地 `npx oxlint` 无新增 error + 在 board 发 `@coordinator [done] <slice> <文件清单> <一句设计说明>`。遇到无法解决的阻塞，发 `@coordinator [blocked] ...`。

## 2. 交付物与命名

- 复合块：`registry/blocks/<area>/<name>.tsx` → 注册名 `block-<name>`（脚本按 basename 自动加前缀）。
- 动效原语：`registry/motion/{text|surfaces}/<name>.tsx` → `fx-<name>`。
- UI 原子：`registry/ui/<name>.tsx` → `<name>`。
- 每个 slice 另建**自己的** demo 文件：
  - 复合块：`app/_demos/batch-<slice>.demo.tsx`，导出 `BATCH_<SLICE>_ENTRIES: ShowcaseEntry[]`
  - 单件：`app/_demos/batch-<slice>.demo.tsx`，导出 `BATCH_<SLICE>_ITEMS: SingleComponentItem[]`
  - `ShowcaseEntry` / `SingleComponentItem` 类型从 `./types` 导入（`@/app/_demos/types`）。
  - demo 里用内联 fixtures（确定性数据，不用 `Math.random()`），并用少量 `Button`（`@/registry/ui/button`）演示交互。
- **不要**改 `app/_demos/index.ts` 或 `agent-blocks.demo.tsx`；集成由 `integrator` 统一完成。

## 3. Slice 与文件清单

### Q1 — 配额卡组（blocks/quota）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `quota-card.tsx` | block-quota-card | 单账户卡：多个窗口（已用%/重置/窗口名）、整体状态色（normal/warning/critical）、Pace 可选、`compact` 形态 |
| `quota-table.tsx` | block-quota-table | 多账户密集表：账户、计划、窗口、已用、剩余、重置；>`@2xl` 表格，窄容器转卡片行 |
| `quota-history-chart.tsx` | block-quota-history-chart | 30 天窗口读数分段折线（`segments: [x,y][][]`）、重置竖线、周期峰值；纯 SVG |
| `reset-credit-list.tsx` | block-reset-credit-list | 重置额度列表：数量、到期时间、状态，行内操作槽 |
| `quota-window-bars.tsx` | block-quota-window-bars | 一个账户多窗口的横向条组（5h/week/month），阈值 70/90% 变色 |

### Q2 — 计划与预算（blocks/quota）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `plan-value-card.tsx` | block-plan-value-card | 档位月价、API 等价价值、回本倍数（`≥` 下界）、升级/降级建议 |
| `balance-card.tsx` | block-balance-card | API 余额/手填余额：金额+币种、倒扣进度、更新时间 |
| `spend-cap-row.tsx` | block-spend-cap-row | Key 花费上限：日/月/总进度条 + 已用/上限 + 超限提示 |
| `budget-meter.tsx` | block-budget-meter | 供应商日/周/月预算三条，含剩余与重置说明 |
| `quota-alert-banner.tsx` | block-quota-alert-banner | 70%/90%/耗尽三档横幅，含窗口名、剩余时间与操作槽 |

### U1 — 用量图表（blocks/usage）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `token-usage-chart.tsx` | block-token-usage-chart | 堆叠柱/面积：5 类 token，按模型分段，x 轴时间桶；纯 SVG，`legend` 可选 |
| `usage-heatmap.tsx` | block-usage-heatmap | 53 周日历（周一起），5 档强度，悬停/点击回调 |
| `hour-heatmap.tsx` | block-hour-heatmap | 7×24 网格，按小时强度，提供 `formatValue` |
| `agent-breakdown-donut.tsx` | block-agent-breakdown-donut | 环形占比 + 图例列表 + 中心总额 |
| `model-usage-list.tsx` | block-model-usage-list | 模型排行：名称、tokens、占比条、成本，前三高亮 |

### U2 — 用量总览零件（blocks/usage）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `usage-filter-bar.tsx` | block-usage-filter-bar | 受控筛选：时间范围、Agent、模型、token 种类；窄容器折叠 |
| `cost-summary-card.tsx` | block-cost-summary-card | 多币种金额、未定价 token 提示、按模型拆分入口 |
| `cache-hit-stat.tsx` | block-cache-hit-stat | 命中率大数字 + 读/写拆分 + 节省成本估算 |
| `usage-trend-card.tsx` | block-usage-trend-card | 复用 `fx-trend-sparkline` 的趋势卡（标题/数值/增量/折线） |
| `coverage-notice.tsx` | block-coverage-notice | 数据覆盖状态（complete/partial/unavailable）、待读源、最后观测时间 |

### S1 — 会话列表（blocks/session）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `session-list.tsx` | block-session-list | 按天/项目分组、粘性日头、空态/骨架；组合 `session-row`（同 slice 内相对导入也会算 block 依赖，**禁止**；行内联实现） |
| `session-row.tsx` | block-session-row | 单行：状态、标题、模型/项目/客户端、token、成本、上下文条 |
| `session-list-controls.tsx` | block-session-list-controls | 搜索、来源、范围（active/recent/all）、项目筛选（受控） |
| `session-status-badge.tsx` | block-session-status-badge | running/waiting/idle/verifying 四态徽标 + 可选脉冲点 |
| `today-summary-card.tsx` | block-today-summary-card | 当日总量、Top 会话排行、其余合计 |

### S2 — 会话详情（blocks/session）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `session-detail-header.tsx` | block-session-detail-header | 标题、状态、模型、项目、客户端、时间、操作槽 |
| `session-stat-grid.tsx` | block-session-stat-grid | 会话级 4–6 格：tokens/成本/轮次/上下文/缓存命中 |
| `turn-bars-chart.tsx` | block-turn-bars-chart | 每轮堆叠柱（input/output/reasoning/cacheWrite），子 Agent 部分淡化，压缩点标记 |
| `context-window-chart.tsx` | block-context-window-chart | 上下文填充折线 + 模型窗口虚线 + 压缩断点 |
| `turn-calls-table.tsx` | block-turn-calls-table | 单轮调用表：时间/模型/input/output/cache/成本/工具 |

### A1 — 子 Agent 与活动（blocks/agent）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `subagent-timeline.tsx` | block-subagent-timeline | 多泳道时间线：开始/结束/运行中、`+N` 折叠、hover 摘要；纯 SVG/HTML 定位 |
| `worker-share-card.tsx` | block-worker-share-card | 自身/子 Agent/review 三份额条 + 排行 |
| `agent-activity-feed.tsx` | block-agent-activity-feed | 事件流：权限/问题/计划/完成，时间、会话、状态点 |
| `agent-speed-rank.tsx` | block-agent-speed-rank | 模型速度排行：TTFT、tokens/s、样本数 |
| `agent-status-strip.tsx` | block-agent-status-strip | 一排 Agent 状态灯（working/waiting/done），带项目色点 |

### A2 — Agent 配置与账户（blocks/agent）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `agent-switch-row.tsx` | block-agent-switch-row | Agent 行：logo位、当前模型、effort、切换操作槽 |
| `model-picker-row.tsx` | block-model-picker-row | 受控模型选择行：分组选项、推荐标记、禁用态 |
| `account-card.tsx` | block-account-card | 账户：头像位、名称、计划、状态、余额/配额摘要 |
| `provider-allowance-row.tsx` | block-provider-allowance-row | 供应商额度行：窗口、已用、重置、读取时间 |
| `agent-permission-row.tsx` | block-agent-permission-row | 权限档位行：只读/自动/完全，风险说明，受控切换 |

### R1 — 请求账本（blocks/request）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `request-ledger-table.tsx` | block-request-ledger-table | 列可配的账本表：时间、Agent、模型、tokens、成本、状态、耗时；分页槽 |
| `request-row.tsx` | block-request-row | 单行：时间、模型、tokens 拆分、成本、状态、重试次数 |
| `request-status-chip.tsx` | block-request-status-chip | 成功/失败/重试/取消/循环 五态 chip |
| `request-detail-card.tsx` | block-request-detail-card | 单请求：路由、供应商、TTFT/总耗时、token、成本、错误信息 |
| `request-filter-bar.tsx` | block-request-filter-bar | 时间、状态、模型、供应商筛选（受控，含重置） |

### R2 — 请求分析（blocks/request）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `request-latency-chart.tsx` | block-request-latency-chart | TTFT/总耗时分布柱图（分桶），P50/P95 标注 |
| `request-token-breakdown.tsx` | block-request-token-breakdown | 输入/输出/缓存读写四段条 + 数字，支持紧凑模式 |
| `error-rate-card.tsx` | block-error-rate-card | 错误率、重试率、循环次数，趋势可选 |
| `mcp-tool-usage.tsx` | block-mcp-tool-usage | MCP 工具排行：服务器/工具、调用数、失败数、耗时 |
| `purpose-breakdown.tsx` | block-purpose-breakdown | 调用用途占比（对话/压缩/标题/探测/嵌入），横向条 |

### M1 — 指标动效原语（motion）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `registry/motion/text/delta-badge.tsx` | fx-delta-badge | 涨跌角标：正/负/持平，语义中性，`aria-label` 完整句子 |
| `registry/motion/surfaces/mini-bars.tsx` | fx-mini-bars | 微型条形组（sparkline 的柱状版），高度/间隙/圆角可配 |
| `registry/motion/surfaces/progress-ring.tsx` | fx-progress-ring | 单值进度环：0–100、阈值换色、中心内容槽 |
| `registry/motion/surfaces/legend-list.tsx` | fx-legend-list | 图例/占比列表：色点、名称、数值、占比条 |
| `registry/motion/surfaces/stat-tile.tsx` | fx-stat-tile | 单指标砖：label、CountUp 数值、增量、迷你图槽（组合用） |

### M2 — 状态与骨架原子（ui）
| 文件 | 注册名 | 必须包含 |
|---|---|---|
| `metric-skeleton.tsx` | metric-skeleton | 指标骨架组：`count`、`withSparkline`，用于统计页 |
| `data-empty-state.tsx` | data-empty-state | 数据空态：标题、说明、操作槽、图标槽 |
| `inline-error.tsx` | inline-error | 行内错误：消息、重试按钮、可折叠详情 |
| `freshness-label.tsx` | freshness-label | 数据新鲜度：相对时间、状态点、超期提示 |
| `section-heading.tsx` | section-heading | 区块标题：标题、说明、操作槽、可选计数徽标 |

## 4. Demo 文件约定

- 复合块 demo 文件示例：`app/_demos/batch-q1.demo.tsx`
  ```tsx
  "use client"
  import type { ShowcaseEntry } from "./types"
  import { QuotaCard } from "@/registry/blocks/quota/quota-card"
  export const BATCH_Q1_ENTRIES: ShowcaseEntry[] = [
    { id: "block-quota-card", group: "L2 · 批量统计组件", navTitle: "配额卡",
      title: "配额卡 (Quota Card)", sourceOrigin: "custom-block",
      registryName: "block-quota-card",
      sourcePath: "registry-web/registry/blocks/quota/quota-card.tsx",
      description: "…", keywords: "…", usageSnippet: `…`, render: () => <QuotaCard … /> },
  ]
  ```
- 单件 demo 文件导出 `BATCH_M1_ITEMS: SingleComponentItem[]`，`category` 用 `"motion"`（M1）或 `"feedback-display"`（M2），`sourceOrigin: "custom-fx"`。
- `render` 必须包在 `max-w-[260px]` 左右的容器里（单件走廊卡片很小）。
- fixtures 数值要真实（tokens 六位数以上、成本两位小数、百分比合理）。

## 5. 交给 verifier 的验收线

- `npx oxlint <files>` 0 error；无 `shadcn/no-raw-colors` 违规。
- 每个文件有 `data-slot`、类型化 Props、空/骨架分支（数据驱动者）。
- 无跨 block import、无新依赖、无共享文件改动。
- 注册名与文件名一一对应，meta 齐全（block/motion）。
- demo 可渲染，`render` 返回的组件 props 完整。

## 6. 集成（由 integrator 执行，作者不要做）

- 新建 `app/batch/page.tsx`：按 slice 分组渲染 12 个 demo 导出，使用 `PreviewBooth`（blocks）与 `SingleComponentCard`（单件）。
- 运行 `pnpm registry:sync`、`pnpm registry:build`、`pnpm typecheck`、`pnpm lint`，修复跨文件类型错误。
- 不修改既有组件行为；不改 `registry.json` 之外的生成物（`public/r` 由 build 生成）。
