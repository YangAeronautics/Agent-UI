"use client"

import * as React from "react"
import { InfoIcon } from "lucide-react"

import { formatKpiValue, type KpiValueFormat } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

/** 在 KPI 口径上补一个 duration：会话详情更常看「耗时」而不是原始毫秒 */
export type SessionStatFormat = KpiValueFormat | "duration"

export interface SessionStatItem {
  id: string
  label: string
  /** null 渲染为破折号：绝不显示 0，避免把「未记录」读成「没花」 */
  value: number | null
  format?: SessionStatFormat
  currency?: string
  decimals?: number
  /** 指标口径说明，作为标题后的提示点 */
  hint?: string
  /** 补充说明，如「含 3 个子 Agent」 */
  note?: string
  /** 0–100，数值下方的占比条；用于上下文占用、缓存命中等比例型指标 */
  fillPercent?: number | null
  /** warning 用于接近上限 */
  tone?: "default" | "warning"
}

export interface SessionStatGridProps extends Omit<React.ComponentProps<"section">, "children"> {
  items: SessionStatItem[]
  columns?: 2 | 3 | 4 | 6
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonCount?: number
  emptyTitle?: string
  emptyDescription?: string
}

const GRID_CLASS: Record<2 | 3 | 4 | 6, string> = {
  2: "@lg/stat:grid-cols-2",
  3: "@lg/stat:grid-cols-2 @2xl/stat:grid-cols-3",
  4: "@md/stat:grid-cols-2 @3xl/stat:grid-cols-4",
  6: "@md/stat:grid-cols-2 @3xl/stat:grid-cols-3 @5xl/stat:grid-cols-6",
}

/** 毫秒 → 指标卡里的短时长：8h 12m / 43m / 12s */
function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—"
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return `${Math.max(1, Math.round(ms / 1000))}s`
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

function formatValue(item: SessionStatItem, value: number): string {
  if (item.format === "duration") return formatDuration(value)
  return formatKpiValue({ value, format: item.format, currency: item.currency, decimals: item.decimals }, value)
}

function StatTile({ item }: { item: SessionStatItem }) {
  const fill = item.fillPercent === null || item.fillPercent === undefined ? null : Math.min(100, Math.max(0, item.fillPercent))
  const warning = item.tone === "warning"

  return (
    <article
      data-slot="session-stat-grid-item"
      data-tone={item.tone ?? "default"}
      className={cn("flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3.5 text-card-foreground shadow-xs", warning && "border-warning/40")}
    >
      <div className="flex min-w-0 items-center justify-between gap-1.5">
        <p className="truncate text-xs font-medium text-muted-foreground">{item.label}</p>
        {item.hint ? (
          <span className="shrink-0 text-muted-foreground/70" title={item.hint}>
            <InfoIcon className="size-3" aria-hidden="true" />
            <span className="sr-only">{item.hint}</span>
          </span>
        ) : null}
      </div>

      <p className="flex min-w-0 items-baseline gap-1">
        <span className={cn("truncate text-xl leading-none font-semibold tracking-tight tabular-nums", warning ? "text-warning" : "text-foreground")}>
          {item.value === null ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <CountUp value={item.value} durationMs={380} format={(next) => formatValue(item, next)} />
          )}
        </span>
      </p>

      {fill !== null ? (
        <div role="presentation" className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <span
            aria-hidden="true"
            className={cn("block h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none", warning ? "bg-warning" : "bg-primary")}
            style={{ width: `${fill}%` }}
          />
        </div>
      ) : null}

      {item.note ? <p className="truncate text-xs text-muted-foreground">{item.note}</p> : null}
    </article>
  )
}

/**
 * 会话级指标格：tokens / 成本 / 轮次 / 上下文 / 缓存命中。
 * 比 kpi-row 更紧凑，并多一条比例条，适合挂在详情页头部下方。
 */
export function SessionStatGrid({
  items,
  columns = 3,
  label,
  description,
  actions,
  loading = false,
  skeletonCount = 6,
  emptyTitle = "暂无会话指标",
  emptyDescription = "该会话还没有产生用量记录，或读取的账本缺少对应字段。",
  className,
  ...props
}: SessionStatGridProps) {
  const heading = label || description || actions

  return (
    <section {...props} data-slot="block-session-stat-grid" data-columns={columns} aria-label={label} className={cn("@container/stat flex w-full min-w-0 flex-col gap-3", className)}>
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className={cn("grid grid-cols-2 gap-2.5", GRID_CLASS[columns])}>
          <span className="sr-only">正在加载会话指标</span>
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <div key={index} className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3.5">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-1 w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className={cn("grid grid-cols-2 gap-2.5", GRID_CLASS[columns])}>
          {items.map((item) => (
            <StatTile key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  )
}
