import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"

export type ChartSeries = 1 | 2 | 3 | 4 | 5

/** 图表令牌取色：只暴露 1–5 号语义色，避免把十六进制色写进业务代码 */
export function chartSeriesColor(series: ChartSeries): string {
  return `var(--chart-${series})`
}

export interface LegendListItem {
  id: string
  label: string
  /** null 表示该项缺测：数值显示破折号，且不参与占比分母 */
  value: number | null
  /** 取 chart-1…5 令牌；缺省按行序循环 */
  series?: ChartSeries
  /** 直接给 CSS 变量（如 "var(--success)"），优先于 series */
  color?: string
  /** 行尾补充说明，如“含缓存” */
  hint?: string
}

export interface LegendListProps
  extends Omit<React.ComponentProps<"ul">, "children"> {
  items: LegendListItem[]
  /** 占比分母；缺省按有效项求和，便于“其余合计”这类外部口径 */
  total?: number
  formatValue?: (value: number) => string
  showPercent?: boolean
  showBar?: boolean
  loading?: boolean
  skeletonRows?: number
  emptyTitle?: string
  emptyDescription?: string
  /** 列表整体的无障碍名称 */
  label?: string
}

function resolveColor(item: LegendListItem, index: number): string {
  if (item.color) return item.color
  const series = (item.series ?? (((index % 5) + 1) as ChartSeries)) as ChartSeries
  return chartSeriesColor(series)
}

/**
 * 图例 / 占比列表：色点、名称、数值、占比条四件套。
 *
 * 占比条宽用 CSS 过渡而不是动画库，标签列用 truncate 吃掉长模型名，
 * 数值列固定不换行，于是同一卡片里多行数字天然右对齐。
 */
export function LegendList({
  items,
  total,
  formatValue,
  showPercent = true,
  showBar = true,
  loading = false,
  skeletonRows = 4,
  emptyTitle = "暂无分布数据",
  emptyDescription = "选定时间范围后这里会列出各项占比。",
  label,
  className,
  ...props
}: LegendListProps) {
  const render = (value: number) =>
    formatValue ? formatValue(value) : value.toLocaleString("en-US")

  if (loading) {
    return (
      <ul
        {...props}
        data-slot="fx-legend-list"
        data-state="loading"
        role="status"
        aria-live="polite"
        className={cn("@container/fx-legend flex w-full min-w-0 flex-col gap-2.5", className)}
      >
        <li className="sr-only">正在加载占比数据</li>
        {Array.from({ length: skeletonRows }).map((_, index) => (
          <li key={index} className="flex min-w-0 items-center gap-2">
            <span className="size-2 shrink-0 animate-pulse rounded-full bg-accent" />
            <span
              className="h-3 animate-pulse rounded-sm bg-accent"
              style={{ width: `${64 - index * 8}%` }}
            />
          </li>
        ))}
      </ul>
    )
  }

  if (items.length === 0) {
    return (
      <Empty
        data-slot="fx-legend-list"
        className={cn("rounded-lg border border-dashed py-8", className)}
      >
        <EmptyHeader>
          <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
          <EmptyDescription className="text-xs">
            {emptyDescription}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const sum = items.reduce(
    (acc, item) =>
      item.value !== null && Number.isFinite(item.value) ? acc + item.value : acc,
    0
  )
  const denominator = total !== undefined && total > 0 ? total : sum

  return (
    <ul
      {...props}
      data-slot="fx-legend-list"
      aria-label={label}
      className={cn("@container/fx-legend flex w-full min-w-0 flex-col gap-2.5", className)}
    >
      {items.map((item, index) => {
        const numeric =
          item.value !== null && Number.isFinite(item.value) ? item.value : null
        const usable = numeric !== null
        const share =
          numeric !== null && denominator > 0
            ? Math.max(0, Math.min(100, (numeric / denominator) * 100))
            : null
        const color = resolveColor(item, index)

        return (
          <li
            key={item.id}
            data-slot="fx-legend-list-item"
            data-empty={!usable}
            className="flex min-w-0 flex-col gap-1.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: usable ? color : "var(--muted-foreground)" }}
              />
              <span
                className="min-w-0 flex-1 truncate text-xs text-foreground"
                title={item.label}
              >
                {item.label}
              </span>
              {item.hint ? (
                <span className="hidden shrink-0 text-xs text-muted-foreground @xs/fx-legend:inline">
                  {item.hint}
                </span>
              ) : null}
              <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
                {numeric === null ? "—" : render(numeric)}
              </span>
              {showPercent ? (
                <span className="w-11 shrink-0 text-end text-xs text-muted-foreground tabular-nums">
                {share === null ? "—" : `${share.toFixed(1)}%`}
              </span>
              ) : null}
            </div>

            {showBar ? (
              <div
                aria-hidden="true"
                className="h-1 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${share ?? 0}%`, backgroundColor: color }}
                />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
