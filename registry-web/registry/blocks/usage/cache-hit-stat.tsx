"use client"

import * as React from "react"
import { SparklesIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type CacheTone = "success" | "primary" | "warning" | "muted"

export interface CacheHitThresholds {
  /** 低于此值视为偏弱，默认 60 */
  good?: number
  /** 高于此值视为良好，默认 85 */
  excellent?: number
}

export interface CacheHitStatProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 命中率，百分数 0–100；null 表示本次没有缓存读数 */
  hitRate: number | null
  /** 命中读取的 token 数 */
  cacheReadTokens?: number | null
  /** 写入缓存的 token 数 */
  cacheWriteTokens?: number | null
  /** 相比不走缓存估算节省的金额 */
  savedCost?: number | null
  currency?: string
  label?: string
  description?: string
  /** 口径说明，显示在底部小字 */
  hint?: string
  thresholds?: CacheHitThresholds
  loading?: boolean
  emptyDescription?: string
  actions?: React.ReactNode
  locale?: string
}

const TONE_BAR: Record<CacheTone, string> = {
  success: "bg-success",
  primary: "bg-primary",
  warning: "bg-warning",
  muted: "bg-muted-foreground/50",
}

const TONE_TEXT: Record<CacheTone, string> = {
  success: "text-success",
  primary: "text-foreground",
  warning: "text-warning",
  muted: "text-muted-foreground",
}

function resolveTone(
  rate: number | null,
  thresholds: Required<CacheHitThresholds>
): CacheTone {
  if (rate === null || !Number.isFinite(rate)) return "muted"
  if (rate >= thresholds.excellent) return "success"
  if (rate >= thresholds.good) return "primary"
  return "warning"
}

/**
 * 缓存命中指标：命中率大数字 + 读/写拆分 + 节省成本。
 * 命中率决定进度条与数字的语义色，但不用涨跌绿色暗示「越多越好」以外的含义。
 */
export function CacheHitStat({
  hitRate,
  cacheReadTokens,
  cacheWriteTokens,
  savedCost,
  currency = "USD",
  label = "缓存命中率",
  description,
  hint,
  thresholds,
  loading = false,
  emptyDescription = "本次统计区间内没有缓存读写记录。",
  actions,
  locale = "en-US",
  className,
  ...props
}: CacheHitStatProps) {
  const rate =
    hitRate !== null && Number.isFinite(hitRate) ? Math.min(100, Math.max(0, hitRate)) : null
  /** 允许只覆盖一档：两个阈值各自合并默认值，避免调用方被迫重复写另一档 */
  const limits: Required<CacheHitThresholds> = {
    good: thresholds?.good ?? 60,
    excellent: thresholds?.excellent ?? 85,
  }
  const tone = resolveTone(rate, limits)
  const empty =
    rate === null &&
    (cacheReadTokens === null || cacheReadTokens === undefined) &&
    (cacheWriteTokens === null || cacheWriteTokens === undefined)

  const compact = (value: number | null | undefined) =>
    value === null || value === undefined ? "—" : formatKpiValue({ value, format: "compact", locale })

  const saved =
    savedCost === null || savedCost === undefined
      ? "—"
      : formatKpiValue({ value: savedCost, format: "currency", currency, locale })

  return (
    <section
      {...props}
      data-slot="block-cache-hit-stat"
      data-tone={tone}
      aria-label={label}
      className={cn(
        "@container/cache flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-xs font-medium text-muted-foreground">{label}</h3>
          {description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载缓存指标</span>
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-1.5 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8 md:p-8">
          <EmptyHeader>
            <EmptyTitle>无缓存数据</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex min-w-0 items-baseline gap-1">
              <span
                className={cn(
                  "truncate text-3xl leading-none font-semibold tracking-tight tabular-nums",
                  TONE_TEXT[tone]
                )}
              >
                {rate === null ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <CountUp
                    value={rate}
                    durationMs={420}
                    format={(next) =>
                      formatKpiValue({ value: next, format: "percent", decimals: 1, locale })
                    }
                  />
                )}
              </span>
              <span className="text-xs text-muted-foreground">命中</span>
            </div>

            <div
              role="img"
              aria-label={
                rate === null
                  ? "命中率不可用"
                  : `命中率 ${formatKpiValue({ value: rate, format: "percent", decimals: 1, locale })}`
              }
              className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
                  TONE_BAR[tone]
                )}
                style={{ width: `${rate ?? 0}%` }}
              />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-2 @sm/cache:gap-3">
            <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted/50 px-2.5 py-2">
              <dt className="truncate text-xs text-muted-foreground">读缓存</dt>
              <dd className="truncate text-sm font-medium text-foreground tabular-nums">
                {compact(cacheReadTokens)}
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted/50 px-2.5 py-2">
              <dt className="truncate text-xs text-muted-foreground">写缓存</dt>
              <dd className="truncate text-sm font-medium text-foreground tabular-nums">
                {compact(cacheWriteTokens)}
              </dd>
            </div>
          </dl>

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <SparklesIcon aria-hidden="true" className="size-3.5 shrink-0 text-success" />
              <span className="truncate">估算节省</span>
              <span className="truncate font-medium text-foreground tabular-nums">{saved}</span>
            </p>
            {hint ? (
              <p className="line-clamp-2 min-w-0 text-xs text-muted-foreground">{hint}</p>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}
