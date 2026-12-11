"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type QuotaBarTone = "normal" | "warning" | "critical"

export interface QuotaWindowBarItem {
  id: string
  /** 窗口名，如「5 小时」 */
  label: string
  /** 短标识，如 5h / week / month */
  windowShort?: string
  /** 已用百分比（0–100），null 表示缺测 */
  usedPercent: number | null
  /** 已用/上限原始量，如 1.24M / 2M */
  usedLabel?: string | null
  limitLabel?: string | null
  /** 重置说明 */
  resetLabel?: string | null
}

export interface QuotaWindowBarsProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  windows: QuotaWindowBarItem[]
  /** 70% 起变警示色 */
  warningAt?: number
  /** 90% 起变告急色 */
  criticalAt?: number
  /** 账户名，用于区块标题的默认文案 */
  accountLabel?: string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  /** 是否在轨道上画 70/90% 刻度 */
  showThresholdTicks?: boolean
  /** 紧凑模式：去掉刻度说明与原始量 */
  compact?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const TONE_BAR: Record<QuotaBarTone, string> = {
  normal: "bg-primary",
  warning: "bg-warning",
  critical: "bg-destructive",
}

const TONE_TEXT: Record<QuotaBarTone, string> = {
  normal: "text-foreground",
  warning: "text-warning",
  critical: "text-destructive",
}

const TONE_LABEL: Record<QuotaBarTone, string> = {
  normal: "正常",
  warning: "接近上限",
  critical: "告急",
}

const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

function toneOf(used: number | null, warningAt: number, criticalAt: number) {
  if (used === null || !Number.isFinite(used)) return "normal" as QuotaBarTone
  if (used >= criticalAt) return "critical" as QuotaBarTone
  if (used >= warningAt) return "warning" as QuotaBarTone
  return "normal" as QuotaBarTone
}

/**
 * 一个账户的多窗口横向条组：同一尺度并排，才看得出「周额度告急、
 * 但 5 小时窗口还很松」这种错位，单张卡里的独立进度条看不出来。
 */
export function QuotaWindowBars({
  windows,
  warningAt = 70,
  criticalAt = 90,
  accountLabel,
  label,
  description,
  actions,
  loading = false,
  showThresholdTicks = true,
  compact = false,
  emptyTitle = "暂无窗口读数",
  emptyDescription = "该账户还没有返回任何配额窗口。",
  className,
  ...props
}: QuotaWindowBarsProps) {
  const tightest = React.useMemo(() => {
    let best: { item: QuotaWindowBarItem; used: number } | null = null
    for (const item of windows) {
      if (item.usedPercent === null || !Number.isFinite(item.usedPercent)) continue
      if (!best || item.usedPercent > best.used) {
        best = { item, used: item.usedPercent }
      }
    }
    return best
  }, [windows])

  const headingText = label ?? accountLabel ?? "配额窗口"
  const tightestTone = tightest
    ? toneOf(tightest.used, warningAt, criticalAt)
    : "normal"

  return (
    <section
      {...props}
      data-slot="block-quota-window-bars"
      aria-label={`${headingText} 窗口用量`}
      className={cn(
        "@container/quota-bars flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
            <span className="truncate">{headingText}</span>
            {tightest && !loading ? (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium",
                  TONE_TEXT[tightestTone]
                )}
              >
                最紧 {TONE_LABEL[tightestTone]}
              </span>
            ) : null}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {description ??
              (tightest
                ? `${tightest.item.label} ${tightest.used.toFixed(1)}% 已用`
                : "按窗口并列比较已用比例")}
          </p>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </header>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-3"
        >
          <span className="sr-only">正在加载窗口用量</span>
          {Array.from({ length: compact ? 2 : 3 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-2 w-full" />
            </div>
          ))}
        </div>
      ) : windows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border">
          <Empty className="py-8">
            <EmptyHeader>
              <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
              <EmptyDescription className="text-xs">
                {emptyDescription}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3 @xl/quota-bars:grid @xl/quota-bars:grid-cols-3 @xl/quota-bars:gap-4">
            {windows.map((item) => {
              const tone = toneOf(item.usedPercent, warningAt, criticalAt)
              const width =
                item.usedPercent === null ? 0 : clampPercent(item.usedPercent)
              return (
                <li
                  key={item.id}
                  data-slot="quota-window-bar"
                  data-tone={tone}
                  className="flex min-w-0 flex-col gap-1.5"
                >
                  <div className="flex min-w-0 items-baseline justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-xs font-medium text-foreground">
                        {item.label}
                      </span>
                      {item.windowShort ? (
                        <span className="shrink-0 rounded-sm bg-muted px-1 py-0.5 font-mono text-xs text-muted-foreground">
                          {item.windowShort}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 text-xs font-semibold tabular-nums",
                        TONE_TEXT[tone]
                      )}
                    >
                      {item.usedPercent === null
                        ? "—"
                        : `${item.usedPercent.toFixed(1)}%`}
                    </span>
                  </div>

                  <div
                    className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="img"
                    aria-label={`${item.label} 已用 ${
                      item.usedPercent === null
                        ? "无读数"
                        : `${item.usedPercent.toFixed(1)}%`
                    }`}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                        TONE_BAR[tone]
                      )}
                      style={{ width: `${width}%` }}
                    />
                    {showThresholdTicks && !compact ? (
                      <React.Fragment>
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 w-px bg-card/80"
                          style={{ left: `${warningAt}%` }}
                        />
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 w-px bg-card/80"
                          style={{ left: `${criticalAt}%` }}
                        />
                      </React.Fragment>
                    ) : null}
                  </div>

                  {!compact ? (
                    <div className="flex min-w-0 items-baseline justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate tabular-nums">
                        {item.usedLabel && item.limitLabel
                          ? `${item.usedLabel} / ${item.limitLabel}`
                          : ""}
                      </span>
                      {item.resetLabel ? (
                        <span className="shrink-0 truncate">
                          {item.resetLabel}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>

          {showThresholdTicks && !compact ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary"
                />
                正常
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-warning"
                />
                ≥{warningAt}%
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-destructive"
                />
                ≥{criticalAt}%
              </span>
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}
