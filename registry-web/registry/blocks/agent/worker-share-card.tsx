"use client"

import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type WorkShareKind = "self" | "subagent" | "review"

export interface WorkSharePart {
  kind: WorkShareKind
  value: number
}

/** 排行行：三份额拆开给出，合计由组件自己算 */
export interface WorkerShareRow {
  id: string
  label: string
  self: number
  subagent: number
  review: number
}

export interface WorkerShareCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 三份额（自身 / 子 Agent / review），缺失的类别按 0 处理 */
  parts: WorkSharePart[]
  /** 份额排行：按合计降序取前 maxRows 行 */
  workers?: WorkerShareRow[]
  /** 数值口径，显示在合计右侧，如 tokens */
  unit?: string
  /** 合计；缺省对 parts 求和 */
  total?: number | null
  formatValue?: (value: number) => string
  maxRows?: number
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const KIND_ORDER: WorkShareKind[] = ["self", "subagent", "review"]

/** 三份额共用图表色板：主题切换时三档明度一起走，不需要另维护颜色映射 */
const KIND_META: Record<WorkShareKind, { label: string; color: string }> = {
  self: { label: "自身", color: "var(--chart-2)" },
  subagent: { label: "子 Agent", color: "var(--chart-1)" },
  review: { label: "Review", color: "var(--chart-3)" },
}

function rowTotal(row: WorkerShareRow): number {
  const safe = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0)
  return safe(row.self) + safe(row.subagent) + safe(row.review)
}

function sharePercent(value: number, total: number): number {
  if (!Number.isFinite(value) || total <= 0) return 0
  // 份额是给人看的分账，永远不该出现 >100% 或负宽
  return Math.min(100, Math.max(0, (value / total) * 100))
}

/** 堆叠份额条：宽度按总量归一，所以行与行之间既比构成也比大小 */
function ShareBar({ values, total, height }: {
  values: WorkSharePart[]
  total: number
  height: string
}) {
  return (
    <div aria-hidden="true" className={cn("flex w-full overflow-hidden rounded-full bg-muted", height)}>
      {values.map((item) => {
        const width = sharePercent(item.value, total)
        if (width <= 0) return null
        return (
          <span
            key={item.kind}
            data-slot="worker-share-segment"
            data-kind={item.kind}
            style={{ width: `${width}%`, background: KIND_META[item.kind].color }}
          />
        )
      })}
    </div>
  )
}

/**
 * 工作份额卡：一条 100% 堆叠条说明「谁在干活」——自身、子 Agent、review 三份占比，
 * 再用排行把同样的构成拆到每个 worker 上。
 */
export function WorkerShareCard({
  parts,
  workers = [],
  unit = "tokens",
  total,
  formatValue,
  maxRows = 4,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无工作份额",
  emptyDescription = "还没有可用量记录，或当前范围内没有子 Agent 活动。",
  className,
  ...props
}: WorkerShareCardProps) {
  const format =
    formatValue ?? ((value: number) => formatKpiValue({ value, format: "compact", decimals: 2 }))

  const shares = KIND_ORDER.map((kind) => {
    const hit = parts.find((part) => part.kind === kind)
    return { kind, value: hit && Number.isFinite(hit.value) ? Math.max(0, hit.value) : 0 }
  })
  /** 调用方给的 total 可能小于实际分账（例如漏算子 Agent），分母取三者最大值兜底 */
  const declaredTotal =
    total !== null && total !== undefined && Number.isFinite(total) && total > 0
      ? total
      : null
  const grandTotal = Math.max(
    declaredTotal ?? 0,
    shares.reduce((sum, item) => sum + item.value, 0),
    workers.reduce((sum, row) => sum + rowTotal(row), 0)
  )
  const rows = [...workers].sort((a, b) => rowTotal(b) - rowTotal(a)).slice(0, maxRows)
  const isEmpty = grandTotal <= 0 && rows.length === 0

  return (
    <section
      {...props}
      data-slot="block-worker-share-card"
      aria-label={label}
      className={cn(
        "@container/share flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      {label || description || actions ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载工作份额</span>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-2.5 w-full" />
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-3 w-full" />
          ))}
        </div>
      ) : isEmpty ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
                <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-end justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-xs text-muted-foreground">工作份额合计</span>
                <span className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                  <CountUp value={grandTotal} durationMs={420} format={format} />
                </span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
            </div>

            <ShareBar values={shares} total={grandTotal} height="h-2.5" />

            <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 @lg/share:grid-cols-3">
              {shares.map((item) => (
                <li
                  key={item.kind}
                  data-slot="worker-share-legend"
                  className="flex min-w-0 items-center gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: KIND_META[item.kind].color }}
                  />
                  <span className="truncate text-xs text-muted-foreground">{KIND_META[item.kind].label}</span>
                  <span className="ml-auto shrink-0 text-xs font-medium text-foreground tabular-nums">
                    {sharePercent(item.value, grandTotal).toFixed(1)}%
                  </span>
                  <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                    {format(item.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {rows.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>份额排行</span>
                <span className="tabular-nums">共 {workers.length} 个 worker</span>
              </div>
              <ul className="flex flex-col gap-1.5">
                {rows.map((row, index) => (
                  <li key={row.id} data-slot="worker-share-row" data-rank={index + 1} className="flex min-w-0 flex-col gap-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-4 shrink-0 text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                      <span className={cn("truncate text-xs", index === 0 ? "font-medium text-foreground" : "text-foreground/85")}>
                        {row.label}
                      </span>
                      <span className="ml-auto shrink-0 text-xs text-foreground tabular-nums">{format(rowTotal(row))}</span>
                      <span className="w-11 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                        {sharePercent(rowTotal(row), grandTotal).toFixed(1)}%
                      </span>
                    </div>
                    <div className="ml-6 min-w-0">
                      <ShareBar
                        values={[
                          { kind: "self", value: row.self },
                          { kind: "subagent", value: row.subagent },
                          { kind: "review", value: row.review },
                        ]}
                        total={grandTotal}
                        height="h-1.5"
                      />
                    </div>
                  </li>
                ))}
              </ul>
              {workers.length > rows.length ? (
                <p className="ml-6 text-xs text-muted-foreground">
                  其余 {workers.length - rows.length} 个 worker 已折叠
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
