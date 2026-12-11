import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type LatencyMetric = "ttft" | "total"

export interface LatencyPercentiles {
  /** 毫秒；null 表示样本不足，不画标注线 */
  p50: number | null
  p95: number | null
}

export interface LatencyBucket {
  label: string
  /** 桶右边界（毫秒），把分位值折算成横坐标时要用 */
  upperBoundMs: number
  ttft: number
  total: number
}

export interface RequestLatencyChartProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  buckets: LatencyBucket[]
  /** 画哪一组分布；切换控件放在 actions 里，组件本身保持无状态 */
  metric?: LatencyMetric
  percentiles?: { ttft?: LatencyPercentiles; total?: LatencyPercentiles }
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  /** 绘图区高度（不含坐标轴标签） */
  height?: number
  emptyTitle?: string
  emptyDescription?: string
}

function formatMs(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—"
  if (value < 1000) return `${Math.round(value)} ms`
  const seconds = value / 1000
  return `${seconds.toFixed(seconds >= 10 ? 0 : 2)} s`
}

/** 桶是区间而非离散点：桶内线性插值，分位线才不会「跳格」 */
function percentilePosition(value: number | null, buckets: LatencyBucket[]): number | null {
  if (value === null || !Number.isFinite(value) || buckets.length === 0) return null
  let lower = 0
  for (let index = 0; index < buckets.length; index += 1) {
    const upper = buckets[index]?.upperBoundMs ?? lower
    if (value <= upper || index === buckets.length - 1) {
      const fraction = Math.min(1, Math.max(0, (value - lower) / (upper - lower || 1)))
      return ((index + fraction) / buckets.length) * 100
    }
    lower = upper
  }
  return null
}

function Marker({ position, name, value, warning, staggered }: {
  position: number
  name: "P50" | "P95"
  value: number | null
  warning?: boolean
  staggered?: boolean
}) {
  // 分位点落在最后一档时 100% 会把 -translate-x-1/2 的角标顶出卡片，留 4% 余量
  const left = Math.min(96, Math.max(0, position))
  return (
    <div aria-hidden="true" data-percentile={name} className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${left}%` }}>
      <div className={cn("absolute inset-y-0 border-l border-dashed", warning ? "border-warning/70" : "border-muted-foreground/50")} />
      <span
        className={cn(
          "absolute -translate-x-1/2 rounded-full border bg-background px-1.5 py-0.5 text-xs leading-none font-medium whitespace-nowrap tabular-nums",
          warning ? "border-warning/40 text-warning" : "border-border text-muted-foreground",
          staggered ? "top-5" : "top-0"
        )}
      >
        {name} {formatMs(value)}
      </span>
    </div>
  )
}

/**
 * 请求延迟分布：分桶柱图 + P50/P95 标注线。
 * 两组指标共用同一套桶，切换只换序列，避免两张图对不上刻度。
 */
export function RequestLatencyChart({
  buckets,
  metric = "ttft",
  percentiles,
  label = "延迟分布",
  description,
  actions,
  loading = false,
  height = 168,
  emptyTitle = "暂无延迟样本",
  emptyDescription = "该时间范围内没有完成的请求，或采样尚未回传。",
  className,
  ...props
}: RequestLatencyChartProps) {
  const counts = buckets.map((bucket) => (metric === "ttft" ? bucket.ttft : bucket.total))
  const peak = counts.length > 0 ? Math.max(...counts) : 0
  const sample = counts.reduce((sum, value) => sum + value, 0)
  const picked = percentiles?.[metric]
  const p50 = percentilePosition(picked?.p50 ?? null, buckets)
  const p95 = percentilePosition(picked?.p95 ?? null, buckets)
  // 两条标注线太近就把 P95 下移一行，避免徽标叠字
  const collide = p50 !== null && p95 !== null && Math.abs(p95 - p50) < 16
  const empty = !loading && (buckets.length === 0 || sample === 0)
  const metricName = metric === "ttft" ? "首字延迟分布" : "总耗时分布"
  const summary =
    sample > 0
      ? `${metricName}，共 ${formatKpiValue({ value: sample, format: "number" })} 个样本，P50 ${formatMs(picked?.p50 ?? null)}，P95 ${formatMs(picked?.p95 ?? null)}`
      : `${metricName}，暂无样本`
  const footer = [
    { label: "样本", value: formatKpiValue({ value: sample, format: "number" }), tone: "" },
    { label: "P50", value: formatMs(picked?.p50 ?? null), tone: "" },
    { label: "P95", value: formatMs(picked?.p95 ?? null), tone: "text-warning" },
    { label: "峰值桶", value: buckets[counts.indexOf(peak)]?.label ?? "—", tone: "" },
  ]

  return (
    <section
      {...props}
      data-slot="block-request-latency-chart"
      data-metric={metric}
      aria-label={label}
      className={cn("@container/latency flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          {description ? <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2">
          <span className="sr-only">正在加载延迟分布</span>
          <div className="flex items-end gap-1.5" style={{ height }}>
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="min-w-0 flex-1" style={{ height: `${28 + ((index * 37) % 62)}%` }} />
            ))}
          </div>
          <Skeleton className="h-3 w-full" />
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
          <div role="img" aria-label={summary} className="relative" style={{ height }}>
            <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((line) => (
                <div key={line} className={cn("w-full border-t", line === 3 ? "border-border" : "border-border/50")} />
              ))}
            </div>
            <div className="absolute inset-0 flex items-end gap-1 pt-5 @md/latency:gap-1.5">
              {buckets.map((bucket, index) => {
                const value = counts[index] ?? 0
                const ratio = peak > 0 ? value / peak : 0
                return (
                  <div
                    key={bucket.label}
                    className="relative flex h-full min-w-0 flex-1 flex-col justify-end"
                    title={`${bucket.label}：${formatKpiValue({ value, format: "number" })} 个请求`}
                  >
                    <span aria-hidden="true" className="mb-1 hidden text-center text-xs text-muted-foreground tabular-nums @2xl/latency:block">
                      {value > 0 ? formatKpiValue({ value, format: "compact", decimals: 1 }) : ""}
                    </span>
                    <div
                      aria-hidden="true"
                      className={cn(
                        "w-full rounded-t-sm transition-[height] duration-300 ease-out motion-reduce:transition-none",
                        metric === "ttft" ? "bg-primary" : "bg-info",
                        value === 0 && "opacity-25"
                      )}
                      style={{ height: `${Math.max(value === 0 ? 0 : 2, ratio * 100)}%` }}
                    />
                  </div>
                )
              })}
            </div>
            {p50 !== null ? <Marker position={p50} name="P50" value={picked?.p50 ?? null} /> : null}
            {p95 !== null ? <Marker position={p95} name="P95" value={picked?.p95 ?? null} warning staggered={collide} /> : null}
          </div>

          <div className="flex gap-1 @md/latency:gap-1.5" aria-hidden="true">
            {buckets.map((bucket) => (
              <span key={bucket.label} className="min-w-0 flex-1 truncate text-center text-xs text-muted-foreground tabular-nums">
                {bucket.label}
              </span>
            ))}
          </div>

          <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2 text-xs">
            {footer.map((entry) => (
              <div key={entry.label} className="flex min-w-0 items-center gap-1.5">
                <dt className="shrink-0 text-muted-foreground">{entry.label}</dt>
                <dd className={cn("truncate font-medium tabular-nums", entry.tone || "text-foreground")}>{entry.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
