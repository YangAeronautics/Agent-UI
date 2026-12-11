"use client"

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

export type RequestLedgerStatus =
  | "success"
  | "failed"
  | "retry"
  | "cancelled"
  | "loop"

export type RequestLedgerColumnKey =
  | "time"
  | "agent"
  | "model"
  | "tokens"
  | "cost"
  | "status"
  | "duration"

export interface RequestLedgerTokens {
  input: number
  output: number
  cacheRead?: number
  cacheWrite?: number
}

export interface RequestLedgerItem {
  id: string
  /** ISO 8601；只展示时分秒，保持 SSR 与客户端一致 */
  timestamp: string
  agent: string
  model: string
  /** null 表示用量不可读（取消过早、上游未回传统计） */
  tokens: RequestLedgerTokens | null
  cost: number | null
  currency?: string
  status: RequestLedgerStatus
  durationMs: number | null
  retries?: number
}

/** 窄容器先丢 Agent 与耗时：这两列在详情卡里都查得到，模型与金额不能丢 */
const COLUMNS: Record<
  RequestLedgerColumnKey,
  { label: string; className: string; numeric?: boolean }
> = {
  time: { label: "时间", className: "w-[6.5rem] whitespace-nowrap" },
  agent: {
    label: "Agent",
    className: "hidden max-w-[10rem] @2xl/ledger:table-cell",
  },
  model: { label: "模型", className: "min-w-[9rem]" },
  tokens: { label: "Tokens", className: "whitespace-nowrap", numeric: true },
  cost: { label: "成本", className: "whitespace-nowrap", numeric: true },
  status: { label: "状态", className: "w-[5.5rem] whitespace-nowrap" },
  duration: {
    label: "耗时",
    className: "hidden whitespace-nowrap @xl/ledger:table-cell",
    numeric: true,
  },
}

const ALL_COLUMNS = Object.keys(COLUMNS) as RequestLedgerColumnKey[]

/** [文案, chip 类, 圆点类]；三处状态展示保持同一份措辞 */
const STATUS: Record<RequestLedgerStatus, [string, string, string]> = {
  success: ["成功", "border-success/30 bg-success/12 text-success", "bg-success"],
  failed: [
    "失败",
    "border-destructive/30 bg-destructive/12 text-destructive",
    "bg-destructive",
  ],
  retry: ["重试", "border-warning/35 bg-warning/12 text-warning", "bg-warning"],
  cancelled: [
    "取消",
    "border-border bg-muted text-muted-foreground",
    "bg-muted-foreground/60",
  ],
  loop: ["循环", "border-info/30 bg-info/12 text-info", "bg-info"],
}

const clockOf = (timestamp: string) =>
  /T(\d{2}:\d{2}:\d{2})/.exec(timestamp)?.[1] ?? timestamp

const compact = (value: number) =>
  formatKpiValue({ value, format: "compact", decimals: 1 })

const money = (value: number | null, currency = "USD") =>
  value === null
    ? "—"
    : formatKpiValue({ value, format: "currency", currency, decimals: 4 })

const durationOf = (value: number | null) => {
  if (value === null || !Number.isFinite(value)) return "—"
  return value >= 1000
    ? `${formatKpiValue({ value: value / 1000, decimals: 2 })}s`
    : `${formatKpiValue({ value, decimals: 0 })}ms`
}

const totalOf = (tokens: RequestLedgerTokens | null) =>
  tokens
    ? tokens.input +
      tokens.output +
      (tokens.cacheRead ?? 0) +
      (tokens.cacheWrite ?? 0)
    : null

function Cell({
  column,
  row,
}: {
  column: RequestLedgerColumnKey
  row: RequestLedgerItem
}) {
  if (column === "time") {
    return (
      <time
        dateTime={row.timestamp}
        className="font-mono text-xs text-muted-foreground tabular-nums"
      >
        {clockOf(row.timestamp)}
      </time>
    )
  }
  if (column === "agent") {
    return (
      <span className="line-clamp-1 text-xs text-muted-foreground">{row.agent}</span>
    )
  }
  if (column === "model") {
    return (
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-xs text-foreground">{row.model}</span>
        {row.retries && row.retries > 0 ? (
          <span
            title={`已重试 ${row.retries} 次`}
            className="shrink-0 rounded-full bg-muted px-1 py-0.5 text-xs text-muted-foreground tabular-nums"
          >
            ×{row.retries}
          </span>
        ) : null}
      </div>
    )
  }
  if (column === "tokens") {
    const total = totalOf(row.tokens)
    return (
      <span
        className="text-xs font-medium text-foreground tabular-nums"
        title={
          row.tokens
            ? `输入 ${compact(row.tokens.input)} / 输出 ${compact(
                row.tokens.output
              )} / 缓存读 ${compact(row.tokens.cacheRead ?? 0)} / 缓存写 ${compact(
                row.tokens.cacheWrite ?? 0
              )}`
            : "用量缺失"
        }
      >
        {total === null ? "—" : compact(total)}
      </span>
    )
  }
  if (column === "cost") {
    return (
      <span className="text-xs font-medium text-foreground tabular-nums">
        {money(row.cost, row.currency)}
      </span>
    )
  }
  if (column === "duration") {
    return (
      <span className="text-xs text-muted-foreground tabular-nums">
        {durationOf(row.durationMs)}
      </span>
    )
  }
  const [label, chip, dot] = STATUS[row.status]
  return (
    <span
      data-status={row.status}
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-full border px-1.5 text-xs font-medium",
        chip
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </span>
  )
}

export interface RequestLedgerTableProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  requests: RequestLedgerItem[]
  /** 可见列与顺序；默认七列全开 */
  columns?: RequestLedgerColumnKey[]
  label?: string
  description?: string
  /** 标题右侧的导出、刷新等 */
  actions?: React.ReactNode
  loading?: boolean
  skeletonRows?: number
  emptyTitle?: string
  emptyDescription?: string
  onRowClick?: (row: RequestLedgerItem) => void
  selectedId?: string | null
  /** 分页槽：页码、页长与切页方式由调用方决定，表格只留位置 */
  pagination?: React.ReactNode
  /** 左下角结果概要，例如「第 1–12 条 / 共 96 条」 */
  summary?: React.ReactNode
  /** 读屏用的表格说明，缺省取 label */
  caption?: string
}

/**
 * 请求账本表：列可配 + 分页槽。
 * 窄容器按列优先级渐进隐藏，而不是横向滚动把金额与状态推出视野。
 */
export function RequestLedgerTable({
  requests,
  columns = ALL_COLUMNS,
  label,
  description,
  actions,
  loading = false,
  skeletonRows = 6,
  emptyTitle = "账本里还没有请求",
  emptyDescription = "调整筛选条件，或等下一次调用写入账本。",
  onRowClick,
  selectedId = null,
  pagination,
  summary,
  caption,
  className,
  ...props
}: RequestLedgerTableProps) {
  const visible = columns.length > 0 ? columns : ALL_COLUMNS
  const heading = label || description || actions
  const clickable = Boolean(onRowClick)

  return (
    <div
      {...props}
      data-slot="block-request-ledger-table"
      aria-busy={loading || undefined}
      className={cn(
        "@container/ledger flex w-full min-w-0 flex-col gap-3",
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

      {/* flex 子项默认 min-width:auto，会让表格的 min-content 一路顶到 html/body；
          显式 min-w-0 + max-w-full 才是「滚动条留在卡片内」的那个约束 */}
      <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-xl border bg-card">
        {/* 列少时不该再有 32rem 下限：375px 下会平白多出一条横向滚动 */}
        <table className={cn("w-full text-sm", visible.length > 4 && "min-w-[32rem]")}>
          <caption className="sr-only">{caption ?? label ?? "请求账本"}</caption>
          <thead className="border-b bg-muted/40">
            <tr>
              {visible.map((key) => (
                <th
                  key={key}
                  scope="col"
                  className={cn(
                    "h-8 px-3 text-left text-xs font-medium text-muted-foreground",
                    COLUMNS[key].numeric && "text-right",
                    COLUMNS[key].className
                  )}
                >
                  {COLUMNS[key].label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: skeletonRows }).map((_, index) => (
                <tr key={index} className="border-b last:border-b-0">
                  <td colSpan={visible.length} className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-3 w-14" />
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-3 flex-1" />
                      <Skeleton className="h-5 w-14" />
                    </div>
                  </td>
                </tr>
              ))
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={visible.length} className="p-0">
                  <Empty className="rounded-none border-0 py-10">
                    <EmptyHeader>
                      <EmptyTitle>{emptyTitle}</EmptyTitle>
                      <EmptyDescription>{emptyDescription}</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </td>
              </tr>
            ) : (
              requests.map((row) => (
                <tr
                  key={row.id}
                  data-status={row.status}
                  data-selected={selectedId === row.id || undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={clickable ? () => onRowClick?.(row) : undefined}
                  onKeyDown={
                    clickable
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            onRowClick?.(row)
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "border-b transition-colors last:border-b-0 motion-reduce:transition-none",
                    clickable &&
                      "cursor-pointer outline-none hover:bg-accent/50 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    selectedId === row.id && "bg-accent/60"
                  )}
                >
                  {visible.map((key) => (
                    <td
                      key={key}
                      className={cn(
                        "h-10 px-3 align-middle",
                        COLUMNS[key].className
                      )}
                    >
                      <Cell column={key} row={row} />
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination || summary ? (
        <div
          data-slot="block-request-ledger-table-pagination"
          className="flex flex-col items-center justify-between gap-2 @2xl/ledger:flex-row"
        >
          <p className="min-w-0 truncate text-xs text-muted-foreground tabular-nums">
            {summary}
          </p>
          {pagination ? <div className="shrink-0">{pagination}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
