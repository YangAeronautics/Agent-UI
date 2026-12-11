"use client"

import * as React from "react"

import {
  formatKpiValue,
  type KpiValueFormat,
} from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { DeltaBadge } from "@/registry/motion/text/delta-badge"
import {
  TrendSparkline,
  type SparklineTone,
} from "@/registry/motion/surfaces/trend-sparkline"

export interface StatTileProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  /** null 显示破折号并给出空态说明，绝不当成 0 */
  value: number | null
  /** 默认 number；percent 传 92.4 这样的百分数（不是 0.924） */
  format?: KpiValueFormat
  /** format="currency" 时使用，默认 USD */
  currency?: string
  decimals?: number
  locale?: string
  /** 数值后的轻量单位，如 "tok"、"次/分" */
  unit?: string
  /** 环比：0.124 = +12.4% */
  delta?: number | null
  deltaLabel?: string
  /** 迷你趋势，null 为缺测断点 */
  series?: Array<number | null>
  trendTone?: SparklineTone
  /** 用主色描边把这一格顶出来（最紧要的配额或花费） */
  emphasis?: boolean
  size?: "sm" | "md"
  /** 标签左侧的图标槽 */
  icon?: React.ReactNode
  /** 底部补充信息或操作槽，撑在卡片最下方 */
  footer?: React.ReactNode
  /** 数值缺失时的说明文案 */
  emptyHint?: string
  loading?: boolean
}

/**
 * 单指标砖：label + 滚动数值 + 环比角标 + 可选迷你趋势。
 *
 * 它是 kpi-row 的“一块砖”，所以只负责一格的信息密度，不自己画网格；
 * 数值格式与环比文案全部复用 lib/kpi-format，避免各处口径漂移。
 */
export function StatTile({
  label,
  value,
  format = "number",
  currency,
  decimals,
  locale = "en-US",
  unit,
  delta,
  deltaLabel,
  series,
  trendTone = "primary",
  emphasis = false,
  size = "md",
  icon,
  footer,
  emptyHint = "暂无数据",
  loading = false,
  className,
  ...props
}: StatTileProps) {
  const options = { value, format, currency, decimals, locale }
  const usable = value !== null && Number.isFinite(value)
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta)
  const hasSeries = Boolean(series && series.some((point) => point !== null))

  if (loading) {
    return (
      <div
        {...props}
        data-slot="fx-stat-tile"
        data-state="loading"
        role="status"
        aria-live="polite"
        className={cn(
          "@container/stat flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3",
          className
        )}
      >
        <span className="sr-only">正在加载{label}</span>
        <span className="h-3 w-20 animate-pulse rounded-sm bg-accent motion-reduce:animate-none" />
        <span className="h-7 w-28 animate-pulse rounded-sm bg-accent motion-reduce:animate-none" />
        <span className="h-4 w-24 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
      </div>
    )
  }

  return (
    <div
      {...props}
      data-slot="fx-stat-tile"
      data-size={size}
      data-emphasis={emphasis || undefined}
      className={cn(
        "@container/stat flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground",
        emphasis && "border-primary/35",
        size === "md" && "@2xs/stat:p-4",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {icon ? (
          <span className="shrink-0 text-muted-foreground [&_svg]:size-3.5">
            {icon}
          </span>
        ) : null}
        <p className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">
          {label}
        </p>
      </div>

      <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0">
        <span className="text-xl leading-none font-semibold tracking-tight text-foreground tabular-nums @3xs/stat:text-2xl">
          {usable ? (
            <CountUp
              value={value}
              durationMs={420}
              format={(next) => formatKpiValue(options, next)}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </span>
        {unit ? (
          <span className="text-xs text-muted-foreground">{unit}</span>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center gap-1.5">
        {hasDelta ? (
          <DeltaBadge
            value={delta ?? null}
            context={deltaLabel ?? "较上期"}
            locale={locale}
          />
        ) : !usable ? (
          <span className="truncate text-xs text-muted-foreground">{emptyHint}</span>
        ) : null}
      </div>

      {hasSeries ? (
        <TrendSparkline
          values={series ?? []}
          tone={trendTone}
          height={28}
          className="mt-auto"
          label={`${label}趋势`}
          formatValue={(next) => formatKpiValue(options, next)}
        />
      ) : null}

      {footer ? (
        <div className="mt-auto min-w-0 border-t border-border/60 pt-2 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </div>
  )
}
