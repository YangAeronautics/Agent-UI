"use client"

import * as React from "react"

import { Button } from "@/registry/ui/button"
import {
  AgentBreakdownDonut,
  type AgentUsageSlice,
} from "@/registry/blocks/usage/agent-breakdown-donut"
import { HourHeatmap } from "@/registry/blocks/usage/hour-heatmap"
import {
  ModelUsageList,
  type ModelUsageItem,
} from "@/registry/blocks/usage/model-usage-list"
import {
  TokenUsageChart,
  type TokenUsageBucket,
} from "@/registry/blocks/usage/token-usage-chart"
import {
  UsageHeatmap,
  type UsageHeatmapDay,
} from "@/registry/blocks/usage/usage-heatmap"

import type { ShowcaseEntry } from "./types"

/* ---- 确定性 fixtures：固定结束日期 + 三角函数，不用 Math.random() ---- */

const DAY_MS = 86_400_000
const END = Date.UTC(2026, 2, 31)
const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10)

/** 两条周期不同的正弦叠加，读数看着像真实日活但每次渲染一致 */
function wave(index: number, seed: number, base: number, spread: number) {
  const a = Math.sin((index + seed) * 0.72)
  const b = Math.cos((index * 0.37 + seed) * 1.93)
  return Math.max(0, Math.round(base + spread * (a * 0.62 + b * 0.38)))
}

const DAILY_BUCKETS: TokenUsageBucket[] = Array.from({ length: 21 }, (_, index) => {
  const date = new Date(END - (20 - index) * DAY_MS)
  const stamp = `${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate()
  ).padStart(2, "0")}`
  return {
    label: stamp,
    caption: `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`,
    values: {
      cacheRead: wave(index, 1, 486_000, 208_000),
      cacheWrite: wave(index, 2, 132_000, 74_000),
      input: wave(index, 3, 268_000, 96_000),
      output: wave(index, 4, 186_000, 82_000),
      reasoning: wave(index, 5, 94_000, 54_000),
    },
  }
})

const CALENDAR_DAYS: UsageHeatmapDay[] = Array.from({ length: 371 }, (_, index) => {
  const time = END - (370 - index) * DAY_MS
  const weekday = new Date(time).getUTCDay()
  const weekendFactor = weekday === 0 || weekday === 6 ? 0.42 : 1
  const idle = index % 13 === 4
  const raw = wave(index, 9, 640_000, 520_000) * weekendFactor
  return { date: isoOf(time), value: idle ? 0 : raw }
})

const BUSY_HOURS = new Set([9, 10, 11, 14, 15, 16, 20, 21, 22])

const HOUR_ROWS: Array<Array<number | null>> = Array.from({ length: 7 }, (_, row) =>
  Array.from({ length: 24 }, (_, hour) => {
    if (hour < 6) return null
    const weekend = row >= 5
    const busy = BUSY_HOURS.has(hour) ? 1 : 0.28
    const shape = 0.72 + 0.28 * Math.abs(Math.sin((row * 24 + hour) * 0.87))
    const value = 960_000 * (weekend ? busy * 0.46 : busy) * shape
    return Math.round(value)
  })
)

const AGENT_SLICES: AgentUsageSlice[] = [
  { id: "builder", label: "builder-3", value: 4_820_000, hint: "38 个会话" },
  { id: "verifier", label: "verifier", value: 2_140_000, hint: "21 个会话" },
  { id: "coordinator", label: "coordinator", value: 1_680_000, hint: "9 个会话" },
  { id: "research", label: "research-reader", value: 940_000, hint: "6 个会话" },
  { id: "review", label: "review-pass", value: 322_000, hint: "3 个会话" },
]

const MODEL_ROWS: ModelUsageItem[] = [
  {
    id: "opus",
    model: "claude-opus-4.6",
    provider: "Anthropic",
    tokens: 4_268_000,
    cost: 186.42,
    currency: "USD",
    requests: 1_284,
  },
  {
    id: "sonnet",
    model: "claude-sonnet-4.6",
    provider: "Anthropic",
    tokens: 3_104_000,
    cost: 92.18,
    currency: "USD",
    requests: 2_041,
  },
  {
    id: "gpt",
    model: "gpt-5.2-codex",
    provider: "OpenAI",
    tokens: 1_862_000,
    cost: 64.03,
    currency: "USD",
    requests: 918,
  },
  {
    id: "gemini",
    model: "gemini-3-pro",
    provider: "Google",
    tokens: 842_000,
    cost: 27.66,
    currency: "USD",
    requests: 402,
  },
  {
    id: "haiku",
    model: "claude-haiku-4.5",
    provider: "Anthropic",
    tokens: 486_000,
    cost: 6.14,
    currency: "USD",
    requests: 731,
  },
  {
    id: "local",
    model: "qwen3-coder-30b",
    provider: "Local",
    tokens: 214_000,
    cost: 0,
    currency: "USD",
    requests: 168,
  },
]

const RANGES: Array<{ days: number; label: string }> = [
  { days: 7, label: "7 天" },
  { days: 14, label: "14 天" },
  { days: 21, label: "21 天" },
]

function TokenChartDemo() {
  const [days, setDays] = React.useState(21)
  return (
    <div className="w-full max-w-3xl">
      <TokenUsageChart
        label="Token 用量"
        description="按 5 类 token 堆叠，缓存命中在下、推理在上"
        unitLabel="tokens"
        height={190}
        buckets={DAILY_BUCKETS.slice(-days)}
        actions={
          <div className="flex items-center gap-1">
            {RANGES.map((range) => (
              <Button
                key={range.days}
                size="xs"
                variant={days === range.days ? "secondary" : "ghost"}
                onClick={() => setDays(range.days)}
              >
                {range.label}
              </Button>
            ))}
          </div>
        }
      />
    </div>
  )
}

function CalendarDemo() {
  const [selected, setSelected] = React.useState<string | undefined>(undefined)
  return (
    <div className="w-full max-w-3xl">
      <UsageHeatmap
        label="工作日历"
        description="53 周 × 7 天，按日合计 tokens"
        days={CALENDAR_DAYS}
        selectedDate={selected}
        onSelectDay={(day) => setSelected(day.date === selected ? undefined : day.date)}
        actions={
          <Button size="xs" variant="ghost" onClick={() => setSelected(undefined)}>
            清除选择
          </Button>
        }
      />
    </div>
  )
}

function DonutDemo() {
  const [selected, setSelected] = React.useState<string | undefined>("builder")
  return (
    <div className="w-full max-w-2xl">
      <AgentBreakdownDonut
        label="Agent 用量分账"
        description="近 30 天，父会话与子 Agent 分开计"
        slices={AGENT_SLICES}
        selectedId={selected}
        onSelectSlice={(slice) =>
          setSelected(slice.id === selected ? undefined : slice.id)
        }
        actions={
          <Button size="xs" variant="ghost" onClick={() => setSelected(undefined)}>
            取消选中
          </Button>
        }
      />
    </div>
  )
}

export const BATCH_U1_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-token-usage-chart",
    group: "L2 · 批量统计组件",
    navTitle: "Token 堆叠图",
    title: "Token 用量堆叠图 (Token Usage Chart)",
    sourceOrigin: "custom-block",
    registryName: "block-token-usage-chart",
    sourcePath: "registry-web/registry/blocks/usage/token-usage-chart.tsx",
    description:
      "5 类 token 的时间桶堆叠柱/面积图，纯 SVG 自绘，悬停分项读数 + 可选图例。",
    keywords: "token,usage,stacked,bar,area,chart,用量,堆叠",
    usageSnippet: `<TokenUsageChart
  label="Token 用量"
  buckets={buckets}
  mode="bar"          // "bar" 留缝堆叠柱 | "area" 无缝阶梯面积
  formatValue={(value) => \`\${(value / 1_000_000).toFixed(2)}M\`}
/>`,
    render: () => <TokenChartDemo />,
  },
  {
    id: "block-usage-heatmap",
    group: "L2 · 批量统计组件",
    navTitle: "用量日历",
    title: "用量日历热力图 (Usage Heatmap)",
    sourceOrigin: "custom-block",
    registryName: "block-usage-heatmap",
    sourcePath: "registry-web/registry/blocks/usage/usage-heatmap.tsx",
    description:
      "53 周 × 7 天日历，5 档强度色阶，悬停读数并支持点击选中某一天。",
    keywords: "heatmap,calendar,contribution,streak,日历,热力图",
    usageSnippet: `<UsageHeatmap
  label="工作日历"
  days={days}                       // [{ date: "2026-03-31", value: 892_000 }]
  selectedDate={selectedDate}
  onSelectDay={(day) => setSelectedDate(day.date)}
/>`,
    render: () => <CalendarDemo />,
  },
  {
    id: "block-hour-heatmap",
    group: "L2 · 批量统计组件",
    navTitle: "小时热力图",
    title: "小时热力图 (Hour Heatmap)",
    sourceOrigin: "custom-block",
    registryName: "block-hour-heatmap",
    sourcePath: "registry-web/registry/blocks/usage/hour-heatmap.tsx",
    description: "7×24 网格按星期与小时铺开用量强度，定位一周中最费的时段。",
    keywords: "hour,heatmap,weekday,时段,热力图",
    usageSnippet: `<HourHeatmap
  label="时段分布"
  rows={rows}                        // 7 行 × 24 列，null 表示未采集
  formatValue={(value) => \`\${(value / 1_000).toFixed(0)}K\`}
/>`,
    render: () => (
      <div className="w-full max-w-3xl">
        <HourHeatmap
          label="时段分布"
          description="按星期 × 小时合计，凌晨无记录留空"
          rows={HOUR_ROWS}
        />
      </div>
    ),
  },
  {
    id: "block-agent-breakdown-donut",
    group: "L2 · 批量统计组件",
    navTitle: "Agent 占比环",
    title: "Agent 占比环 (Agent Breakdown Donut)",
    sourceOrigin: "custom-block",
    registryName: "block-agent-breakdown-donut",
    sourcePath: "registry-web/registry/blocks/usage/agent-breakdown-donut.tsx",
    description: "环形占比 + 图例列表 + 中心合计，支持选中某个 Agent 查看份额。",
    keywords: "donut,ring,agent,share,占比,环形",
    usageSnippet: `<AgentBreakdownDonut
  label="Agent 用量分账"
  slices={slices}                    // [{ id, label, value, hint }]
  selectedId={selectedId}
  onSelectSlice={(slice) => setSelectedId(slice.id)}
/>`,
    render: () => <DonutDemo />,
  },
  {
    id: "block-model-usage-list",
    group: "L2 · 批量统计组件",
    navTitle: "模型排行",
    title: "模型用量排行 (Model Usage List)",
    sourceOrigin: "custom-block",
    registryName: "block-model-usage-list",
    sourcePath: "registry-web/registry/blocks/usage/model-usage-list.tsx",
    description: "模型排行：名称、tokens、占比条与成本，默认按 tokens 降序，前三名加重。",
    keywords: "model,ranking,list,cost,排行,模型",
    usageSnippet: `<ModelUsageList
  label="模型用量排行"
  items={items}                      // [{ id, model, provider, tokens, cost }]
  sort                              // 默认 true，按 tokens 降序
/>`,
    render: () => (
      <div className="w-full max-w-2xl">
        <ModelUsageList
          label="模型用量排行"
          description="近 30 天，按 tokens 降序"
          items={MODEL_ROWS}
        />
      </div>
    ),
  },
]
