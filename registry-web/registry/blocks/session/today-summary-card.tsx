"use client"

import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"
import { CountUp } from "@/registry/motion/text/count-up"

export interface TodaySummarySession {
  id: string
  title: string
  /** 当日该会话消耗的 tokens */
  tokens: number
  cost?: number | null
}

export interface TodaySummaryCardProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** 已格式化的当天标签，如「12 月 11 日 · 周四」 */
  dateLabel: string
  tokens: number | null
  cost: number | null
  currency?: string
  sessionCount?: number | null
  /** 当日会话，顺序不限；组件内部按 tokens 降序取前 N */
  sessions: TodaySummarySession[]
  topCount?: number
  loading?: boolean
  emptyDescription?: string
  onSelectSession?: (id: string) => void
}

function RankRow({
  rank,
  session,
  share,
  currency,
  onSelect,
}: {
  rank: number
  session: TodaySummarySession
  share: number
  currency: string
  onSelect?: (id: string) => void
}) {
  const interactive = typeof onSelect === "function"

  return (
    <li
      data-slot="block-today-summary-rank"
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onSelect?.(session.id) : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key !== "Enter" && event.key !== " ") return
              event.preventDefault()
              onSelect?.(session.id)
            }
          : undefined
      }
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-md px-1.5 py-1",
        interactive && "cursor-pointer hover:bg-accent/40"
      )}
    >
      <div className="flex min-w-0 items-baseline gap-2">
        <span
          className={cn(
            "w-3 shrink-0 text-xs tabular-nums",
            rank === 1 ? "font-semibold text-foreground" : "text-muted-foreground"
          )}
        >
          {rank}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-foreground">{session.title}</span>
        <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
          {formatKpiValue({ value: session.tokens, format: "compact", decimals: 1 })}
        </span>
        <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          {typeof session.cost === "number"
            ? formatKpiValue({ value: session.cost, format: "currency", currency, decimals: 2 })
            : "—"}
        </span>
      </div>
      <div className="ml-5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn("h-full rounded-full", rank === 1 ? "bg-primary" : "bg-primary/55")}
          style={{ width: `${Math.max(2, Math.min(100, share))}%` }}
        />
      </div>
    </li>
  )
}

/**
 * 今日汇总卡：总量 + Top 会话排行 + 其余合计。
 * 排行条按「会话 tokens ÷ 当日总量」画，尾部会话合并成一行，
 * 让卡片在窄栏里也能一屏读完。
 */
export function TodaySummaryCard({
  dateLabel,
  tokens,
  cost,
  currency = "USD",
  sessionCount,
  sessions,
  topCount = 5,
  loading = false,
  emptyDescription = "今天还没有产生会话记录。",
  onSelectSession,
  className,
  ...props
}: TodaySummaryCardProps) {
  const ranked = React.useMemo(() => [...sessions].sort((a, b) => b.tokens - a.tokens), [sessions])
  const top = ranked.slice(0, topCount)
  const rest = ranked.slice(topCount)
  const total = tokens ?? ranked.reduce((sum, item) => sum + item.tokens, 0)
  const restTokens = rest.reduce((sum, item) => sum + item.tokens, 0)
  const restCost = rest.reduce((sum, item) => sum + (item.cost ?? 0), 0)

  return (
    <Card
      {...props}
      data-slot="block-today-summary-card"
      aria-label={`今日汇总 ${dateLabel}`}
      className={cn("@container/today w-full min-w-0 gap-3 py-4", className)}
    >
      <CardHeader className="gap-1 px-4">
        <CardTitle className="text-sm">今日用量</CardTitle>
        <CardDescription className="text-xs">{dateLabel}</CardDescription>
      </CardHeader>

      <CardContent className="px-4">
        {loading ? (
          <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
            <span className="sr-only">正在加载今日汇总</span>
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3 w-24" />
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-6 w-full" />
            ))}
          </div>
        ) : ranked.length === 0 ? (
          <Empty className="border-0 px-0 py-6">
            <EmptyHeader>
              <EmptyTitle className="text-sm">今日暂无会话</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 @md/today:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)] @md/today:gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-2xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
                {tokens === null ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <CountUp
                    value={tokens}
                    durationMs={420}
                    format={(next) => formatKpiValue({ value: next, format: "compact", decimals: 2 })}
                  />
                )}
              </span>
              <span className="text-xs text-muted-foreground">tokens</span>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  <span className="font-medium text-foreground">
                    {cost === null
                      ? "—"
                      : formatKpiValue({ value: cost, format: "currency", currency })}
                  </span>{" "}
                  成本
                </span>
                <span className="tabular-nums">
                  <span className="font-medium text-foreground">
                    {sessionCount === null || sessionCount === undefined ? "—" : sessionCount}
                  </span>{" "}
                  个会话
                </span>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">会话排行</span>
                <span className="text-xs text-muted-foreground">按 tokens</span>
              </div>
              <ol className="flex min-w-0 flex-col gap-0.5">
                {top.map((session, index) => (
                  <RankRow
                    key={session.id}
                    rank={index + 1}
                    session={session}
                    share={total > 0 ? (session.tokens / total) * 100 : 0}
                    currency={currency}
                    onSelect={onSelectSession}
                  />
                ))}
              </ol>
              {rest.length > 0 ? (
                <div className="flex min-w-0 items-center justify-between gap-2 border-t border-border/60 pt-1.5 text-xs text-muted-foreground">
                  <span className="truncate">其余 {rest.length} 个会话</span>
                  <span className="shrink-0 tabular-nums">
                    {formatKpiValue({ value: restTokens, format: "compact", decimals: 1 })}
                    {" · "}
                    {formatKpiValue({ value: restCost, format: "currency", currency })}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
