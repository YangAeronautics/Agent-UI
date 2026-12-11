"use client"

import * as React from "react"

import { Button } from "@/registry/ui/button"
import { KpiRow, type KpiItem } from "@/registry/blocks/dashboard/kpi-row"

type RangeKey = "today" | "week" | "month"

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "today", label: "今日" },
  { key: "week", label: "7 天" },
  { key: "month", label: "30 天" },
]

const SERIES: Record<RangeKey, number[]> = {
  today: [18, 22, 19, 28, 25, 34, 30, 38, 35, 44, 41, 49, 46, 54],
  week: [64, 58, 72, 69, 84, 79, 92, 88, 101, 96, 110, 104, 118, 124],
  month: [
    210, 198, 226, 219, 242, 236, 258, 250, 268, 262, 284, 276, 296, 305,
  ],
}

const HINTS: Record<string, string> = {
  tokens: "输入、输出、推理与缓存读写合计，选中口径为 5 类全量。",
  cost: "按厂商 API 列表价估算，不做汇率换算。",
  return: "本周期 API 等价价值 ÷ 套餐月价。",
  sessions: "含子 Agent 的父会话去重计数。",
}

function withHints(items: KpiItem[]): KpiItem[] {
  return items.map((item) => ({ ...item, hint: HINTS[item.id] }))
}

const DATA: Record<RangeKey, KpiItem[]> = {
  today: [
    {
      id: "tokens",
      label: "Tokens",
      value: 1_284_000,
      format: "compact",
      decimals: 2,
      delta: 0.14,
      series: SERIES.today,
    },
    {
      id: "cost",
      label: "API 等价价值",
      value: 42.6,
      format: "currency",
      delta: 0.09,
      series: SERIES.today.map((value) => value * 0.033),
    },
    {
      id: "return",
      label: "订阅回本",
      value: 3.4,
      format: "ratio",
      delta: 0.06,
      series: SERIES.today.map((value) => value / 16),
    },
    {
      id: "sessions",
      label: "会话数",
      value: 128,
      format: "number",
      delta: -0.03,
      series: SERIES.today.map((value) => Math.round(value / 4)),
    },
  ],
  week: [
    {
      id: "tokens",
      label: "Tokens",
      value: 8_960_000,
      format: "compact",
      decimals: 2,
      delta: 0.22,
      series: SERIES.week,
    },
    {
      id: "cost",
      label: "API 等价价值",
      value: 312.4,
      format: "currency",
      delta: 0.18,
      series: SERIES.week.map((value) => value * 3.3),
    },
    {
      id: "return",
      label: "订阅回本",
      value: 4.1,
      format: "ratio",
      delta: 0.11,
      series: SERIES.week.map((value) => value / 22),
    },
    {
      id: "sessions",
      label: "会话数",
      value: 842,
      format: "number",
      delta: 0.07,
      series: SERIES.week.map((value) => Math.round(value / 9)),
    },
  ],
  month: [
    {
      id: "tokens",
      label: "Tokens",
      value: 32_400_000,
      format: "compact",
      decimals: 2,
      delta: 0.31,
      series: SERIES.month,
    },
    {
      id: "cost",
      label: "API 等价价值",
      value: 1_248.9,
      format: "currency",
      delta: 0.27,
      series: SERIES.month.map((value) => value * 4.1),
    },
    {
      id: "return",
      label: "订阅回本",
      value: 5.2,
      format: "ratio",
      delta: 0.16,
      series: SERIES.month.map((value) => value / 46),
    },
    {
      id: "sessions",
      label: "会话数",
      value: 3_164,
      format: "number",
      delta: 0.12,
      series: SERIES.month.map((value) => Math.round(value / 12)),
    },
  ],
}

/**
 * KPI 指标行的展位：今日 / 7 天 / 30 天切换，演示数值续滚、
 * 折线重绘与骨架态。数值为 fixtures，不依赖任何后端。
 */
export function KpiRowDemo() {
  const [range, setRange] = React.useState<RangeKey>("week")
  const [loading, setLoading] = React.useState(false)

  return (
    <div className="flex w-full max-w-5xl flex-col gap-2">
      <KpiRow
        items={loading ? [] : withHints(DATA[range])}
        loading={loading}
        label="用量总览"
        description="数据只来自本机用量账本，不上传"
        actions={
          <div className="flex items-center gap-1">
            {RANGES.map((option) => (
              <Button
                key={option.key}
                size="xs"
                variant={range === option.key ? "secondary" : "ghost"}
                onClick={() => setRange(option.key)}
              >
                {option.label}
              </Button>
            ))}
            <Button
              size="xs"
              variant={loading ? "secondary" : "outline"}
              onClick={() => setLoading((value) => !value)}
            >
              骨架
            </Button>
          </div>
        }
      />
      <p className="px-0.5 text-[11px] text-muted-foreground">
        切换范围观察数字从当前值继续滚动，折线同步重绘；「骨架」演示加载态。
      </p>
    </div>
  )
}
