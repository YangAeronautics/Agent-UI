"use client"

import * as React from "react"

import { BalanceCard } from "@/registry/blocks/quota/balance-card"
import { BudgetMeter, type BudgetSlot } from "@/registry/blocks/quota/budget-meter"
import { PlanValueCard } from "@/registry/blocks/quota/plan-value-card"
import {
  QuotaAlertBanner,
  type QuotaAlertLevel,
} from "@/registry/blocks/quota/quota-alert-banner"
import {
  SpendCapRow,
  type SpendCapWindow,
} from "@/registry/blocks/quota/spend-cap-row"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

const GROUP = "L2 · 批量统计组件"

const SPEND_WINDOWS: SpendCapWindow[] = [
  {
    id: "day",
    label: "日",
    used: 4.82,
    limit: 10,
    projected: 6.4,
    resetLabel: "每日 00:00 (UTC+8) 重置",
  },
  {
    id: "month",
    label: "月",
    used: 76.4,
    limit: 80,
    projected: 91.2,
    resetLabel: "每月 1 日 00:00 (UTC+8) 重置",
  },
  {
    id: "total",
    label: "总",
    used: 210.5,
    limit: 200,
    resetLabel: "总额度不随周期重置",
  },
]

const BUDGET_SLOTS: BudgetSlot[] = [
  {
    id: "day",
    label: "日",
    budget: 12,
    spent: 8.4,
    resetLabel: "每日 00:00 (UTC+8) 重置",
    remainingTimeLabel: "还剩 6 小时",
  },
  {
    id: "week",
    label: "周",
    budget: 60,
    spent: 32.1,
    resetLabel: "每周一 00:00 (UTC+8) 重置",
    remainingTimeLabel: "还剩 2 天",
  },
  {
    id: "month",
    label: "月",
    budget: 200,
    spent: 148.6,
    resetLabel: "每月 1 日 00:00 (UTC+8) 重置",
    remainingTimeLabel: "还剩 11 天",
  },
]

const ALERT_STEPS: Array<{ level: QuotaAlertLevel; percent: number; label: string }> =
  [
    { level: "warning", percent: 72, label: "70% 提醒" },
    { level: "critical", percent: 93, label: "90% 临界" },
    { level: "exhausted", percent: 100, label: "耗尽" },
  ]

/** 下界标记可切换，便于验证「≥」在不完整覆盖时的呈现 */
function PlanValueDemo() {
  const [lowerBound, setLowerBound] = React.useState(true)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <PlanValueCard
        planName="Claude Max 5×"
        monthlyPrice={200}
        apiValue={1284.6}
        periodLabel="11 月账单周期 · 30 天"
        returnIsLowerBound={lowerBound}
        recommendation={{
          action: "keep",
          title: "继续维持当前档位",
          detail: "近 3 个周期回本 5.8×–6.4×，升级后边际收益低于价差。",
          targetPlan: "Max 5×",
        }}
        onRecommendationAction={() => undefined}
      />
      <div className="flex items-center gap-1">
        <Button
          size="xs"
          variant={lowerBound ? "secondary" : "ghost"}
          onClick={() => setLowerBound((value) => !value)}
        >
          下界标记 {lowerBound ? "开" : "关"}
        </Button>
        <span className="text-xs text-muted-foreground">
          覆盖不完整时倍数只能保证下限，界面显示 ≥ 而非等号。
        </span>
      </div>
    </div>
  )
}

/** API 自动读数与手填余额共用同一版式，可切换验证两种来源 */
function BalanceDemo() {
  const [manual, setManual] = React.useState(false)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <BalanceCard
        source={manual ? "manual" : "api"}
        balance={manual ? 18.4 : 42.18}
        startingBalance={manual ? null : 100}
        dailyBurn={manual ? null : 6.4}
        lowThreshold={20}
        updatedLabel={manual ? "手动录入 · 12-11 08:40" : "12-11 09:12 读取 · 3 分钟前"}
        onRefresh={() => undefined}
        onEditBalance={() => setManual((value) => !value)}
      />
      <p className="text-xs text-muted-foreground">
        当前为{manual ? "手填余额（无倒扣进度）" : "API 余额（含本期倒扣 57.8%）"}。
      </p>
    </div>
  )
}

/** 三个窗口分别处于正常、临界、超限，一次看全三种阈值配色 */
function SpendCapDemo() {
  const [compact, setCompact] = React.useState(false)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <SpendCapRow
        keyName="本地开发 Key"
        keyHint="sk-…9f2c"
        windows={SPEND_WINDOWS}
        compact={compact}
        onEditLimits={() => undefined}
      />
      <div className="flex items-center gap-1">
        <Button
          size="xs"
          variant={compact ? "secondary" : "ghost"}
          onClick={() => setCompact((value) => !value)}
        >
          紧凑形态
        </Button>
        <span className="text-xs text-muted-foreground">
          紧凑形态隐藏重置说明与速率推算，适合嵌在密钥列表里。
        </span>
      </div>
    </div>
  )
}

/** 日 / 周 / 月三条预算并行，最紧张周期在页头直接点出 */
function BudgetDemo() {
  return (
    <BudgetMeter
      provider="Anthropic"
      slots={BUDGET_SLOTS}
      note="预算按列表价在本机估算，不含团队共享额度与折扣。"
      onEdit={() => undefined}
      className="max-w-2xl"
    />
  )
}

/** 三档告警逐个切换，验证文案、读色与 aria-live 的差异 */
function QuotaAlertDemo() {
  const [index, setIndex] = React.useState(0)
  const step = ALERT_STEPS[index]

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <QuotaAlertBanner
        percent={step.percent}
        level={step.level}
        windowName="5 小时窗口"
        accountLabel="Claude Max"
        resetLabel="1 小时 12 分后重置"
        dismissible
        actions={
          <>
            <Button size="xs" variant="outline">
              切换备用 Key
            </Button>
            <Button size="xs" variant="ghost">
              查看用量
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-1">
        {ALERT_STEPS.map((item, position) => (
          <Button
            key={item.level}
            size="xs"
            variant={position === index ? "secondary" : "ghost"}
            onClick={() => setIndex(position)}
          >
            {item.label}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">
          档位可由 percent 自动推导，也能显式指定。
        </span>
      </div>
    </div>
  )
}

export const BATCH_Q2_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-plan-value-card",
    group: GROUP,
    navTitle: "计划价值卡",
    title: "计划价值卡 (Plan Value Card)",
    sourceOrigin: "custom-block",
    registryName: "block-plan-value-card",
    sourcePath: "registry-web/registry/blocks/quota/plan-value-card.tsx",
    description:
      "把档位月价与 API 等价价值放在同一屏，用带下界标记的回本倍数回答「订阅值不值」，并给出升级 / 降级建议。",
    keywords: "订阅 回本 倍数 计划 档位 升级 降级 api 等价价值",
    usageSnippet: `<PlanValueCard
  planName="Claude Max 5×"
  monthlyPrice={200}
  apiValue={1284.6}
  periodLabel="11 月账单周期"
  returnIsLowerBound
  recommendation={{
    action: "keep",
    title: "继续维持当前档位",
    targetPlan: "Max 5×",
  }}
  onRecommendationAction={(action) => console.log(action)}
/>`,
    render: () => <PlanValueDemo />,
  },
  {
    id: "block-balance-card",
    group: GROUP,
    navTitle: "余额卡",
    title: "余额卡 (Balance Card)",
    sourceOrigin: "custom-block",
    registryName: "block-balance-card",
    sourcePath: "registry-web/registry/blocks/quota/balance-card.tsx",
    description:
      "API 自动读数与手填余额共用一套版式：金额币种、本期倒扣进度、低余额提醒与可用天数估算。",
    keywords: "余额 充值 倒扣 手填 api 余额 供应商 低余额提醒",
    usageSnippet: `<BalanceCard
  source="api"
  balance={42.18}
  startingBalance={100}
  dailyBurn={6.4}
  lowThreshold={20}
  updatedLabel="12-11 09:12 读取"
  onRefresh={refetchBalance}
/>`,
    render: () => <BalanceDemo />,
  },
  {
    id: "block-spend-cap-row",
    group: GROUP,
    navTitle: "Key 花费上限",
    title: "Key 花费上限行 (Spend Cap Row)",
    sourceOrigin: "custom-block",
    registryName: "block-spend-cap-row",
    sourcePath: "registry-web/registry/blocks/quota/spend-cap-row.tsx",
    description:
      "单个密钥的日 / 月 / 总花费上限进度条，标出 70% 与 90% 阈值线，超限时直接说明请求会被拒绝。",
    keywords: "花费上限 key 预算 进度 阈值 超限 密钥",
    usageSnippet: `<SpendCapRow
  keyName="本地开发 Key"
  keyHint="sk-…9f2c"
  windows={[
    { id: "day", label: "日", used: 4.82, limit: 10 },
    { id: "month", label: "月", used: 76.4, limit: 80, projected: 91.2 },
  ]}
  onEditLimits={openLimitsDialog}
/>`,
    render: () => <SpendCapDemo />,
  },
  {
    id: "block-budget-meter",
    group: GROUP,
    navTitle: "预算计量条",
    title: "预算计量条 (Budget Meter)",
    sourceOrigin: "custom-block",
    registryName: "block-budget-meter",
    sourcePath: "registry-web/registry/blocks/quota/budget-meter.tsx",
    description:
      "供应商日 / 周 / 月预算并行展示：分段计量条、剩余金额、最紧张周期与重置规则，一眼看出还剩几成。",
    keywords: "预算 供应商 日 周 月 剩余 重置 计量条",
    usageSnippet: `<BudgetMeter
  provider="Anthropic"
  slots={[
    { id: "day", label: "日", budget: 12, spent: 8.4, resetLabel: "每日 00:00 重置" },
    { id: "month", label: "月", budget: 200, spent: 148.6 },
  ]}
  note="预算按列表价在本机估算。"
  onEdit={openBudgetDialog}
/>`,
    render: () => <BudgetDemo />,
  },
  {
    id: "block-quota-alert-banner",
    group: GROUP,
    navTitle: "配额告警横幅",
    title: "配额告警横幅 (Quota Alert Banner)",
    sourceOrigin: "custom-block",
    registryName: "block-quota-alert-banner",
    sourcePath: "registry-web/registry/blocks/quota/quota-alert-banner.tsx",
    description:
      "70% / 90% / 耗尽三档横幅：档位可由已用比例推导，含窗口名、剩余重置时间与操作槽，紧急档使用 assertive 播报。",
    keywords: "告警 横幅 配额 70 90 耗尽 重置 提醒",
    usageSnippet: `<QuotaAlertBanner
  percent={93}
  windowName="5 小时窗口"
  accountLabel="Claude Max"
  resetLabel="1 小时 12 分后重置"
  dismissible
  actions={<Button size="xs" variant="outline">切换备用 Key</Button>}
/>`,
    render: () => <QuotaAlertDemo />,
  },
]
