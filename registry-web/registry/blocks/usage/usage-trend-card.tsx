"use client"

import * as React from "react"

import {
  formatKpiDelta,
  formatKpiValue,
  type KpiValueFormat,
} from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import {
  TrendSparkline,
  type SparklineTone,
} from "@/registry/motion/surfaces/trend-sparkline"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface UsageTrendCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  label?: string
  description?: string
  /** 当前值；null 显示破折号，不画动画 */
  value: number | null
  format?: KpiValueFormat
  currency?: string
  decimals?: number
  /** 相对上期的变化，0.124 = +12.4% */
  delta?: number | null
  deltaLabel?: string
  /** 趋势折线数据，null 为缺测断点 */
  series: Array<number | null>
  /** 折线与末点配色 */
  tone?: SparklineTone
  /** 数值单位，如「tokens」「次」 */
  unit?: string
  /** 底部口径脚注 */
  footnote?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  chartHeight?: number
  locale?: string
}

const ARROW = { up: "↑", down: "↓", flat: "→" } as const
const DIRECTION_WORD = { up: "上升", down: "下降", flat: "持平" } as const

/**
 * 用量趋势卡：标题 / 当前值 / 环比 / 纯 SVG 折线。
 * 折线复用 fx-trend-sparkline 的容器测量与减少动效处理，本组件只管排版与口径。
 */
export function UsageTrendCard({
  label = "用量趋势",
  description,
  value,
  format = "compact",
  currency,
  decimals,
  delta,
  deltaLabel = "较上期",
  series,
  tone = "primary",
  unit,
  footnote,
  actions,
  loading = false,
  emptyTitle = "暂无趋势数据",
  emptyDescription = "所选范围内还没有可绘制的采样点。",
  chartHeight = 56,
  locale = "en-US",
  className,
  ...props
}: UsageTrendCardProps) {
  const valueOptions = { value, format, currency, decimals, locale }
  const deltaValue =
    delta !== undefined && delta !== null && Number.isFinite(delta) ? delta : null
  const direction =
    deltaValue === null || deltaValue === 0 ? "flat" : deltaValue > 0 ? "up" : "down"

  const hasSeries = series.some((point) => point !== null && Number.isFinite(point))
  const empty = value === null && !hasSeries
  const formattedValue =
    value === null ? "—" : formatKpiValue(valueOptions, value)

  return (
    <section
      {...props}
      data-slot="block-usage-trend-card"
      aria-label={label}
      className={cn(
        "@container/trend flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-xs font-medium text-muted-foreground">{label}</h3>
          {description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载趋势</span>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="w-full" style={{ height: chartHeight }} />
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8 md:p-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="truncate text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {value === null ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <CountUp
                  value={value}
                  durationMs={420}
                  format={(next) => formatKpiValue(valueOptions, next)}
                />
              )}
            </span>
            {unit ? (
              <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
            ) : null}
            {deltaValue !== null ? (
              <span className="ml-auto flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-medium tabular-nums",
                    direction === "flat" ? "text-muted-foreground" : "text-foreground"
                  )}
                >
                  <span>{ARROW[direction]}</span>
                  {formatKpiDelta(deltaValue, locale)}
                </span>
                <span className="truncate">{deltaLabel}</span>
                <span className="sr-only">
                  {deltaLabel}
                  {DIRECTION_WORD[direction]}
                  {formatKpiDelta(deltaValue, locale)}
                </span>
              </span>
            ) : null}
          </div>

          <TrendSparkline
            values={series}
            tone={tone}
            height={chartHeight}
            label={`${label}，当前 ${formattedValue}`}
            formatValue={(next) => formatKpiValue(valueOptions, next)}
          />

          {footnote ? (
            <p className="line-clamp-2 border-t border-border/70 pt-2 text-xs text-muted-foreground">
              {footnote}
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}
