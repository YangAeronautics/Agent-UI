"use client"

import * as React from "react"
import { InfoIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

/** 单账户配额整体状态：由最紧的窗口推导，也允许调用方直接指定 */
export type QuotaStatus = "normal" | "warning" | "critical"

export interface QuotaWindowItem {
  id: string
  /** 窗口名，如「5 小时窗口」「周额度」 */
  label: string
  /** 已用百分比（0–100）；null 表示读数缺失，显示破折号 */
  usedPercent: number | null
  /** 右侧短窗口标识，如 5h / week / month */
  windowShort?: string
  /** 重置说明，如「2 小时 46 分后重置」 */
  resetLabel?: string | null
  /** 原始用量，与 limitLabel 成对时显示 "1.2M / 2M" */
  usedLabel?: string | null
  limitLabel?: string | null
}

export interface QuotaPaceInfo {
  /** 按当前速率外推的周期末百分比 */
  projectedPercent: number
  /** 一句话解读，缺省按外推值自动生成 */
  label?: string
}

export interface QuotaCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  account: { name: string; plan?: string; provider?: string }
  windows: QuotaWindowItem[]
  /** 不传则由窗口最大值推导 */
  status?: QuotaStatus
  /** 低于该值视为正常，默认 70 */
  warningAt?: number
  /** 高于该值视为告急，默认 90 */
  criticalAt?: number
  /** 节奏预测；只在非紧凑形态展示 */
  pace?: QuotaPaceInfo | null
  /** 数据读取时间，如「12:04 读取」 */
  updatedAtLabel?: string
  /** 紧凑形态：去掉大数字读数，行距收窄，适合侧栏堆叠 */
  compact?: boolean
  loading?: boolean
  actions?: React.ReactNode
  /** 点击某个窗口行（下钻到用量明细） */
  onWindowSelect?: (id: string) => void
}

const STATUS: Record<
  QuotaStatus,
  { label: string; chip: string; bar: string; text: string; dot: string }
> = {
  normal: {
    label: "正常",
    chip: "border-success/30 bg-success/15 text-success",
    bar: "bg-primary",
    text: "text-foreground",
    dot: "bg-success",
  },
  warning: {
    label: "接近上限",
    chip: "border-warning/30 bg-warning/15 text-warning",
    bar: "bg-warning",
    text: "text-warning",
    dot: "bg-warning",
  },
  critical: {
    label: "超过阈值",
    chip: "border-destructive/35 bg-destructive/15 text-destructive",
    bar: "bg-destructive",
    text: "text-destructive",
    dot: "bg-destructive",
  },
}

/** 单个读数落到哪一档；缺测归入 normal，调用方少写判断 */
export function resolveQuotaStatus(
  usedPercent: number | null,
  warningAt = 70,
  criticalAt = 90
): QuotaStatus {
  if (usedPercent === null || !Number.isFinite(usedPercent)) return "normal"
  if (usedPercent >= criticalAt) return "critical"
  if (usedPercent >= warningAt) return "warning"
  return "normal"
}

const clampPercent = (value: number) =>
  Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
const percentText = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(1)}%`

function QuotaWindowRow({
  item,
  compact,
  warningAt,
  criticalAt,
  paceProjection,
  onSelect,
}: {
  item: QuotaWindowItem
  compact: boolean
  warningAt: number
  criticalAt: number
  paceProjection?: number | null
  onSelect?: (id: string) => void
}) {
  const tone = resolveQuotaStatus(item.usedPercent, warningAt, criticalAt)
  const meta = STATUS[tone]
  const body = (
    <>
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
        <span className={cn("shrink-0 text-xs font-semibold tabular-nums", meta.text)}>
          {percentText(item.usedPercent)}
        </span>
      </div>

      <div
        role="img"
        aria-label={`${item.label} 已用 ${percentText(item.usedPercent)}`}
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-muted",
          compact ? "mt-1 h-1" : "mt-1.5 h-1.5"
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
            meta.bar
          )}
          style={{ width: `${item.usedPercent === null ? 0 : clampPercent(item.usedPercent)}%` }}
        />
        {/* 阈值刻度：把「还有多远到 70/90」变成可量的位置 */}
        <span aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: `${warningAt}%` }} />
        <span aria-hidden="true" className="absolute inset-y-0 w-px bg-border" style={{ left: `${criticalAt}%` }} />
        {paceProjection === null || paceProjection === undefined ? null : (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-px bg-foreground/50"
            style={{ left: `${clampPercent(paceProjection)}%` }}
          />
        )}
      </div>

      <div className="mt-1 flex min-w-0 items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate tabular-nums">
          {item.usedLabel && item.limitLabel
            ? `${item.usedLabel} / ${item.limitLabel}`
            : (item.resetLabel ?? "")}
        </span>
        {item.usedLabel && item.limitLabel && item.resetLabel ? (
          <span className="shrink-0 truncate">{item.resetLabel}</span>
        ) : null}
      </div>
    </>
  )

  return (
    <li data-slot="quota-card-window" data-tone={tone} className="min-w-0">
      {onSelect ? (
        <button
          type="button"
          onClick={() => onSelect(item.id)}
          aria-label={`查看 ${item.label} 的用量明细`}
          className="w-full min-w-0 rounded-md text-left outline-none transition-colors duration-150 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          {body}
        </button>
      ) : (
        body
      )}
    </li>
  )
}

/**
 * 单账户配额卡：把同一账户的多条窗口（5 小时 / 周 / 月）放进一张卡，
 * 用最紧的那条决定整体状态，避免逐条判断谁先耗尽。
 */
export function QuotaCard({
  account,
  windows,
  status,
  warningAt = 70,
  criticalAt = 90,
  pace,
  updatedAtLabel,
  compact = false,
  loading = false,
  actions,
  onWindowSelect,
  className,
  ...props
}: QuotaCardProps) {
  const tightest = React.useMemo(() => {
    let max: number | null = null
    for (const item of windows) {
      if (item.usedPercent === null || !Number.isFinite(item.usedPercent)) continue
      max = max === null ? item.usedPercent : Math.max(max, item.usedPercent)
    }
    return max
  }, [windows])

  const tone = status ?? resolveQuotaStatus(tightest, warningAt, criticalAt)
  const meta = STATUS[tone]
  const empty = !loading && windows.length === 0

  return (
    <section
      {...props}
      data-slot="block-quota-card"
      data-status={tone}
      data-compact={compact || undefined}
      aria-label={`${account.name} 配额`}
      className={cn(
        "@container/quota-card flex w-full min-w-0 flex-col rounded-xl border bg-card text-card-foreground shadow-xs",
        compact ? "gap-2.5 p-3" : "gap-4 p-4",
        className
      )}
    >
      <header className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", meta.dot)} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold text-foreground">{account.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {[account.plan, account.provider].filter(Boolean).join(" · ") || "—"}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
              meta.chip
            )}
          >
            {meta.label}
          </span>
          {actions}
        </div>
      </header>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载配额</span>
          <Skeleton className={compact ? "h-6 w-24" : "h-8 w-28"} />
          {Array.from({ length: compact ? 2 : 3 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : empty ? (
        <div className="rounded-lg border border-dashed border-border">
          <Empty className="py-8">
            <EmptyHeader>
              <EmptyTitle className="text-sm">暂无配额窗口</EmptyTitle>
              <EmptyDescription className="text-xs">该账户还没读取到任何窗口读数。</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          {!compact && tightest !== null ? (
            <div className="flex min-w-0 items-baseline gap-2">
              <span className={cn("text-3xl leading-none font-semibold tracking-tight tabular-nums", meta.text)}>
                <CountUp value={tightest} durationMs={420} format={(next) => `${next.toFixed(1)}%`} />
              </span>
              <span className="truncate text-xs text-muted-foreground">最紧窗口已用</span>
            </div>
          ) : null}

          <ul className="flex min-w-0 flex-col gap-3 @2xl/quota-card:grid @2xl/quota-card:grid-cols-2">
            {windows.map((item) => (
              <QuotaWindowRow
                key={item.id}
                item={item}
                compact={compact}
                warningAt={warningAt}
                criticalAt={criticalAt}
                paceProjection={
                  pace && !compact && Number.isFinite(pace.projectedPercent)
                    ? pace.projectedPercent
                    : null
                }
                onSelect={onWindowSelect}
              />
            ))}
          </ul>

          {pace && !compact && Number.isFinite(pace.projectedPercent) ? (
            <p className="flex min-w-0 items-center gap-1.5 border-t border-border pt-2.5 text-xs text-muted-foreground">
              <span className="shrink-0 font-medium text-foreground tabular-nums">
                Pace {pace.projectedPercent.toFixed(0)}%
              </span>
              <span className="truncate">
                {pace.label ??
                  (pace.projectedPercent >= criticalAt
                    ? "按当前速率会先于重置触顶"
                    : "按当前速率可撑到重置")}
              </span>
              <InfoIcon className="size-3 shrink-0" aria-hidden="true" />
            </p>
          ) : null}
        </>
      )}

      {updatedAtLabel ? (
        <p className="truncate text-xs text-muted-foreground">{updatedAtLabel}</p>
      ) : null}
    </section>
  )
}
