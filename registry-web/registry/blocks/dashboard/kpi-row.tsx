"use client"

import * as React from "react"
import { InfoIcon } from "lucide-react"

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

export interface KpiItem {
  id: string
  label: string
  /** null 显示为占位破折号，不参与动画 */
  value: number | null
  /** 默认 number；percent 传 92.4 这样的百分数（不是 0.924） */
  format?: KpiValueFormat
  /** format="currency" 时使用，默认 USD */
  currency?: string
  /** 小数位；缺省随 format 变化 */
  decimals?: number
  locale?: string
  /** 相对上期的变化，0.124 = +12.4% */
  delta?: number | null
  /** 变化旁的说明，默认“较上期” */
  deltaLabel?: string
  /** 趋势迷你折线数据，null 为缺测断点 */
  series?: Array<number | null>
  sparklineTone?: SparklineTone
  /** 指标口径说明，显示为标题旁的提示点 */
  hint?: string
  /** 用主色描边强调这一格（如最紧要的配额） */
  emphasis?: boolean
}

export interface KpiRowProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  items: KpiItem[]
  /** 宽容器下的分栏数，窄容器自动降为 1 列 */
  columns?: 2 | 3 | 4
  label?: string
  description?: string
  /** 标题右侧的筛选器、时间范围等 */
  actions?: React.ReactNode
  loading?: boolean
  skeletonCount?: number
  emptyTitle?: string
  emptyDescription?: string
}

const GRID_CLASS: Record<2 | 3 | 4, string> = {
  2: "@lg/kpi:grid-cols-2",
  3: "@lg/kpi:grid-cols-2 @3xl/kpi:grid-cols-3",
  4: "@lg/kpi:grid-cols-2 @4xl/kpi:grid-cols-4",
}

const ARROW = { up: "↑", down: "↓", flat: "→" } as const
const DIRECTION_WORD = { up: "上升", down: "下降", flat: "持平" } as const

function KpiTile({ item }: { item: KpiItem }) {
  const delta =
    item.delta !== undefined && item.delta !== null && Number.isFinite(item.delta)
      ? item.delta
      : null
  const direction =
    delta === null || delta === 0 ? "flat" : delta > 0 ? "up" : "down"
  const locale = item.locale ?? "en-US"

  return (
    <article
      data-slot="kpi-row-item"
      data-emphasis={item.emphasis ?? undefined}
      className={cn(
        "group relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border bg-card p-4 text-card-foreground shadow-xs transition-colors duration-200 motion-reduce:transition-none",
        item.emphasis && "border-primary/35"
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted-foreground">
          {item.label}
        </p>
        {item.hint ? (
          <span className="shrink-0 text-muted-foreground/70" title={item.hint}>
            <InfoIcon className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{item.hint}</span>
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 items-baseline gap-1.5">
        <span className="truncate text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
          {item.value === null ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <CountUp
              value={item.value}
              durationMs={420}
              format={(next) => formatKpiValue(item, next)}
            />
          )}
        </span>
      </div>

      {delta !== null ? (
        <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-medium tabular-nums",
              direction === "flat" ? "text-muted-foreground" : "text-foreground"
            )}
          >
            <span>{ARROW[direction]}</span>
            {formatKpiDelta(delta, locale)}
          </span>
          <span className="truncate">{item.deltaLabel ?? "较上期"}</span>
          <span className="sr-only">
            {item.deltaLabel ?? "较上期"}
            {DIRECTION_WORD[direction]}
            {formatKpiDelta(delta, locale)}
          </span>
        </p>
      ) : null}

      {item.series && item.series.length > 0 ? (
        <TrendSparkline
          values={item.series}
          tone={item.sparklineTone ?? "primary"}
          height={30}
          className="mt-auto"
          label={`${item.label}趋势`}
          formatValue={(next) => formatKpiValue(item, next)}
        />
      ) : null}
    </article>
  )
}

/**
 * KPI 指标行：统计总览的第一屏。
 * 数值滚动 + 环比 + 趋势折线，容器查询自动分栏；含加载骨架与空态。
 */
export function KpiRow({
  items,
  columns = 4,
  label,
  description,
  actions,
  loading = false,
  skeletonCount = 4,
  emptyTitle = "暂无指标",
  emptyDescription = "调整时间范围或筛选条件后再试。",
  className,
  ...props
}: KpiRowProps) {
  const heading = label || description || actions

  return (
    <section
      {...props}
      data-slot="block-kpi-row"
      data-columns={columns}
      aria-label={label}
      className={cn(
        "@container/kpi flex w-full min-w-0 flex-col gap-3",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? (
              <h3 className="truncate text-sm font-semibold text-foreground">
                {label}
              </h3>
            ) : null}
            {description ? (
              <p className="truncate text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className={cn("grid grid-cols-1 gap-3", GRID_CLASS[columns])}
        >
          <span className="sr-only">正在加载指标</span>
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <div
              key={index}
              className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4"
            >
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-1 h-[30px] w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className={cn("grid grid-cols-1 gap-3", GRID_CLASS[columns])}>
          {items.map((item) => (
            <KpiTile key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}
