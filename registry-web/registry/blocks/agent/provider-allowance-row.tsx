"use client"

import * as React from "react"
import { RefreshCwIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type AllowanceHealth = "normal" | "warning" | "critical" | "unknown"

export interface AllowanceWindowItem {
  id: string
  /** 窗口名，例如「5 小时」「本周」「本月」 */
  label: string
  /** 0–100；null 表示这一窗口没读到数 */
  usedPercent: number | null
  /** 已用/上限原文，例如 "$4.20 / $18.00" */
  amountLabel?: string
  /** 重置说明，例如「2 小时后重置」 */
  resetLabel?: string | null
}

export interface AllowanceProvider {
  name: string
  /** 套餐或组织名 */
  plan?: string
  /** 字母头像，缺省取名称前两位 */
  initials?: string
}

export interface ProviderAllowanceRowProps extends Omit<React.ComponentProps<"div">, "children"> {
  provider?: AllowanceProvider | null
  windows: AllowanceWindowItem[]
  /** 上次成功读取的时间，调用方负责格式化 */
  lastReadLabel?: string | null
  /** 读数已过期：数值照常展示，但整体降饱和并提示刷新 */
  stale?: boolean
  loading?: boolean
  onRefresh?: () => void
  /** 右侧操作槽；给了就不再渲染内置刷新按钮 */
  actions?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

const HEALTH_LABEL: Record<AllowanceHealth, string> = {
  normal: "额度充足",
  warning: "接近阈值",
  critical: "即将耗尽",
  unknown: "无读数",
}

const HEALTH_CLASS: Record<AllowanceHealth, string> = {
  normal: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  critical: "bg-destructive/10 text-destructive",
  unknown: "bg-muted text-muted-foreground",
}

const BAR_CLASS: Record<AllowanceHealth, string> = {
  normal: "bg-primary",
  warning: "bg-warning",
  critical: "bg-destructive",
  unknown: "bg-muted",
}

/** 阈值与配额卡、账户卡保持同一套 70/90 口径 */
function healthOf(percent: number | null): AllowanceHealth {
  if (percent === null) return "unknown"
  if (percent >= 90) return "critical"
  if (percent >= 70) return "warning"
  return "normal"
}

function worstHealth(windows: AllowanceWindowItem[]): AllowanceHealth {
  const readings = windows
    .map((item) => item.usedPercent)
    .filter((value): value is number => value !== null && Number.isFinite(value))
  return readings.length === 0 ? "unknown" : healthOf(Math.max(...readings))
}

/**
 * 供应商额度行：一个供应商的多条窗口并排成行，右侧固定读取时间。
 * 只展示「已用」这一个口径，剩余量交给消费方算，避免两处口径打架。
 */
export function ProviderAllowanceRow({
  provider,
  windows,
  lastReadLabel,
  stale = false,
  loading = false,
  onRefresh,
  actions,
  emptyTitle = "没有额度数据",
  emptyDescription = "该供应商还没返回窗口读数，稍后刷新或检查 Key 权限。",
  className,
  ...props
}: ProviderAllowanceRowProps) {
  const health = worstHealth(windows)

  return (
    <div
      {...props}
      data-slot="block-provider-allowance-row"
      data-health={health}
      data-stale={stale || undefined}
      className={cn(
        "@container/allowance flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-xs",
        stale && "border-warning/40",
        className
      )}
    >
      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2.5">
          <span className="sr-only">正在读取供应商额度</span>
          <div className="flex items-center gap-2">
            <Skeleton className="size-7 shrink-0" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="ml-auto h-4 w-16" />
          </div>
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-3/4" />
        </div>
      ) : !provider || windows.length === 0 ? (
        <Empty className="gap-2 rounded-lg border-dashed py-6">
          <EmptyHeader>
            <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
            <EmptyDescription className="text-xs">{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid size-7 shrink-0 place-items-center rounded-md border bg-muted text-xs font-semibold text-foreground uppercase"
            >
              {(provider.initials ?? provider.name).trim().slice(0, 2)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium text-foreground">{provider.name}</span>
              {provider.plan ? (
                <span className="truncate text-xs text-muted-foreground">{provider.plan}</span>
              ) : null}
            </div>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium",
                HEALTH_CLASS[health]
              )}
            >
              {HEALTH_LABEL[health]}
            </span>
          </div>

          <ul className="flex flex-col gap-2">
            {windows.map((item) => {
              const percent =
                item.usedPercent === null
                  ? null
                  : Math.min(100, Math.max(0, item.usedPercent))
              const windowHealth = healthOf(percent)

              return (
                <li
                  key={item.id}
                  className="flex min-w-0 flex-col gap-1 @md/allowance:flex-row @md/allowance:items-center @md/allowance:gap-3"
                >
                  <div className="flex min-w-0 items-baseline justify-between gap-2 @md/allowance:w-32 @md/allowance:shrink-0 @md/allowance:flex-col @md/allowance:items-start">
                    <span className="truncate text-xs font-medium text-foreground">{item.label}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {percent === null ? "—" : `${percent.toFixed(1)}%`}
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                          BAR_CLASS[windowHealth]
                        )}
                        style={{ width: `${percent ?? 0}%` }}
                      />
                    </div>
                    <div className="flex min-w-0 items-baseline justify-between gap-2 text-xs text-muted-foreground">
                      <span className="truncate">{item.amountLabel ?? "未提供已用/上限"}</span>
                      <span className="shrink-0 truncate">{item.resetLabel ?? "重置时间未知"}</span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <div className="flex min-w-0 items-center justify-between gap-2 border-t pt-2">
            <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn("size-1.5 shrink-0 rounded-full", stale ? "bg-warning" : "bg-success")}
              />
              <span className="truncate">
                {lastReadLabel ? `读取于 ${lastReadLabel}` : "尚未读取过额度"}
                {stale ? " · 读数可能已过期" : ""}
              </span>
            </p>
            {actions ??
              (onRefresh ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={onRefresh}
                  aria-label={`刷新 ${provider.name} 额度`}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  刷新
                </Button>
              ) : null)}
          </div>
        </>
      )}
    </div>
  )
}
