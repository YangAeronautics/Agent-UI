"use client"

import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface ModelUsageItem {
  id: string
  /** 模型展示名，如 "claude-sonnet-4.5" */
  model: string
  /** 供应商，窄容器自动隐藏 */
  provider?: string
  tokens: number | null
  cost: number | null
  /** 成本币种，默认 USD */
  currency?: string
  /** 占比 0–1；缺省按 tokens 归一 */
  share?: number
  requests?: number | null
}

export interface ModelUsageListProps extends Omit<React.ComponentProps<"section">, "children"> {
  items: ModelUsageItem[]
  /** 按 tokens 从多到少排序，默认开启，保证“前三”名副其实 */
  sort?: boolean
  formatValue?: (value: number) => string
  formatCost?: (value: number, currency?: string) => string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)

/**
 * 模型用量排行：名称 / tokens / 占比条 / 成本。
 * 条形用相对峰值的长度，前三名只提饱和度不换色，避免排行读成配色表。
 */
export function ModelUsageList({
  items,
  sort = true,
  formatValue,
  formatCost,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无模型用量",
  emptyDescription = "该时间范围内没有调用记录，换个范围再看。",
  className,
  ...props
}: ModelUsageListProps) {
  const format = formatValue ?? compact
  const cost = (value: number, currency?: string) =>
    formatCost
      ? formatCost(value, currency)
      : formatKpiValue({ value, format: "currency", currency: currency ?? "USD" })

  const rows = React.useMemo(() => {
    const normalized = items.map((item) => ({
      item,
      tokens:
        typeof item.tokens === "number" && Number.isFinite(item.tokens) && item.tokens > 0
          ? item.tokens
          : 0,
    }))
    const ordered = sort
      ? [...normalized].sort((left, right) => right.tokens - left.tokens)
      : normalized
    const total = ordered.reduce((sum, row) => sum + row.tokens, 0)
    const peak = Math.max(0, ...ordered.map((row) => row.tokens))
    return ordered.map((row) => ({
      ...row,
      share:
        typeof row.item.share === "number" && Number.isFinite(row.item.share)
          ? Math.max(0, Math.min(1, row.item.share))
          : total > 0
            ? row.tokens / total
            : 0,
      bar: peak > 0 ? row.tokens / peak : 0,
      total,
    }))
  }, [items, sort])

  const heading = label || description || actions
  const totalTokens = rows[0]?.total ?? 0

  return (
    <section
      {...props}
      data-slot="block-model-usage-list"
      aria-label={label}
      className={cn("@container/model-usage flex w-full min-w-0 flex-col gap-3", className)}
    >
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
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <span className="sr-only">正在加载模型排行</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ol className="flex flex-col">
          {rows.map((row, index) => {
            const rank = index + 1
            const top = rank <= 3
            return (
              <li
                key={row.item.id}
                data-rank={rank}
                className={cn(
                  "flex flex-col gap-1 rounded-lg px-1.5 py-2 transition-colors duration-150 motion-reduce:transition-none",
                  top ? "bg-muted/30" : "hover:bg-muted/40"
                )}
              >
                <div className="flex min-w-0 items-baseline gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-3.5 shrink-0 text-right text-xs tabular-nums",
                      top ? "font-semibold text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {rank}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate text-xs",
                      top ? "font-semibold text-foreground" : "text-foreground/85"
                    )}
                    title={row.item.model}
                  >
                    {row.item.model}
                  </span>
                  {row.item.provider ? (
                    <span className="hidden shrink-0 truncate text-xs text-muted-foreground @sm/model-usage:inline">
                      {row.item.provider}
                    </span>
                  ) : null}
                  <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
                    {row.tokens > 0 ? format(row.tokens) : "—"}
                  </span>
                  <span className="w-11 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                    {(row.share * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="flex min-w-0 items-center gap-2 pl-5.5">
                  <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                      style={{
                        width: `${Math.max(row.bar > 0 ? 2 : 0, row.bar * 100)}%`,
                        background: "var(--chart-3)",
                        opacity: top ? 1 : 0.5,
                      }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                    {row.item.cost === null ? "—" : cost(row.item.cost, row.item.currency)}
                  </span>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {!loading && rows.length > 0 ? (
        <p className="px-1.5 text-xs text-muted-foreground tabular-nums">
          共 {rows.length} 个模型 · 合计 {format(totalTokens)} tokens
        </p>
      ) : null}
    </section>
  )
}
