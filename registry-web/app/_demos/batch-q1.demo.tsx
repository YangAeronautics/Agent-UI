"use client"

import * as React from "react"

import { QuotaCard, type QuotaWindowItem } from "@/registry/blocks/quota/quota-card"
import {
  QuotaHistoryChart,
  type QuotaHistoryPoint,
} from "@/registry/blocks/quota/quota-history-chart"
import { QuotaTable, type QuotaTableRow } from "@/registry/blocks/quota/quota-table"
import {
  QuotaWindowBars,
  type QuotaWindowBarItem,
} from "@/registry/blocks/quota/quota-window-bars"
import {
  ResetCreditList,
  type ResetCreditItem,
} from "@/registry/blocks/quota/reset-credit-list"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

const CLAUDE_WINDOWS: QuotaWindowItem[] = [
  { id: "5h", label: "5 小时窗口", windowShort: "5h", usedPercent: 92.4, usedLabel: "1.85M", limitLabel: "2M", resetLabel: "2 小时 46 分后重置" },
  { id: "week", label: "周额度 · 全模型", windowShort: "week", usedPercent: 68.2, usedLabel: "12.4M", limitLabel: "18M", resetLabel: "周二 15:00 重置" },
  { id: "month", label: "月额度 · Pro", windowShort: "month", usedPercent: 41.5, usedLabel: "8.3M", limitLabel: "20M", resetLabel: "12 月 28 日重置" },
]

const CLAUDE_BARS: QuotaWindowBarItem[] = [
  { id: "5h", label: "5 小时窗口", windowShort: "5h", usedPercent: 92.4, usedLabel: "1.85M tokens", limitLabel: "2M", resetLabel: "剩 2 小时 46 分" },
  { id: "week", label: "周额度 · 全模型", windowShort: "week", usedPercent: 68.2, usedLabel: "12.4M tokens", limitLabel: "18M", resetLabel: "周二 15:00" },
  { id: "month", label: "月额度 · Pro", windowShort: "month", usedPercent: 41.5, usedLabel: "8.3M tokens", limitLabel: "20M", resetLabel: "12 月 28 日" },
]

const ACCOUNT_ROWS: QuotaTableRow[] = [
  { id: "claude-5h", account: "Claude Max", plan: "Max 5×", provider: "anthropic", windowLabel: "5 小时", usedPercent: 92.4, remainingLabel: "0.15M", resetLabel: "2h 46m" },
  { id: "claude-week", account: "Claude Max", plan: "Max 5×", provider: "anthropic", windowLabel: "周", usedPercent: 68.2, remainingLabel: "5.6M", resetLabel: "周二 15:00" },
  { id: "codex-5h", account: "Codex Pro", plan: "Pro", provider: "openai", windowLabel: "5 小时", usedPercent: 71.3, remainingLabel: "287k", resetLabel: "1h 12m" },
  { id: "gemini-day", account: "Gemini Ultra", plan: "Ultra", provider: "google", windowLabel: "日", usedPercent: 38.6, remainingLabel: "61.4%", resetLabel: "今夜 00:00" },
  { id: "glm-month", account: "GLM Coding", plan: "Lite", provider: "zhipu", windowLabel: "月", usedPercent: 12.9, remainingLabel: "87.1%", resetLabel: "1 月 1 日" },
]

/** 7 天一个周期：重置后从低点重新爬升，峰值落在周期末尾 */
const HISTORY_SEGMENTS: QuotaHistoryPoint[][] = [
  [[0, 18], [1, 31], [2, 44], [3, 58], [4, 72], [5, 86], [6, 96]],
  [[7, 8], [8, 22], [9, 35], [10, 47], [11, 63], [12, 77], [13, 88]],
  [[14, 12], [15, 27], [16, 41], [17, 55], [18, 71], [19, 90], [20, 99]],
  [[21, 6], [22, 19], [23, 33], [24, 45], [25, 52], [26, 66], [27, 74]],
  [[28, 9], [29, 31]],
]

const RESET_DAYS = [0, 7, 14, 21, 28]

const INITIAL_CREDITS: ResetCreditItem[] = [
  { id: "credit-5h", label: "5 小时窗口重置", count: 2, expiresAtLabel: "12 月 14 日 23:59", expiresInLabel: "还剩 3 天", status: "available" },
  { id: "credit-week", label: "周额度重置", count: 1, expiresAtLabel: "12 月 12 日 15:00", expiresInLabel: "还剩 6 小时", status: "expiring", note: "仅限全模型窗口" },
  { id: "credit-month", label: "月额度重置", count: 1, expiresAtLabel: "12 月 28 日 00:00", expiresInLabel: "还剩 17 天", status: "available" },
  { id: "credit-used", label: "5 小时窗口重置", count: 0, expiresAtLabel: "12 月 10 日 09:20", expiresInLabel: "已用完", status: "used" },
  { id: "credit-expired", label: "周额度重置", count: 1, expiresAtLabel: "12 月 5 日 15:00", expiresInLabel: "已过期 6 天", status: "expired" },
]

function QuotaCardDemo() {
  const [compact, setCompact] = React.useState(false)
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <QuotaCard
        account={{ name: "Claude Max", plan: "Max 5×", provider: "anthropic" }}
        windows={CLAUDE_WINDOWS}
        pace={{ projectedPercent: 78, label: "按当前速率周末触顶，建议先收紧 5 小时窗口" }}
        updatedAtLabel="12:04 读取 · 本地账本"
        compact={compact}
        actions={
          <Button variant="ghost" size="xs" onClick={() => setCompact((value) => !value)}>
            {compact ? "展开" : "紧凑"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        「紧凑」去掉大数字读数，用于侧栏多账户堆叠；竖线为 Pace 外推点。
      </p>
    </div>
  )
}

function QuotaTableDemo() {
  const [loading, setLoading] = React.useState(false)
  return (
    <div className="flex w-full max-w-4xl flex-col gap-2">
      <QuotaTable
        rows={loading ? [] : ACCOUNT_ROWS}
        loading={loading}
        label="账户配额"
        description="5 个账户 · 6 个窗口 · 12:04 读取"
        actions={
          <Button variant={loading ? "secondary" : "outline"} size="xs" onClick={() => setLoading((value) => !value)}>
            骨架
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        容器窄于 42rem 时自动折叠为账户卡片行，不出现横向滚动。
      </p>
    </div>
  )
}

function QuotaHistoryDemo() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <QuotaHistoryChart
        segments={HISTORY_SEGMENTS}
        resets={RESET_DAYS}
        peak={{ x: 20, y: 99 }}
        label="5 小时窗口 · 30 天读数"
        dayCount={30}
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        每 7 天重置一次：折线在重置处断开，虚线标出重置日与 70/90% 阈值。
      </p>
    </div>
  )
}

function ResetCreditDemo() {
  const [items, setItems] = React.useState<ResetCreditItem[]>(INITIAL_CREDITS)
  const consume = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id && item.count !== null && item.count > 0
          ? {
              ...item,
              count: item.count - 1,
              /* 扣到 0 就没有可用的重置额度了，状态跟着翻转，按钮才不会变成死键 */
              status: item.count - 1 === 0 ? "used" : item.status,
            }
          : item
      )
    )
  }
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <ResetCreditList items={items} label="重置额度" description="到期未用会自动作废" onUse={consume} />
      <p className="px-0.5 text-xs text-muted-foreground">
        点「使用」扣减次数；已用完与已过期的行整行降权，不给操作按钮。
      </p>
    </div>
  )
}

function QuotaWindowBarsDemo() {
  const [compact, setCompact] = React.useState(false)
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <QuotaWindowBars
        windows={CLAUDE_BARS}
        accountLabel="Claude Max · 窗口用量"
        compact={compact}
        actions={
          <Button variant="ghost" size="xs" onClick={() => setCompact((value) => !value)}>
            {compact ? "详细" : "紧凑"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        同一尺度并排比较：5 小时窗口已越过 90% 刻度，周额度仍在 70% 以下。
      </p>
    </div>
  )
}

export const BATCH_Q1_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-quota-card",
    group: "L2 · 批量统计组件",
    navTitle: "配额卡",
    title: "单账户配额卡 (Quota Card)",
    sourceOrigin: "custom-block",
    registryName: "block-quota-card",
    sourcePath: "registry-web/registry/blocks/quota/quota-card.tsx",
    description:
      "一个账户的多条窗口（5 小时 / 周 / 月）共用一张卡：已用百分比、重置说明、Pace 外推与 70/90% 阈值状态色，并提供紧凑形态。",
    keywords: "quota card limit window pace reset threshold 配额 窗口 重置 阈值 订阅",
    usageSnippet: `import { QuotaCard } from "@/components/blocks/quota/quota-card"

<QuotaCard
  account={{ name: "Claude Max", plan: "Max 5×", provider: "anthropic" }}
  windows={[
    { id: "5h", label: "5 小时窗口", usedPercent: 92.4, resetLabel: "2h 46m 后重置" },
    { id: "week", label: "周额度", usedPercent: 68.2, resetLabel: "周二 15:00 重置" },
  ]}
  pace={{ projectedPercent: 78 }}
  compact={false}
/>`,
    render: () => <QuotaCardDemo />,
  },
  {
    id: "block-quota-table",
    group: "L2 · 批量统计组件",
    navTitle: "配额密集表",
    title: "多账户配额密集表 (Quota Table)",
    sourceOrigin: "custom-block",
    registryName: "block-quota-table",
    sourcePath: "registry-web/registry/blocks/quota/quota-table.tsx",
    description:
      "账户 / 计划 / 窗口 / 已用 / 剩余 / 重置六列密集表，宽容器给 true table，窄容器自动折叠成卡片行，含骨架与空态。",
    keywords: "quota table accounts plan window remaining reset 配额 表格 账户 多账户",
    usageSnippet: `import { QuotaTable } from "@/components/blocks/quota/quota-table"

<QuotaTable
  rows={rows}
  label="账户配额"
  description="5 个账户 · 12:04 读取"
  loading={isLoading}
/>`,
    render: () => <QuotaTableDemo />,
  },
  {
    id: "block-quota-history-chart",
    group: "L2 · 批量统计组件",
    navTitle: "配额历史折线",
    title: "30 天配额历史 (Quota History Chart)",
    sourceOrigin: "custom-block",
    registryName: "block-quota-history-chart",
    sourcePath: "registry-web/registry/blocks/quota/quota-history-chart.tsx",
    description:
      "纯 SVG 分段折线：按周期断开，重置处画竖线与三角标记，标出周期峰值及 70/90% 阈值参考线，随容器宽度实时重绘。",
    keywords: "quota history chart 30 day reset marker peak svg 配额 历史 折线 重置 峰值",
    usageSnippet: `import { QuotaHistoryChart } from "@/components/blocks/quota/quota-history-chart"

<QuotaHistoryChart
  segments={[[[0, 18], [1, 31]], [[7, 8], [8, 22]]]}
  resets={[7, 14, 21]}
  peak={{ x: 20, y: 99 }}
  label="5 小时窗口 · 30 天读数"
  dayCount={30}
/>`,
    render: () => <QuotaHistoryDemo />,
  },
  {
    id: "block-reset-credit-list",
    group: "L2 · 批量统计组件",
    navTitle: "重置额度列表",
    title: "重置额度列表 (Reset Credit List)",
    sourceOrigin: "custom-block",
    registryName: "block-reset-credit-list",
    sourcePath: "registry-web/registry/blocks/quota/reset-credit-list.tsx",
    description:
      "可过期重置券清单：次数、到期时间、相对剩余时间与可用/即将到期/已用/已过期四态，行内提供使用操作槽。",
    keywords: "reset credit list expiry available used expired 重置 额度 过期 次数",
    usageSnippet: `import { ResetCreditList } from "@/components/blocks/quota/reset-credit-list"

<ResetCreditList
  items={credits}
  label="重置额度"
  onUse={(id) => consumeResetCredit(id)}
/>`,
    render: () => <ResetCreditDemo />,
  },
  {
    id: "block-quota-window-bars",
    group: "L2 · 批量统计组件",
    navTitle: "多窗口用量条组",
    title: "多窗口用量条组 (Quota Window Bars)",
    sourceOrigin: "custom-block",
    registryName: "block-quota-window-bars",
    sourcePath: "registry-web/registry/blocks/quota/quota-window-bars.tsx",
    description:
      "同一账户 5h / 周 / 月多条窗口同尺度横向条组，70% 与 90% 阈值刻度内嵌在轨道上并自动换色，头部标出最紧窗口。",
    keywords: "quota window bars threshold 70 90 compact 配额 窗口 条组 阈值 多窗口",
    usageSnippet: `import { QuotaWindowBars } from "@/components/blocks/quota/quota-window-bars"

<QuotaWindowBars
  windows={windows}
  accountLabel="Claude Max · 窗口用量"
  warningAt={70}
  criticalAt={90}
/>`,
    render: () => <QuotaWindowBarsDemo />,
  },
]
