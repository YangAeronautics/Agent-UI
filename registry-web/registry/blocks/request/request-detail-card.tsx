import * as React from "react"
import { AlertTriangleIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/registry/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type RequestDetailStatus =
  | "success"
  | "failed"
  | "retry"
  | "cancelled"
  | "loop"

export interface RequestDetailTokens {
  input: number
  output: number
  cacheRead?: number
  cacheWrite?: number
}

export interface RequestDetailItem {
  id: string
  /** ISO 8601，只用于展示与 dateTime 语义，不做时区改写 */
  timestamp: string
  /** HTTP 方法；缺省按 POST 处理 */
  method?: string
  /** 上游路由，如 /v1/messages */
  route: string
  provider: string
  model: string
  status: RequestDetailStatus
  /** 首字延迟；非流式请求为 null 时显示破折号而不是 0 */
  ttftMs: number | null
  durationMs: number | null
  tokens: RequestDetailTokens | null
  cost: number | null
  currency?: string
  retries?: number
  /** 失败/循环时的上游原文 */
  error?: string | null
  /** 供应商侧请求号，用来和账单对账 */
  upstreamId?: string
  note?: string
}

/** [文案, chip 类, 圆点类]；与账本、状态 chip 保持同一套措辞 */
const STATUS: Record<RequestDetailStatus, [string, string, string]> = {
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

function Metric({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
}) {
  return (
    <div data-slot="request-detail-metric" className="flex min-w-0 flex-col gap-0.5">
      <span className="truncate text-xs text-muted-foreground">{label}</span>
      <span className="truncate text-sm font-semibold text-foreground tabular-nums">
        {value}
      </span>
      {hint ? (
        <span className="truncate text-xs text-muted-foreground tabular-nums">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

export interface RequestDetailCardProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  request?: RequestDetailItem | null
  loading?: boolean
  title?: string
  /** 头部右侧操作槽：重放、复制 cURL */
  actions?: React.ReactNode
  /** 底部附注槽 */
  footer?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

/**
 * 单请求详情卡：路由、供应商、首字/总耗时、token 拆分、成本与错误原文。
 * 首字占比用一条两段条表示，比并排两个数字更快看出慢在排队还是慢在生成。
 */
export function RequestDetailCard({
  request,
  loading = false,
  title = "请求详情",
  actions,
  footer,
  emptyTitle = "未选中请求",
  emptyDescription = "在账本里点一行，这里会显示它的路由、耗时与计费明细。",
  className,
  ...props
}: RequestDetailCardProps) {
  if (loading) {
    return (
      <Card
        data-slot="block-request-detail-card"
        aria-busy="true"
        className={cn("@container/card gap-4 py-4", className)}
        {...props}
      >
        <CardHeader className="px-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-52" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3 px-4">
          <Skeleton className="h-7 w-full" />
          <div className="grid grid-cols-2 gap-3 @lg/card:grid-cols-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!request) {
    return (
      <Card
        data-slot="block-request-detail-card"
        data-empty="true"
        className={cn("@container/card gap-0 py-4", className)}
        {...props}
      >
        <CardContent className="px-4">
          <Empty className="border-0 py-8">
            <EmptyHeader>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      </Card>
    )
  }

  const total = request.tokens
    ? request.tokens.input +
      request.tokens.output +
      (request.tokens.cacheRead ?? 0) +
      (request.tokens.cacheWrite ?? 0)
    : null
  const ttft = request.ttftMs
  const share =
    ttft !== null && request.durationMs !== null && request.durationMs > 0
      ? Math.min(100, Math.max(0, (ttft / request.durationMs) * 100))
      : null
  const [statusLabel, chip, dot] = STATUS[request.status]

  return (
    <Card
      {...props}
      data-slot="block-request-detail-card"
      data-status={request.status}
      className={cn("@container/card gap-4 py-4", className)}
    >
      <CardHeader className="gap-1.5 px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <CardTitle className="truncate text-sm font-semibold">{title}</CardTitle>
          <span
            className="truncate font-mono text-xs text-muted-foreground"
            title={request.id}
          >
            {request.id}
          </span>
        </div>
        <CardAction>
          <div className="flex items-center gap-2">
            {actions}
            <span
              data-status={request.status}
              className={cn(
                "inline-flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-xs font-medium",
                chip
              )}
            >
              <span aria-hidden="true" className={cn("size-1.5 rounded-full", dot)} />
              {statusLabel}
            </span>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3.5 px-4">
        {/* 路由行：方法定宽，路径可截断，供应商与模型退到第二行 */}
        <div className="flex min-w-0 flex-col gap-1 rounded-lg border bg-muted/30 px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded bg-background px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">
              {request.method ?? "POST"}
            </span>
            <code
              className="truncate font-mono text-xs text-foreground"
              title={request.route}
            >
              {request.route}
            </code>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {request.provider} · {request.model}
          </p>
        </div>

        {share !== null ? (
          <div className="flex flex-col gap-1.5">
            <div
              role="img"
              aria-label={`首字 ${durationOf(ttft)}，总耗时 ${durationOf(
                request.durationMs
              )}`}
              className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <span className="h-full bg-chart-1" style={{ width: `${share}%` }} />
              <span className="h-full flex-1 bg-chart-2" />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
              <span>首字 {durationOf(ttft)}</span>
              <span>
                生成{" "}
                {durationOf(
                  request.durationMs !== null && ttft !== null
                    ? // 重试/中断时 TTFT 可能大于总耗时，负的「生成」时长没有意义
                      Math.max(0, request.durationMs - ttft)
                    : null
                )}
              </span>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 @lg/card:grid-cols-4">
          <Metric label="首字 TTFT" value={durationOf(ttft)} />
          <Metric label="总耗时" value={durationOf(request.durationMs)} />
          <Metric
            label="Tokens"
            value={total === null ? "—" : compact(total)}
            hint={
              request.tokens
                ? `输入 ${compact(request.tokens.input)} / 输出 ${compact(
                    request.tokens.output
                  )}`
                : "用量缺失"
            }
          />
          <Metric
            label="成本"
            value={money(request.cost, request.currency)}
            hint={
              request.retries && request.retries > 0
                ? `重试 ${request.retries} 次`
                : request.tokens?.cacheRead
                  ? `缓存读 ${compact(request.tokens.cacheRead)}`
                  : undefined
            }
          />
        </div>

        {request.error ? (
          <div
            role="alert"
            className="flex gap-2 rounded-lg border border-destructive/25 bg-destructive/8 p-2.5"
          >
            <AlertTriangleIcon
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-destructive"
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs font-medium text-destructive">上游错误</span>
              <p
                title={request.error}
                className="line-clamp-4 text-xs leading-relaxed break-words whitespace-pre-wrap text-destructive/90"
              >
                {request.error}
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>

      {footer || request.upstreamId || request.note ? (
        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t px-4 pt-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            {request.upstreamId ? (
              <span
                className="truncate font-mono text-xs text-muted-foreground"
                title={request.upstreamId}
              >
                upstream {request.upstreamId}
              </span>
            ) : null}
            {request.note ? (
              <span className="truncate text-xs text-muted-foreground">
                {request.note}
              </span>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {footer}
          </div>
        </CardFooter>
      ) : null}
    </Card>
  )
}
