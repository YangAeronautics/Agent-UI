"use client"

import * as React from "react"

import {
  CacheHitStat,
  type CacheHitStatProps,
} from "@/registry/blocks/usage/cache-hit-stat"
import { CoverageNotice } from "@/registry/blocks/usage/coverage-notice"
import {
  CostSummaryCard,
  type CostModelShare,
} from "@/registry/blocks/usage/cost-summary-card"
import { UsageTrendCard } from "@/registry/blocks/usage/usage-trend-card"
import {
  UsageFilterBar,
  type UsageFilterOption,
  type UsageFilterValue,
} from "@/registry/blocks/usage/usage-filter-bar"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

const RANGES: UsageFilterOption[] = [
  { id: "24h", label: "今日", count: 3_182 },
  { id: "7d", label: "7 天", count: 24_906 },
  { id: "30d", label: "30 天", count: 112_438 },
]

const AGENTS: UsageFilterOption[] = [
  { id: "main", label: "主 Agent", count: 18_642, hint: "含子 Agent 的合并计数" },
  { id: "review", label: "代码审查", count: 3_204 },
  { id: "research", label: "资料检索", count: 1_876 },
  { id: "ops", label: "发布值守", count: 1_184, disabled: true },
]

const MODELS: UsageFilterOption[] = [
  { id: "claude-sonnet", label: "claude-sonnet-4.5", count: 12_408 },
  { id: "gpt-5.1", label: "gpt-5.1", count: 7_962 },
  { id: "gemini-3-pro", label: "gemini-3-pro", count: 3_118 },
  { id: "qwen3-coder", label: "qwen3-coder", count: 1_418 },
]

const TOKEN_KINDS: UsageFilterOption[] = [
  { id: "input", label: "输入", count: 12_842_000 },
  { id: "output", label: "输出", count: 4_186_000 },
  { id: "reasoning", label: "推理", count: 986_000 },
  { id: "cache-read", label: "缓存读", count: 3_420_000 },
  { id: "cache-write", label: "缓存写", count: 612_000 },
]

const INITIAL_FILTER: UsageFilterValue = {
  range: "7d",
  agents: ["main"],
  models: [],
  tokenKinds: ["input", "output"],
}

function UsageFilterBarDemo() {
  const [value, setValue] = React.useState<UsageFilterValue>(INITIAL_FILTER)

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      <UsageFilterBar
        value={value}
        onChange={setValue}
        ranges={RANGES}
        agents={AGENTS}
        models={MODELS}
        tokenKinds={TOKEN_KINDS}
        onReset={() => setValue(INITIAL_FILTER)}
      />
      <p className="text-xs text-muted-foreground">
        当前查询：{value.range} · {value.agents.length} 个 Agent · {value.models.length} 个模型 ·{" "}
        {value.tokenKinds.length} 类 token（组件自身不存状态，全部由外部持有）
      </p>
    </div>
  )
}

const COST_AMOUNTS = [
  { currency: "USD", amount: 312.42 },
  { currency: "CNY", amount: 2_238.61 },
]

const COST_BREAKDOWN: CostModelShare[] = [
  { id: "sonnet", label: "claude-sonnet-4.5", amount: 168.24, share: 0.538 },
  { id: "gpt", label: "gpt-5.1", amount: 92.6, share: 0.296 },
  { id: "gemini", label: "gemini-3-pro", amount: 38.42, share: 0.123 },
  { id: "qwen", label: "qwen3-coder", amount: 13.16, share: 0.043 },
  { id: "embed", label: "local-embed", amount: null, share: null, unpriced: true },
]

function CostSummaryDemo() {
  const [full, setFull] = React.useState(false)

  return (
    <div className="mx-auto w-full max-w-md">
      <CostSummaryCard
        description="统计 7 天内所有已计价调用，按厂商列表价折算"
        amounts={COST_AMOUNTS}
        breakdown={COST_BREAKDOWN}
        breakdownLimit={full ? COST_BREAKDOWN.length : 3}
        unpricedTokens={482_000}
        onBreakdown={() => setFull((current) => !current)}
        actions={
          <Button size="xs" variant="ghost" onClick={() => setFull((current) => !current)}>
            {full ? "收起" : "展开"}
          </Button>
        }
      />
    </div>
  )
}

const CACHE_GOOD: CacheHitStatProps = {
  hitRate: 78.4,
  cacheReadTokens: 3_420_000,
  cacheWriteTokens: 612_000,
  savedCost: 24.86,
  hint: "节省额按缓存读单价与输入单价的差额估算",
}

const CACHE_WEAK: CacheHitStatProps = {
  hitRate: 41.2,
  cacheReadTokens: 980_000,
  cacheWriteTokens: 1_240_000,
  savedCost: 6.12,
  hint: "写缓存偏多：多为一次性长上下文，提示词前缀不稳定",
}

function CacheHitStatDemo() {
  const [weak, setWeak] = React.useState(false)

  return (
    <div className="mx-auto w-full max-w-sm">
      <CacheHitStat
        {...(weak ? CACHE_WEAK : CACHE_GOOD)}
        description="主 Agent 与子 Agent 合并口径"
        actions={
          <Button size="xs" variant="ghost" onClick={() => setWeak((current) => !current)}>
            {weak ? "良好" : "偏弱"}
          </Button>
        }
      />
    </div>
  )
}

const TREND: Record<string, { value: number; delta: number; series: number[] }> = {
  "24h": {
    value: 1_284_000,
    delta: 0.14,
    series: [420, 468, 512, 498, 540, 606, 588, 642, 684, 651, 702, 748, 726, 781],
  },
  "7d": {
    value: 8_960_000,
    delta: 0.22,
    series: [612, 588, 704, 690, 812, 778, 902, 858, 986, 940, 1_072, 1_018, 1_154, 1_212],
  },
  "30d": {
    value: 32_400_000,
    delta: 0.31,
    series: [2_104, 1_986, 2_262, 2_188, 2_420, 2_362, 2_580, 2_504, 2_682, 2_620, 2_840, 2_762, 2_958, 3_052],
  },
}

function UsageTrendDemo() {
  const [range, setRange] = React.useState<keyof typeof TREND>("7d")
  const point = TREND[range]

  return (
    <div className="mx-auto w-full max-w-sm">
      <UsageTrendCard
        label="Tokens 消耗"
        value={point.value}
        format="compact"
        decimals={2}
        delta={point.delta}
        deltaLabel="较上期"
        series={point.series}
        unit="tokens"
        footnote="采样粒度为 8 小时，缺测区间会断开折线"
        actions={
          <div className="flex items-center gap-1">
            {(Object.keys(TREND) as Array<keyof typeof TREND>).map((key) => (
              <Button
                key={key}
                size="xs"
                variant={range === key ? "secondary" : "ghost"}
                onClick={() => setRange(key)}
              >
                {key}
              </Button>
            ))}
          </div>
        }
      />
    </div>
  )
}

function CoverageNoticeDemo() {
  const [retries, setRetries] = React.useState(0)

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
      <CoverageNotice
        status="complete"
        sourceCount={{ ready: 5, total: 5 }}
        lastObservedAt="2026-02-11T09:42:00Z"
        lastObservedLabel="3 分钟前"
      />
      <CoverageNotice
        status="partial"
        sourceCount={{ ready: 3, total: 5 }}
        lastObservedAt="2026-02-11T09:38:00Z"
        lastObservedLabel="7 分钟前"
        pendingSources={[
          { id: "cursor", label: "Cursor 用量", detail: "等待本地 CLI 回传" },
          { id: "codex", label: "Codex 会话", detail: "上次同步失败" },
          { id: "gemini", label: "Gemini CLI", detail: "尚未完成首次读取" },
          { id: "mcp", label: "MCP 工具调用" },
        ]}
        onRetry={() => setRetries((current) => current + 1)}
      />
      <CoverageNotice
        status="unavailable"
        sourceCount={{ ready: 0, total: 4 }}
        pendingSources={[{ id: "ledger", label: "用量账本", detail: "账本目录不存在" }]}
        description="读取用量账本失败，本次统计不包含任何调用。"
        onRetry={() => setRetries((current) => current + 1)}
      />
      <p className="text-xs text-muted-foreground">已触发重新读取 {retries} 次</p>
    </div>
  )
}

export const BATCH_U2_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-usage-filter-bar",
    group: "L2 · 批量统计组件",
    navTitle: "用量筛选栏",
    title: "用量筛选栏 (Usage Filter Bar)",
    badge: "U2 用量总览",
    sourceOrigin: "custom-block",
    registryName: "block-usage-filter-bar",
    sourcePath: "registry-web/registry/blocks/usage/usage-filter-bar.tsx",
    description:
      "完全受控的时间范围与 Agent / 模型 / Token 种类筛选：范围内选择器、带命中数的多选胶囊，窄容器把二次条件收进「筛选」开关，含加载骨架与空态。",
    keywords:
      "usage filter range agent model token controlled 筛选 时间范围 用量 受控 胶囊",
    usageSnippet: `import { UsageFilterBar, type UsageFilterValue } from "@/components/blocks/usage/usage-filter-bar"

const [filters, setFilters] = useState<UsageFilterValue>({
  range: "7d",
  agents: [],
  models: [],
  tokenKinds: [],
})

<UsageFilterBar
  value={filters}
  onChange={setFilters}
  ranges={[{ id: "7d", label: "7 天", count: 24906 }]}
  agents={[{ id: "main", label: "主 Agent", count: 18642 }]}
  models={[{ id: "claude-sonnet", label: "claude-sonnet-4.5" }]}
  tokenKinds={[{ id: "input", label: "输入" }]}
/>`,
    render: () => <UsageFilterBarDemo />,
  },
  {
    id: "block-cost-summary-card",
    group: "L2 · 批量统计组件",
    navTitle: "成本汇总卡",
    title: "成本汇总卡 (Cost Summary Card)",
    sourceOrigin: "custom-block",
    registryName: "block-cost-summary-card",
    sourcePath: "registry-web/registry/blocks/usage/cost-summary-card.tsx",
    description:
      "主币种大数字 + 次要币种并列，按模型拆分占比条；未定价 token 以虚线提示条单独标注，避免把缺价误读为零成本。",
    keywords:
      "cost summary currency multi-currency breakdown unpriced 成本 汇总 币种 模型拆分 未定价",
    usageSnippet: `import { CostSummaryCard } from "@/components/blocks/usage/cost-summary-card"

<CostSummaryCard
  amounts={[
    { currency: "USD", amount: 312.42 },
    { currency: "CNY", amount: 2238.61 },
  ]}
  breakdown={[
    { id: "sonnet", label: "claude-sonnet-4.5", amount: 168.24, share: 0.538 },
  ]}
  unpricedTokens={482000}
  onBreakdown={() => openModelBreakdown()}
/>`,
    render: () => <CostSummaryDemo />,
  },
  {
    id: "block-cache-hit-stat",
    group: "L2 · 批量统计组件",
    navTitle: "缓存命中指标",
    title: "缓存命中指标 (Cache Hit Stat)",
    sourceOrigin: "custom-block",
    registryName: "block-cache-hit-stat",
    sourcePath: "registry-web/registry/blocks/usage/cache-hit-stat.tsx",
    description:
      "命中率大数字配语义进度条（60% / 85% 两档换色），拆分读缓存与写缓存 token，并给出估算节省成本。",
    keywords:
      "cache hit rate read write saved cost 缓存 命中率 读缓存 写缓存 节省",
    usageSnippet: `import { CacheHitStat } from "@/components/blocks/usage/cache-hit-stat"

<CacheHitStat
  hitRate={78.4}
  cacheReadTokens={3420000}
  cacheWriteTokens={612000}
  savedCost={24.86}
  thresholds={{ good: 60, excellent: 85 }}
/>`,
    render: () => <CacheHitStatDemo />,
  },
  {
    id: "block-usage-trend-card",
    group: "L2 · 批量统计组件",
    navTitle: "用量趋势卡",
    title: "用量趋势卡 (Usage Trend Card)",
    sourceOrigin: "custom-block",
    registryName: "block-usage-trend-card",
    sourcePath: "registry-web/registry/blocks/usage/usage-trend-card.tsx",
    description:
      "标题、当前值、环比角标与 fx-trend-sparkline 折线：折线跟随容器宽度重绘、缺测点断开，减少动效时自动静态呈现。",
    keywords:
      "usage trend sparkline delta tokens 趋势 折线 环比 用量 采样",
    usageSnippet: `import { UsageTrendCard } from "@/components/blocks/usage/usage-trend-card"

<UsageTrendCard
  label="Tokens 消耗"
  value={8960000}
  format="compact"
  delta={0.22}
  deltaLabel="较上期"
  series={[612, 588, 704, 690, 812, 778, 902, 858, 986]}
  tone="primary"
/>`,
    render: () => <UsageTrendDemo />,
  },
  {
    id: "block-coverage-notice",
    group: "L2 · 批量统计组件",
    navTitle: "数据覆盖提示",
    title: "数据覆盖提示 (Coverage Notice)",
    sourceOrigin: "custom-block",
    registryName: "block-coverage-notice",
    sourcePath: "registry-web/registry/blocks/usage/coverage-notice.tsx",
    description:
      "complete / partial / unavailable 三档覆盖状态，标注覆盖源计数、最后观测时间与待读数据源，问题态提供重新读取入口。",
    keywords:
      "coverage notice partial unavailable stale pending sources 覆盖 提示 待读源 观测时间",
    usageSnippet: `import { CoverageNotice } from "@/components/blocks/usage/coverage-notice"

<CoverageNotice
  status="partial"
  sourceCount={{ ready: 3, total: 5 }}
  lastObservedAt="2026-02-11T09:38:00Z"
  lastObservedLabel="7 分钟前"
  pendingSources={[{ id: "cursor", label: "Cursor 用量", detail: "等待本地 CLI 回传" }]}
  onRetry={refreshUsage}
/>`,
    render: () => <CoverageNoticeDemo />,
  },
]
