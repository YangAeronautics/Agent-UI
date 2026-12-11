"use client"

import * as React from "react"

import { DeltaBadge } from "@/registry/motion/text/delta-badge"
import {
  LegendList,
  type LegendListItem,
} from "@/registry/motion/surfaces/legend-list"
import { MiniBars } from "@/registry/motion/surfaces/mini-bars"
import { ProgressRing } from "@/registry/motion/surfaces/progress-ring"
import { StatTile } from "@/registry/motion/surfaces/stat-tile"
import { Button } from "@/registry/ui/button"

import type { SingleComponentItem } from "./types"

/* ============================================================================
 * 确定性 fixtures：全部写死，不读时间也不摇随机数，截图与复查永远一致
 * ============================================================================ */

const TOKENS_BY_DAY: Array<number | null> = [
  182_400, 214_800, 168_200, 262_400, 298_600, 241_900, 0, 312_500, 286_100,
  334_800, 301_200, 368_400, 352_900, 402_700,
]

const DENSE_30D: Array<number | null> = Array.from(
  { length: 30 },
  (_, index) => 42_000 + ((index * 37) % 19) * 3_800
)

const MODEL_SHARES: LegendListItem[] = [
  { id: "sonnet", label: "Claude Sonnet 4.6", value: 1_842_600, series: 1 },
  { id: "gpt", label: "GPT-5.2", value: 968_400, series: 2 },
  { id: "gemini", label: "Gemini 3 Pro", value: 612_800, series: 3 },
  { id: "haiku", label: "Claude Haiku 4.5", value: 284_100, series: 4 },
  { id: "embed", label: "本地嵌入模型 (bge-m3)", value: null, series: 5 },
]

const compactTokens = (value: number) => `${(value / 1_000_000).toFixed(2)}M`

/* ============================================================================
 * 微舞台：走廊卡片很小，所以每个舞台只演示一个主张
 * ============================================================================ */

function DeltaBadgeStage() {
  const samples = [0.124, -0.083, 0]
  const [step, setStep] = React.useState(0)

  return (
    <div className="flex w-full max-w-[260px] flex-col gap-2 rounded-xl border bg-card p-3">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">本周 Tokens</span>
        <DeltaBadge value={samples[step % samples.length]} size="md" />
      </div>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">错误率</span>
        <DeltaBadge value={2.1} unit="points" variant="plain" context="较昨日" />
      </div>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">缺测窗口</span>
        <DeltaBadge value={null} />
      </div>
      <Button
        size="xs"
        variant="outline"
        onClick={() => setStep((value) => value + 1)}
      >
        切换涨 / 跌 / 持平
      </Button>
    </div>
  )
}

function MiniBarsStage() {
  const [values, setValues] = React.useState<Array<number | null>>(TOKENS_BY_DAY)

  return (
    <div className="flex w-full max-w-[260px] flex-col gap-3 rounded-xl border bg-card p-3">
      <div className="flex flex-col gap-1">
        <span className="truncate text-xs text-muted-foreground">14 天请求量</span>
        <MiniBars
          values={values}
          height={36}
          label="14 天请求量"
          formatValue={(value) => `${Math.round(value / 1000)}k`}
        />
      </div>
      <div className="flex flex-col gap-1">
        <span className="truncate text-xs text-muted-foreground">30 天（自动合并）</span>
        <MiniBars
          values={DENSE_30D}
          height={26}
          barGap={1}
          radius="full"
          tone="info"
          maxBars={18}
        />
      </div>
      <Button
        size="xs"
        variant="outline"
        onClick={() => setValues((prev) => (prev.length === 0 ? TOKENS_BY_DAY : []))}
      >
        {values.length === 0 ? "载入数据" : "切换空态"}
      </Button>
    </div>
  )
}

function ProgressRingStage() {
  const [value, setValue] = React.useState(68)

  return (
    <div className="flex w-full max-w-[260px] items-center gap-3 rounded-xl border bg-card p-3">
      <ProgressRing
        value={value}
        size={72}
        label="5 小时窗口已用"
        caption="2h46m 后重置"
        thresholds={{ warning: 70, danger: 90 }}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="truncate text-xs font-medium text-foreground">5h 配额</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {value}% 已用 · 阈值 70 / 90
        </p>
        <Button
          size="xs"
          variant="outline"
          onClick={() => setValue((prev) => (prev >= 95 ? 24 : prev + 14))}
        >
          增加用量
        </Button>
      </div>
    </div>
  )
}

function LegendListStage() {
  const [items, setItems] = React.useState<LegendListItem[]>(MODEL_SHARES)

  return (
    <div className="flex w-full max-w-[260px] flex-col gap-2 rounded-xl border bg-card p-3">
      <LegendList
        items={items}
        label="按模型分布"
        formatValue={compactTokens}
        emptyTitle="暂无模型用量"
        emptyDescription="窗口内没有产生调用。"
      />
      <Button
        size="xs"
        variant="outline"
        onClick={() => setItems((prev) => (prev.length === 0 ? MODEL_SHARES : []))}
      >
        {items.length === 0 ? "载入示例" : "切换空态"}
      </Button>
    </div>
  )
}

function StatTileStage() {
  return (
    <div className="flex w-full max-w-[260px] flex-col gap-3">
      <StatTile
        label="今日 Tokens"
        value={1_284_600}
        format="compact"
        delta={0.124}
        series={TOKENS_BY_DAY}
        emphasis
        footer={
          <span className="flex min-w-0 items-center justify-between gap-2">
            <span className="truncate">12 分钟前同步</span>
            <span className="shrink-0 tabular-nums">6.2 req/s</span>
          </span>
        }
      />
      <StatTile
        label="平均首字延迟"
        value={null}
        unit="ms"
        size="sm"
        emptyHint="窗口内无样本"
      />
    </div>
  )
}

/* ============================================================================
 * 走廊条目
 * ============================================================================ */

export const BATCH_M1_ITEMS: SingleComponentItem[] = [
  {
    id: "single-fx-delta-badge",
    title: "涨跌角标",
    registryName: "fx-delta-badge",
    category: "motion",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/motion/text/delta-badge.tsx",
    description:
      "只报方向和幅度的环比角标：不用红绿判好坏，涨跌持平各有完整读屏句子。",
    keywords: "delta trend badge up down 环比 涨跌 增量 角标 趋势",
    usageSnippet: `import { DeltaBadge } from "@/components/motion/text/delta-badge"

<DeltaBadge value={0.124} context="较上期" />
<DeltaBadge value={-2.1} unit="points" variant="plain" />
<DeltaBadge value={null} />`,
    render: () => <DeltaBadgeStage />,
  },
  {
    id: "single-fx-mini-bars",
    title: "微型条形组",
    registryName: "fx-mini-bars",
    category: "motion",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/motion/surfaces/mini-bars.tsx",
    description:
      "趋势折线的柱状版本：按峰值归一、缺测留空槽、末根强调，过密时自动合桶。",
    keywords: "mini bars histogram sparkline 柱状 迷你 趋势 条形 微图",
    usageSnippet: `import { MiniBars } from "@/components/motion/surfaces/mini-bars"

<MiniBars
  values={dailyTokens}
  height={36}
  tone="primary"
  emphasizeLast
  formatValue={(value) => \`\${Math.round(value / 1000)}k\`}
/>`,
    render: () => <MiniBarsStage />,
  },
  {
    id: "single-fx-progress-ring",
    title: "单值进度环",
    registryName: "fx-progress-ring",
    category: "motion",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/motion/surfaces/progress-ring.tsx",
    description:
      "0–100 的单值进度环，过 70 / 90 阈值自动换色，中心可换成金额或图标。",
    keywords: "progress ring donut gauge quota 进度环 环形 配额 占比 阈值",
    usageSnippet: `import { ProgressRing } from "@/components/motion/surfaces/progress-ring"

<ProgressRing
  value={68}
  size={72}
  label="5 小时窗口已用"
  caption="2h46m 后重置"
  thresholds={{ warning: 70, danger: 90 }}
/>`,
    render: () => <ProgressRingStage />,
  },
  {
    id: "single-fx-legend-list",
    title: "图例占比列表",
    registryName: "fx-legend-list",
    category: "motion",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/motion/surfaces/legend-list.tsx",
    description:
      "色点、名称、数值与占比条四件一体的图例列表，缺测项显示破折号不计入占比。",
    keywords: "legend share breakdown list 图例 占比 列表 分布 排行",
    usageSnippet: `import { LegendList } from "@/components/motion/surfaces/legend-list"

<LegendList
  label="按模型分布"
  items={modelShares}
  formatValue={(value) => \`\${(value / 1_000_000).toFixed(2)}M\`}
/>`,
    render: () => <LegendListStage />,
  },
  {
    id: "single-fx-stat-tile",
    title: "单指标砖",
    registryName: "fx-stat-tile",
    category: "motion",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/motion/surfaces/stat-tile.tsx",
    description:
      "一格指标：标签、滚动数值、环比角标加迷你趋势，是 KPI 网格的最小单元。",
    keywords: "stat tile kpi metric countup 指标 砖 统计 数字 趋势",
    usageSnippet: `import { StatTile } from "@/components/motion/surfaces/stat-tile"

<StatTile
  label="今日 Tokens"
  value={1_284_600}
  format="compact"
  delta={0.124}
  series={dailyTokens}
  footer="12 分钟前同步"
/>`,
    render: () => <StatTileStage />,
  },
]
