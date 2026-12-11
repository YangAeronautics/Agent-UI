import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Skeleton } from "@/registry/ui/skeleton"

export type RequestStatus =
  | "success"
  | "failed"
  | "retry"
  | "cancelled"
  | "loop"

export interface RequestTokenSplit {
  input: number
  output: number
  cacheRead?: number
  cacheWrite?: number
}

export interface RequestRowData {
  id: string
  /** ISO 8601；只取时分秒，避免 toLocaleTimeString 在 SSR 与客户端产生时区差 */
  timestamp: string
  model: string
  provider?: string
  agent?: string
  /** null 表示用量不可读（例如被立刻取消） */
  tokens: RequestTokenSplit | null
  cost: number | null
  currency?: string
  status: RequestStatus
  retries?: number
  durationMs?: number | null
  /** 子 Agent 发起的调用，字重降一级以示从属 */
  child?: boolean
}

const STATUS: Record<
  RequestStatus,
  { label: string; chip: string; dot: string }
> = {
  success: {
    label: "成功",
    chip: "border-success/30 bg-success/12 text-success",
    dot: "bg-success",
  },
  failed: {
    label: "失败",
    chip: "border-destructive/30 bg-destructive/12 text-destructive",
    dot: "bg-destructive",
  },
  retry: {
    label: "重试",
    chip: "border-warning/35 bg-warning/12 text-warning",
    dot: "bg-warning",
  },
  cancelled: {
    label: "取消",
    chip: "border-border bg-muted text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
  loop: {
    label: "循环",
    chip: "border-info/30 bg-info/12 text-info",
    dot: "bg-info",
  },
}

/** 四段拆分的固定配色：只引用图表令牌，随主题切换 */
const SEGMENTS = [
  { key: "input", label: "输入", fill: "bg-chart-1" },
  { key: "output", label: "输出", fill: "bg-chart-2" },
  { key: "cacheRead", label: "缓存读", fill: "bg-chart-3" },
  { key: "cacheWrite", label: "缓存写", fill: "bg-chart-4" },
] as const

const clockOf = (timestamp: string) =>
  /T(\d{2}:\d{2}:\d{2})/.exec(timestamp)?.[1] ?? timestamp

const compact = (value: number) =>
  formatKpiValue({ value, format: "compact", decimals: 1 })

const money = (value: number | null, currency = "USD") =>
  value === null
    ? "—"
    : formatKpiValue({ value, format: "currency", currency, decimals: 4 })

const durationOf = (value: number | null | undefined) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—"
  return value >= 1000
    ? `${formatKpiValue({ value: value / 1000, decimals: 2 })}s`
    : `${formatKpiValue({ value, decimals: 0 })}ms`
}

export interface RequestRowProps
  extends Omit<React.ComponentProps<"article">, "children"> {
  request?: RequestRowData | null
  loading?: boolean
  /** 行尾操作槽：重放、查看详情等 */
  actions?: React.ReactNode
  selected?: boolean
  emptyLabel?: string
}

/**
 * 单条请求行：时间、模型、四段 token 拆分、成本、状态与重试次数。
 * 窄容器纵向堆叠，@lg 起收成一条横向记录；数值全部 tabular-nums。
 */
export function RequestRow({
  request,
  loading = false,
  actions,
  selected = false,
  emptyLabel = "暂无请求记录",
  className,
  ...props
}: RequestRowProps) {
  if (loading) {
    return (
      <div
        data-slot="block-request-row"
        data-loading="true"
        aria-busy="true"
        className={cn(
          "@container/row flex w-full items-center gap-3 border-b px-3 py-3 last:border-b-0",
          className
        )}
      >
        <Skeleton className="h-3 w-14" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-2.5 w-24" />
        </div>
        <Skeleton className="hidden h-1.5 w-32 @lg/row:block" />
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-4 w-12" />
      </div>
    )
  }

  if (!request) {
    return (
      <div
        data-slot="block-request-row"
        data-empty="true"
        className={cn(
          "flex w-full items-center justify-center border-b border-dashed px-3 py-6 text-xs text-muted-foreground last:border-b-0",
          className
        )}
      >
        {emptyLabel}
      </div>
    )
  }

  const tokens = request.tokens
  const parts = tokens
    ? SEGMENTS.map((segment) => ({ ...segment, value: tokens[segment.key] ?? 0 }))
    : null
  const total = parts ? parts.reduce((sum, part) => sum + part.value, 0) : null
  const status = STATUS[request.status]
  const retries = request.retries ?? 0
  const meta = [request.agent, request.provider].filter(Boolean).join(" · ")
  const cache =
    (request.tokens?.cacheRead ?? 0) + (request.tokens?.cacheWrite ?? 0)

  return (
    <article
      {...props}
      data-slot="block-request-row"
      data-status={request.status}
      data-child={request.child ?? undefined}
      data-selected={selected || undefined}
      className={cn(
        "@container/row flex w-full min-w-0 flex-col gap-2.5 border-b px-3 py-2.5 transition-colors last:border-b-0 hover:bg-accent/40 motion-reduce:transition-none @lg/row:flex-row @lg/row:items-center @lg/row:gap-4",
        selected && "bg-accent/60",
        className
      )}
    >
      {/* 身份区：时间占固定宽度，模型名才不会随时间戳长短跳动 */}
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <time
          dateTime={request.timestamp}
          className="w-[4.5rem] shrink-0 pt-0.5 font-mono text-xs leading-4 text-muted-foreground tabular-nums"
        >
          {clockOf(request.timestamp)}
        </time>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "truncate text-sm text-foreground",
                request.child ? "font-normal" : "font-medium"
              )}
            >
              {request.model}
            </span>
            {request.child ? (
              <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                子
              </span>
            ) : null}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {meta ? `${meta} · ` : ""}
            <span className="tabular-nums">{durationOf(request.durationMs)}</span>
          </p>
        </div>
      </div>

      {/* 用量区：条形给比例，下一行给绝对值，避免只靠数字比大小 */}
      <div className="flex w-full min-w-0 flex-col gap-1 @lg/row:w-48 @lg/row:shrink-0">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">Tokens</span>
          <span className="font-medium text-foreground tabular-nums">
            {total === null ? "—" : compact(total)}
          </span>
        </div>
        {parts && total !== null && total > 0 ? (
          <div
            role="img"
            aria-label={`Token 拆分：${parts
              .map((part) => `${part.label} ${compact(part.value)}`)
              .join("，")}`}
            className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            {parts.map((part) =>
              part.value > 0 ? (
                <span
                  key={part.key}
                  className={cn("h-full", part.fill)}
                  style={{ width: `${(part.value / total) * 100}%` }}
                />
              ) : null
            )}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="h-1.5 w-full rounded-full border-b border-dashed border-border"
          />
        )}
        <p className="truncate text-xs text-muted-foreground tabular-nums">
          {parts && request.tokens
            ? `输入 ${compact(request.tokens.input)} · 输出 ${compact(
                request.tokens.output
              )} · 缓存 ${compact(cache)}`
            : "用量缺失"}
        </p>
      </div>

      {/* 结算区：成本右对齐，与表格列对齐时不会晃 */}
      <div className="flex shrink-0 items-center justify-between gap-2 @lg/row:w-44 @lg/row:justify-end @lg/row:gap-3">
        <div className="flex items-center gap-1.5">
          <span
            data-status={request.status}
            className={cn(
              "inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-1.5 text-xs font-medium whitespace-nowrap",
              status.chip
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                status.dot,
                request.status === "retry" &&
                  "animate-pulse motion-reduce:animate-none"
              )}
            />
            {status.label}
          </span>
          {retries > 0 ? (
            <span
              title={`已重试 ${retries} 次`}
              className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground tabular-nums"
            >
              ×{retries}
            </span>
          ) : null}
        </div>
        <span className="min-w-[3.5rem] text-right text-sm font-medium text-foreground tabular-nums">
          {money(request.cost, request.currency)}
        </span>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
    </article>
  )
}
