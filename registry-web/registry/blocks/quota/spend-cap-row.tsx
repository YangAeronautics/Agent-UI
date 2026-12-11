"use client"

import * as React from "react"
import { KeyRoundIcon, TriangleAlertIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Skeleton } from "@/registry/ui/skeleton"

export type SpendCapTone = "primary" | "warning" | "destructive" | "muted"

export interface SpendCapWindow {
  id: string
  /** 窗口名，如「日」「月」「总」 */
  label: string
  used: number | null
  /** 上限；null 表示不限（只展示已用） */
  limit: number | null
  /** 按当前速率线性推算到周期末的花费，用于提前预警 */
  projected?: number | null
  /** 周期重置说明，如「每月 1 日 00:00 重置」 */
  resetLabel?: string
}

export interface SpendCapRowProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 密钥名称，如「本地开发 Key」 */
  keyName: string
  keyHint?: string
  currency?: string
  windows: SpendCapWindow[]
  loading?: boolean
  locale?: string
  /** 紧凑形态：隐藏重置说明与推算行，适合嵌在密钥列表里 */
  compact?: boolean
  onEditLimits?: () => void
  emptyDescription?: string
}

const TONE_FILL: Record<SpendCapTone, string> = {
  primary: "bg-primary",
  warning: "bg-warning",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground/40",
}

/** 70% 提醒、90% 临界：与配额告警横幅的三档口径保持一致 */
const WARNING_AT = 0.7
const CRITICAL_AT = 0.9

function ratioOf(used: number | null, limit: number | null): number | null {
  if (used === null || limit === null || !Number.isFinite(limit) || limit <= 0) return null
  return used / limit
}

function toneOf(ratio: number | null): SpendCapTone {
  if (ratio === null) return "muted"
  if (ratio >= CRITICAL_AT) return "destructive"
  if (ratio >= WARNING_AT) return "warning"
  return "primary"
}

function textOf(tone: SpendCapTone, over: boolean): string {
  if (tone === "primary") return "text-foreground"
  if (tone === "warning") return "text-warning"
  if (tone === "destructive") return over ? "font-medium text-destructive" : "text-destructive"
  return "text-muted-foreground"
}

/** 状态徽标取自最紧张的窗口，而不是把三个窗口各报一遍 */
function statusOf(worst: number | null) {
  if (worst === null) return { label: "不限", variant: "outline" as const }
  if (worst >= 1) return { label: "已超限", variant: "destructive" as const }
  if (worst >= CRITICAL_AT) return { label: "接近上限", variant: "destructive" as const }
  if (worst >= WARNING_AT) return { label: "需留意", variant: "outline" as const }
  return { label: "正常", variant: "secondary" as const }
}

/**
 * Key 花费上限行：日 / 月 / 总三个窗口各一条进度条。
 * 条上标出 70% 与 90% 两条阈值线；超限时说明后果，而不是只把颜色变红。
 */
export function SpendCapRow({
  keyName,
  keyHint,
  currency = "USD",
  windows,
  loading = false,
  locale = "en-US",
  compact = false,
  onEditLimits,
  emptyDescription = "该密钥未设置任何花费上限，也没有产生可统计的花费。",
  className,
  ...props
}: SpendCapRowProps) {
  const money = (value: number | null) => formatKpiValue({ value, format: "currency", currency, locale })
  const worst = windows.reduce<number | null>((acc, item) => {
    const ratio = ratioOf(item.used, item.limit)
    return ratio === null ? acc : acc === null ? ratio : Math.max(acc, ratio)
  }, null)
  const status = statusOf(worst)
  return (
    <section
      {...props}
      data-slot="block-spend-cap-row"
      data-status={status.label}
      aria-label={`${keyName} 花费上限`}
      className={cn(
        "@container/spend-cap flex w-full min-w-0 flex-col rounded-xl border border-border bg-card text-card-foreground shadow-xs",
        compact ? "gap-2 p-3" : "gap-3 p-4 sm:p-5",
        className
      )}
    >
      <header className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <KeyRoundIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate text-sm font-semibold text-foreground">{keyName}</h3>
            {keyHint ? (
              <code className="truncate font-mono text-xs text-muted-foreground">{keyHint}</code>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant={status.variant}>{status.label}</Badge>
          {onEditLimits ? (
            <Button size="xs" variant="ghost" onClick={onEditLimits}>
              设置上限
            </Button>
          ) : null}
        </div>
      </header>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-2.5">
          <span className="sr-only">正在加载花费上限</span>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : windows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-5 text-center text-xs text-muted-foreground">
          {emptyDescription}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {windows.map((item) => {
            const ratio = ratioOf(item.used, item.limit)
            const tone = toneOf(ratio)
            const over = ratio !== null && ratio > 1
            const overflow = over ? (item.used ?? 0) - (item.limit ?? 0) : null
            const projectedOver =
              !over && item.limit != null && item.projected != null && item.projected > item.limit

            return (
              <li key={item.id} data-slot="block-spend-cap-window" className="flex min-w-0 flex-col gap-1.5">
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-medium text-foreground">{item.label}</span>
                  <span
                    className={cn("shrink-0 text-xs tabular-nums", textOf(tone, over))}
                  >
                    {item.used === null ? "—" : money(item.used)}
                    <span className="text-muted-foreground">
                      {" / "}
                      {item.limit === null ? "不限" : money(item.limit)}
                    </span>
                    {ratio !== null ? (
                      <span className="ml-1 text-muted-foreground">{Math.round(ratio * 100)}%</span>
                    ) : null}
                  </span>
                </div>

                <div
                  role="img"
                  aria-label={`${item.label}已用 ${item.used === null ? "未知" : money(item.used)}，上限 ${
                    item.limit === null ? "不限" : money(item.limit)
                  }`}
                  className="relative h-1.5 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                      TONE_FILL[tone]
                    )}
                    style={{ width: `${ratio === null ? 0 : Math.min(100, ratio * 100)}%` }}
                  />
                  <span aria-hidden="true" className="absolute inset-y-0 left-[70%] w-px bg-border" />
                  <span aria-hidden="true" className="absolute inset-y-0 left-[90%] w-px bg-border" />
                </div>

                {over ? (
                  <p className="flex min-w-0 items-start gap-1.5 text-xs text-destructive">
                    <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-3 shrink-0" />
                    <span className="line-clamp-2">
                      已超出上限 {money(overflow)}，该窗口内的新请求会被拒绝。
                    </span>
                  </p>
                ) : compact ? null : (
                  <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate">{item.resetLabel ?? "重置时间未知"}</span>
                    {projectedOver ? (
                      <span className="shrink-0 text-warning tabular-nums">
                        按当前速率将达 {money(item.projected ?? null)}
                      </span>
                    ) : null}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
