"use client"

import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { TrendSparkline } from "@/registry/motion/surfaces/trend-sparkline"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type ErrorRateStatus = "healthy" | "warning" | "critical"

export interface ErrorRateCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 错误率百分数（0.42 表示 0.42%，不是 0.0042）；null 为缺测 */
  errorRate: number | null
  retryRate?: number | null
  /** 同一会话内被判为循环的轮次数 */
  loopCount?: number | null
  failedRequests?: number | null
  totalRequests?: number | null
  /** 错误率趋势；null 为断点 */
  series?: Array<number | null>
  label?: string
  /** 阈值说明，展示在标题下方 */
  hint?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS: Record<ErrorRateStatus, { word: string; chip: string; dot: string }> = {
  healthy: { word: "健康", chip: "border-success/40 bg-success/10 text-success", dot: "bg-success" },
  warning: { word: "需关注", chip: "border-warning/40 bg-warning/10 text-warning", dot: "bg-warning" },
  critical: { word: "异常", chip: "border-destructive/40 bg-destructive/10 text-destructive", dot: "bg-destructive" },
}

/** 阈值取行业惯例：1% 以内算健康，5% 以上必须干预 */
function statusOf(rate: number): ErrorRateStatus {
  if (rate >= 5) return "critical"
  if (rate >= 1) return "warning"
  return "healthy"
}

const asPercent = (value: number, decimals = 2) =>
  formatKpiValue({ value, format: "percent", decimals })
const asCount = (value: number) =>
  formatKpiValue({ value, format: "number" })

/**
 * 请求质量卡：错误率为主数字，重试率 / 循环 / 失败占比为佐证。
 * 趋势折线可选——没有采样就不画空折线，避免把「无数据」读成「零错误」。
 */
export function ErrorRateCard({
  errorRate,
  retryRate = null,
  loopCount = null,
  failedRequests = null,
  totalRequests = null,
  series,
  label = "错误率",
  hint,
  actions,
  loading = false,
  emptyTitle = "暂无请求质量数据",
  emptyDescription = "该时间范围内没有完成的请求，无法计算错误率。",
  className,
  ...props
}: ErrorRateCardProps) {
  const hasValue =
    errorRate !== null ||
    retryRate !== null ||
    loopCount !== null ||
    failedRequests !== null
  const empty = !loading && !hasValue
  const status = errorRate === null ? null : statusOf(errorRate)
  const meta = status ? STATUS[status] : null
  const tone =
    status === "critical" ? "destructive" : status === "warning" ? "warning" : "success"
  const stats: Array<{ label: string; value: string; tone?: "warning" | "destructive" }> = [
    { label: "重试率", value: retryRate === null ? "—" : asPercent(retryRate, 1), tone: retryRate !== null && retryRate >= 2 ? "warning" : undefined },
    { label: "循环次数", value: loopCount === null ? "—" : asCount(loopCount), tone: loopCount !== null && loopCount > 0 ? "warning" : undefined },
    { label: "失败请求", value: failedRequests === null ? "—" : asCount(failedRequests), tone: failedRequests !== null && failedRequests > 0 ? "destructive" : undefined },
  ]

  return (
    <section
      {...props}
      data-slot="block-error-rate-card"
      data-status={status ?? "unknown"}
      aria-label={label}
      className={cn(
        "@container/errors flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          {hint ? <p className="line-clamp-2 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载错误率</span>
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-8 w-24" />
            </div>
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-1">
                <Skeleton className="h-2.5 w-12" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                  {errorRate === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <CountUp
                      value={errorRate}
                      durationMs={420}
                      format={(next) => asPercent(next)}
                    />
                  )}
                </span>
                {meta ? (
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs font-medium",
                      meta.chip
                    )}
                  >
                    <span aria-hidden="true" className={cn("size-1.5 rounded-full", meta.dot)} />
                    {meta.word}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {failedRequests !== null && totalRequests !== null ? (
                  <>
                    失败{" "}
                    <span className="text-foreground tabular-nums">
                      {asCount(failedRequests)}
                    </span>{" "}
                    / 总请求{" "}
                    <span className="text-foreground tabular-nums">{asCount(totalRequests)}</span>
                  </>
                ) : (
                  "错误率 = 失败请求 ÷ 已完成请求"
                )}
              </p>
            </div>

            {series && series.length > 1 ? (
              <div className="flex w-28 shrink-0 flex-col gap-1 @md/errors:w-36">
                <TrendSparkline
                  values={series}
                  tone={tone}
                  height={40}
                  label={`${label}趋势`}
                  formatValue={(next) => asPercent(next)}
                />
                <span className="text-right text-xs text-muted-foreground">
                  近 {series.length} 个采样点
                </span>
              </div>
            ) : null}
          </div>

          <dl className="grid grid-cols-3 gap-3 border-t border-border pt-3">
            {stats.map((stat) => (
              <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
                <dt className="truncate text-xs text-muted-foreground">{stat.label}</dt>
                <dd
                  className={cn(
                    "truncate text-sm font-medium tabular-nums",
                    stat.tone === "destructive" ? "text-destructive" : stat.tone === "warning" ? "text-warning" : "text-foreground"
                  )}
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  )
}
