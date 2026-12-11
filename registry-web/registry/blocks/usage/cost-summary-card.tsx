"use client"

import * as React from "react"
import { ArrowUpRightIcon, InfoIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface CostAmount {
  /** ISO 4217 代码，如 USD / CNY */
  currency: string
  /** null 表示没有可用汇率，显示破折号而不是 0 */
  amount: number | null
}

export interface CostModelShare {
  id: string
  label: string
  amount: number | null
  /** 0–1 的占比；null 表示无法计算 */
  share: number | null
  /** 该项金额的币种；缺省继承卡片主币种，避免多币种卡片把 CNY 印成 $ */
  currency?: string
  /** 该模型只有 token 数、没有定价 */
  unpriced?: boolean
}

export interface CostSummaryCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  label?: string
  description?: string
  /** 第一项是主币种用大字号展示，其余作为副行 */
  amounts: CostAmount[]
  breakdown?: CostModelShare[]
  /** 拆分列表最多显示几行，其余合并为「其他 N 个模型」 */
  breakdownLimit?: number
  breakdownLabel?: string
  onBreakdown?: () => void
  /** 未定价 token 数；大于 0 时提示金额偏低 */
  unpricedTokens?: number | null
  unpricedNote?: string
  loading?: boolean
  actions?: React.ReactNode
}

/** 内部行：把「其他 N 个模型」聚合成一条弱化行，复用同一套渲染 */
type BreakdownRow = CostModelShare & { muted?: boolean }

function ShareRow({
  item,
  fallbackCurrency,
}: {
  item: BreakdownRow
  fallbackCurrency?: string
}) {
  const amount =
    item.amount === null || item.unpriced
      ? null
      : formatKpiValue({
          value: item.amount,
          format: "currency",
          currency: item.currency ?? fallbackCurrency,
        })
  const width = item.share === null ? 0 : Math.min(100, Math.max(0, item.share * 100))

  return (
    <li className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-baseline justify-between gap-2">
        <span className={cn("truncate text-xs", item.muted ? "text-muted-foreground" : "text-foreground")}>
          {item.label}
        </span>
        <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
          {amount ?? <span className="text-muted-foreground">未定价</span>}
        </span>
      </div>
      <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
            item.muted ? "bg-muted-foreground/40" : "bg-primary/70"
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </li>
  )
}

/**
 * 成本汇总卡：主币种大数字 + 多币种并列 + 按模型拆分。
 * 未定价 token 单独提示，避免把「缺价格」误读成「零成本」。
 */
export function CostSummaryCard({
  label = "成本合计",
  description,
  amounts,
  breakdown = [],
  breakdownLimit = 3,
  breakdownLabel = "按模型拆分",
  onBreakdown,
  unpricedTokens,
  unpricedNote,
  loading = false,
  actions,
  className,
  ...props
}: CostSummaryCardProps) {
  const primary = amounts[0]
  const secondary = amounts.slice(1)
  const visible = breakdown.slice(0, Math.max(0, breakdownLimit))
  const rest = breakdown.slice(Math.max(0, breakdownLimit))
  /** 未定价行不能被折成 0：全未定价时整行保持 null，混合时只累加已定价部分 */
  const pricedRest = rest.filter((item) => item.amount !== null && !item.unpriced)
  const restAmount =
    pricedRest.length > 0
      ? pricedRest.reduce((sum, item) => sum + (item.amount ?? 0), 0)
      : null
  const restShare = rest.some((item) => item.share !== null)
    ? rest.reduce((sum, item) => sum + (item.share ?? 0), 0)
    : null
  const restRow: BreakdownRow[] =
    rest.length > 0
      ? [
          {
            id: "__rest",
            label: `其他 ${rest.length} 个模型`,
            amount: restAmount,
            share: restShare,
            currency: pricedRest[0]?.currency ?? primary?.currency,
            unpriced: pricedRest.length === 0,
            muted: true,
          },
        ]
      : []
  const rows = [...visible, ...restRow]
  const unpriced = unpricedTokens !== undefined && unpricedTokens !== null && unpricedTokens > 0

  return (
    <section
      {...props}
      data-slot="block-cost-summary-card"
      aria-label={label}
      className={cn(
        "@container/cost flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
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
          <span className="sr-only">正在加载成本数据</span>
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : !primary ? (
        <Empty className="rounded-lg border border-dashed py-8 md:p-8">
          <EmptyHeader>
            <EmptyTitle>暂无成本数据</EmptyTitle>
            <EmptyDescription>选定时间范围内没有已计价的调用记录。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">
              {primary.amount === null ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <CountUp value={primary.amount} durationMs={420}
                  format={(next) => formatKpiValue({ value: next, format: "currency", currency: primary.currency })} />
              )}
            </span>
            <span className="shrink-0 text-xs font-medium text-muted-foreground">
              {primary.currency}
            </span>
          </div>

          {secondary.length > 0 ? (
            <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-border/70 pt-3">
              {secondary.map((item) => (
                <div key={item.currency} className="flex min-w-0 items-baseline gap-1.5">
                  <dt className="text-xs text-muted-foreground">{item.currency}</dt>
                  <dd className="truncate text-xs font-medium text-foreground tabular-nums">
                    {item.amount === null
                      ? "—"
                      : formatKpiValue({ value: item.amount, format: "currency", currency: item.currency })}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {rows.length > 0 ? (
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground">{breakdownLabel}</p>
              <ul className="flex min-w-0 flex-col gap-2">
                {rows.map((item) => (
                  <ShareRow key={item.id} item={item} fallbackCurrency={primary.currency} />
                ))}
              </ul>
            </div>
          ) : null}

          {unpriced ? (
            <p data-slot="cost-unpriced-notice"
              className="flex items-start gap-1.5 rounded-lg border border-dashed border-warning/40 bg-warning/5 px-2.5 py-2 text-xs text-muted-foreground">
              <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
              <span className="min-w-0">
                {unpricedNote ??
                  `其中 ${formatKpiValue({ value: unpricedTokens, format: "compact" })} tokens 未定价，金额仅统计已计价部分。`}
              </span>
            </p>
          ) : null}

          {onBreakdown ? (
            <div className="flex justify-end">
              <Button size="xs" variant="ghost" onClick={onBreakdown}>
                {breakdownLabel}
                <ArrowUpRightIcon aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
