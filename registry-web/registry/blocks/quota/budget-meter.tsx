"use client"

import * as React from "react"
import { GaugeIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Skeleton } from "@/registry/ui/skeleton"

export interface BudgetSlot {
  id: string
  /** 周期名，如「日」「周」「月」 */
  label: string
  /** 预算上限；null 表示该周期未设预算 */
  budget: number | null
  spent: number | null
  /** 重置规则说明，如「每日 00:00 (UTC+8) 重置」 */
  resetLabel?: string
  /** 距重置的可读时长，如「还剩 6 小时」 */
  remainingTimeLabel?: string
}

export interface BudgetMeterProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 供应商名，如「Anthropic」 */
  provider: string
  currency?: string
  slots: BudgetSlot[]
  loading?: boolean
  locale?: string
  onEdit?: () => void
  /** 页脚口径说明，如「预算仅在本机估算，不含团队共享额度」 */
  note?: string
  emptyDescription?: string
}

type MeterTone = "primary" | "warning" | "destructive" | "muted"

/** 12 格在窄容器里仍能读出「用了几成」，又不会碎成噪点 */
const SEGMENTS = 12
const WARNING_AT = 0.7
const CRITICAL_AT = 0.9

const SEGMENT_FILL: Record<MeterTone, string> = {
  primary: "bg-primary",
  warning: "bg-warning",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground/40",
}

const TONE_TEXT: Record<MeterTone, string> = {
  primary: "text-foreground",
  warning: "text-warning",
  destructive: "text-destructive",
  muted: "text-muted-foreground",
}

function ratioOf(spent: number | null, budget: number | null): number | null {
  if (spent === null || budget === null || budget <= 0) return null
  if (!Number.isFinite(spent) || !Number.isFinite(budget)) return null
  return spent / budget
}

function toneOf(ratio: number | null): MeterTone {
  if (ratio === null) return "muted"
  if (ratio >= CRITICAL_AT) return "destructive"
  if (ratio >= WARNING_AT) return "warning"
  return "primary"
}

/**
 * 预算计量条：同一供应商的日 / 周 / 月三条并行。
 * 用分段格而不是连续条，让「还剩几成」在快速扫视时可比；
 * 每行都给剩余金额与重置规则，避免只看到百分比无从决策。
 */
export function BudgetMeter({
  provider,
  currency = "USD",
  slots,
  loading = false,
  locale = "en-US",
  onEdit,
  note,
  emptyDescription = "尚未为供应商设置日 / 周 / 月预算。",
  className,
  ...props
}: BudgetMeterProps) {
  const money = (value: number | null) =>
    formatKpiValue({ value, format: "currency", currency, locale })

  const tightest = slots.reduce<{ label: string; ratio: number } | null>((acc, slot) => {
    const ratio = ratioOf(slot.spent, slot.budget)
    if (ratio === null || (acc && ratio <= acc.ratio)) return acc
    return { label: slot.label, ratio }
  }, null)

  return (
    <section
      {...props}
      data-slot="block-budget-meter"
      aria-label={`${provider} 预算`}
      className={cn(
        "@container/budget flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5",
        className
      )}
    >
      <header className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <GaugeIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate text-sm font-semibold text-foreground">{provider}</h3>
            <p className="truncate text-xs text-muted-foreground">本周期预算 · {currency}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {tightest ? (
            <Badge variant="outline" className="hidden @xs/budget:inline-flex">
              最紧张 {tightest.label} {Math.round(tightest.ratio * 100)}%
            </Badge>
          ) : null}
          {onEdit ? (
            <Button size="xs" variant="ghost" onClick={onEdit}>
              编辑预算
            </Button>
          ) : null}
        </div>
      </header>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-3">
          <span className="sr-only">正在加载预算</span>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : slots.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-5 text-center text-xs text-muted-foreground">
          {emptyDescription}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {slots.map((slot) => {
            const ratio = ratioOf(slot.spent, slot.budget)
            const tone = toneOf(ratio)
            const filled =
              ratio === null ? 0 : Math.min(SEGMENTS, ratio > 0 ? Math.max(1, Math.round(ratio * SEGMENTS)) : 0)
            const remaining =
              slot.budget !== null && slot.spent !== null ? slot.budget - slot.spent : null
            const over = remaining !== null && remaining < 0

            return (
              <li key={slot.id} data-slot="block-budget-slot" data-tone={tone} className="flex min-w-0 flex-col gap-1.5">
                <div className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-xs font-medium text-foreground">{slot.label}预算</span>
                  <span className={cn("shrink-0 text-xs font-semibold tabular-nums", TONE_TEXT[tone])}>
                    {remaining === null
                      ? "—"
                      : over
                        ? `超出 ${money(Math.abs(remaining))}`
                        : `剩余 ${money(remaining)}`}
                  </span>
                </div>

                <div
                  role="img"
                  aria-label={`${slot.label}预算已用 ${
                    ratio === null ? "未知" : `${Math.round(ratio * 100)}%`
                  }`}
                  className="flex w-full items-center gap-1"
                >
                  {Array.from({ length: SEGMENTS }).map((_, index) => (
                    <span
                      key={index}
                      className={cn(
                        "h-1.5 min-w-0 flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none",
                        index < filled ? SEGMENT_FILL[tone] : "bg-muted"
                      )}
                    />
                  ))}
                </div>

                <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="truncate tabular-nums">
                    已用 {slot.spent === null ? "—" : money(slot.spent)}
                    <span className="text-muted-foreground/70">
                      {" / "}
                      {slot.budget === null ? "未设" : money(slot.budget)}
                    </span>
                  </span>
                  <span className="shrink-0 truncate text-right">
                    {[slot.remainingTimeLabel, slot.resetLabel].filter(Boolean).join(" · ") ||
                      "重置规则未知"}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {note ? (
        <p className="line-clamp-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
          {note}
        </p>
      ) : null}
    </section>
  )
}
