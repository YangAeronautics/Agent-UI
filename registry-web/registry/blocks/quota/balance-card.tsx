"use client"

import * as React from "react"
import { PenLineIcon, RefreshCwIcon, TriangleAlertIcon, WalletIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Skeleton } from "@/registry/ui/skeleton"

export type BalanceSource = "api" | "manual"

export interface BalanceCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  /** 余额来源：api 由供应商接口读取，manual 为用户手填 */
  source: BalanceSource
  /** 当前可用余额；null 表示未读取到 */
  balance: number | null
  currency?: string
  /** 期初余额，用于计算本期倒扣比例；缺省则不画进度 */
  startingBalance?: number | null
  /** 日均消耗，用于估算还能用几天 */
  dailyBurn?: number | null
  /** 直接给出可用天数；优先于 dailyBurn 估算 */
  daysRemaining?: number | null
  /** 低于该金额给出补足提醒 */
  lowThreshold?: number
  /**
   * 余额读取 / 录入时间文案。由调用方格式化好再传入，
   * 避免服务端与客户端时区不一致导致 hydration 抖动。
   */
  updatedLabel?: string
  /** 读数过期时弱化时间并加注记 */
  stale?: boolean
  onRefresh?: () => void
  onEditBalance?: () => void
  loading?: boolean
  locale?: string
  emptyTitle?: string
  emptyDescription?: string
}

/**
 * 余额卡：供应商 API 余额与手填余额共用一套版式。
 * 倒扣进度以「期初余额 → 当前余额」表达，避免把余额当成用量百分比误读。
 */
export function BalanceCard({
  source,
  balance,
  currency = "USD",
  startingBalance = null,
  dailyBurn = null,
  daysRemaining = null,
  lowThreshold,
  updatedLabel,
  stale = false,
  onRefresh,
  onEditBalance,
  loading = false,
  locale = "en-US",
  emptyTitle = "暂无余额数据",
  emptyDescription = "该供应商未提供余额接口，可手动填入当前余额。",
  className,
  ...props
}: BalanceCardProps) {
  /** 余额要精确到分，因此不用紧凑单位，超过十万也照原样展开 */
  const money = (value: number | null) =>
    value === null || !Number.isFinite(value)
      ? "—"
      : new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value)

  const consumed =
    startingBalance !== null && startingBalance > 0 && balance !== null
      ? Math.max(0, startingBalance - balance)
      : null
  const consumedRatio = consumed !== null && startingBalance ? Math.min(1, consumed / startingBalance) : null
  const days =
    daysRemaining ??
    (dailyBurn !== null && dailyBurn > 0 && balance !== null ? Math.floor(balance / dailyBurn) : null)
  const low = balance !== null && lowThreshold !== undefined && balance <= lowThreshold
  const isManual = source === "manual"
  const Icon = isManual ? PenLineIcon : WalletIcon

  return (
    <section
      {...props}
      data-slot="block-balance-card"
      data-source={source}
      data-low={low || undefined}
      aria-label={`${isManual ? "手填余额" : "API 余额"}：${money(balance)}`}
      className={cn(
        "@container/balance flex w-full min-w-0 flex-col gap-3.5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5",
        low && "border-destructive/35",
        className
      )}
    >
      <header className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {isManual ? "手填余额" : "API 余额"}
            </h3>
            <p className="truncate text-xs text-muted-foreground">
              {isManual ? "按用户录入值估算" : "供应商实时读数"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge variant="outline">{isManual ? "手动" : "自动"}</Badge>
          {!isManual && onRefresh ? (
            <Button size="icon-xs" variant="ghost" aria-label="刷新余额" onClick={onRefresh}>
              <RefreshCwIcon />
            </Button>
          ) : null}
        </div>
      </header>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-3">
          <span className="sr-only">正在加载余额</span>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-2 w-full" />
        </div>
      ) : balance === null ? (
        <div className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-dashed border-border px-3 py-6">
          <p className="text-xs font-medium text-foreground">{emptyTitle}</p>
          <p className="text-xs text-muted-foreground">{emptyDescription}</p>
          {onEditBalance ? (
            <Button size="xs" variant="outline" onClick={onEditBalance}>
              手动填写
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="truncate text-3xl leading-none font-semibold tracking-tight text-foreground">
                <CountUp value={balance} decimals={2} durationMs={420} format={money} />
              </p>
              <p className="truncate text-xs text-muted-foreground">可用余额 · {currency}</p>
            </div>
            {onEditBalance ? (
              <Button size="xs" variant="ghost" onClick={onEditBalance}>
                {isManual ? "修改" : "校正"}
              </Button>
            ) : null}
          </div>

          {consumedRatio !== null && consumed !== null ? (
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
                <span className="truncate text-muted-foreground">本期倒扣</span>
                <span className="shrink-0 font-medium text-foreground tabular-nums">
                  {Math.round(consumedRatio * 100)}%
                </span>
              </div>
              <div
                role="img"
                aria-label={`本期已消耗 ${money(consumed)}，占期初余额 ${Math.round(consumedRatio * 100)}%`}
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                    low ? "bg-destructive" : "bg-primary"
                  )}
                  style={{ width: `${Math.max(0, Math.min(100, consumedRatio * 100))}%` }}
                />
              </div>
              <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate tabular-nums">已消耗 {money(consumed)}</span>
                <span className="shrink-0 tabular-nums">期初 {money(startingBalance)}</span>
              </div>
            </div>
          ) : null}

          {low ? (
            <p className="flex min-w-0 items-start gap-1.5 rounded-lg bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
              <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span className="line-clamp-2">
                余额低于 {money(lowThreshold ?? 0)} 提醒线，请及时补足以免请求中断。
              </span>
            </p>
          ) : null}

          <footer className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
            <span className={cn("truncate", stale && "text-warning")}>
              {updatedLabel ?? "更新时间未知"}
              {stale ? " · 读数可能已过期" : ""}
            </span>
            {days !== null ? (
              <span className="shrink-0 tabular-nums">按当前消耗约可用 {days} 天</span>
            ) : null}
          </footer>
        </>
      )}
    </section>
  )
}
