import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface PurposeBreakdownItem {
  id: string
  /** 用途名：对话 / 压缩 / 标题 / 探测 / 嵌入 */
  label: string
  /** 调用次数；null 表示未采集，不参与分母 */
  calls: number | null
  /** 口径说明，作为行的 title 提示 */
  hint?: string
}

export interface PurposeBreakdownProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  items: PurposeBreakdownItem[]
  label?: string
  description?: string
  loading?: boolean
  actions?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

/** 用途条沿用图表色阶；顺序固定，颜色才不会随数据变化而漂移 */
const BAR_COLORS = [
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-1)",
  "var(--chart-4)",
  "var(--chart-5)",
]

/**
 * 调用用途占比：横向条按次数排序展示。
 * 分母只统计已采集的用途，超长标签截断并用 title 补全。
 */
export function PurposeBreakdown({
  items,
  label = "调用用途",
  description,
  loading = false,
  actions,
  emptyTitle = "暂无调用记录",
  emptyDescription = "该时间范围内没有请求，无法拆分用途占比。",
  className,
  ...props
}: PurposeBreakdownProps) {
  const measured = items.filter(
    (item): item is PurposeBreakdownItem & { calls: number } =>
      item.calls !== null && Number.isFinite(item.calls) && item.calls > 0
  )
  const total = measured.reduce((sum, item) => sum + item.calls, 0)
  const sorted = React.useMemo(
    () =>
      [...items].sort(
        (a, b) => (b.calls ?? Number.NEGATIVE_INFINITY) - (a.calls ?? Number.NEGATIVE_INFINITY)
      ),
    [items]
  )
  const peak = measured.length > 0 ? Math.max(...measured.map((item) => item.calls)) : 0
  const empty = !loading && measured.length === 0

  return (
    <section
      {...props}
      data-slot="block-purpose-breakdown"
      aria-label={label}
      className={cn(
        "@container/purpose flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          {description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-2.5"
        >
          <span className="sr-only">正在加载用途占比</span>
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-2"
            >
              <Skeleton className="h-3 w-12" />
              <Skeleton
                className="h-2"
                style={{ width: `${72 - index * 12}%` }}
              />
              <Skeleton className="h-3 w-10" />
            </div>
          ))}
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2">
          <ul className="flex flex-col gap-2">
            {sorted.map((item, index) => {
              const calls = item.calls
              const share = calls !== null && total > 0 ? (calls / total) * 100 : null
              const width =
                calls !== null && peak > 0 ? Math.min(1, calls / peak) * 100 : 0
              const color = BAR_COLORS[index % BAR_COLORS.length]
              return (
                <li
                  key={item.id}
                  data-slot="purpose-breakdown-row"
                  className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1"
                  title={item.hint}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate text-xs text-foreground">{item.label}</span>
                  </span>

                  <div
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <span
                      className="block h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
                      style={{ width: `${width}%`, backgroundColor: color }}
                    />
                  </div>

                  <span className="flex shrink-0 items-baseline justify-end gap-1.5 text-xs tabular-nums">
                    <span className="w-11 text-right font-medium text-foreground">
                      {share === null
                        ? "—"
                        : formatKpiValue({ value: share, format: "percent", decimals: 1 })}
                    </span>
                    <span className="hidden w-14 truncate text-right text-muted-foreground @md/purpose:inline">
                      {calls === null
                        ? "—"
                        : formatKpiValue({ value: calls, format: "compact", decimals: 1 })}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-border pt-2 text-xs text-muted-foreground">
            <span>合计</span>
            <span className="font-medium text-foreground tabular-nums">
              {formatKpiValue({ value: total, format: "number" })}
            </span>
            <span>次调用</span>
            {items.length > measured.length ? (
              <span>· {items.length - measured.length} 项未采集已排除</span>
            ) : null}
          </div>
        </div>
      )}
    </section>
  )
}
