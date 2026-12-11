"use client"

import * as React from "react"
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Empty } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type PlanRecommendationAction = "upgrade" | "downgrade" | "keep"

export interface PlanRecommendation {
  action: PlanRecommendationAction
  /** 建议标题，如「升级到 Max 档」 */
  title: string
  /** 依据说明，如「近 3 个周期回本均在 8× 以上」 */
  detail?: string
  /** 建议的目标档位，显示为徽标 */
  targetPlan?: string
}

export interface PlanValueCardProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  planName: string
  /** 档位月价；null 表示未订阅或价格未知 */
  monthlyPrice: number | null
  currency?: string
  /** 本周期按厂商列表价折算的 API 等价价值 */
  apiValue: number | null
  /** 计费周期标签，如「11 月账单周期」 */
  periodLabel?: string
  /** 显式指定回本倍数；缺省由 apiValue ÷ monthlyPrice 推导 */
  returnMultiple?: number | null
  /** 只覆盖部分调用时倍数只能保证下界，界面显示 ≥ */
  returnIsLowerBound?: boolean
  recommendation?: PlanRecommendation | null
  onRecommendationAction?: (action: PlanRecommendationAction) => void
  loading?: boolean
  locale?: string
}

type ReturnTone = "primary" | "warning" | "destructive" | "muted"

const RETURN_FILL: Record<ReturnTone, string> = {
  primary: "bg-primary",
  warning: "bg-warning",
  destructive: "bg-destructive",
  muted: "bg-muted-foreground/40",
}

/** 进度条按 2.5× 满格，1× 回本线落在 40%，便于一眼判断是否回本 */
const RETURN_SCALE = 2.5

type Meta = { label: string; Icon: typeof ArrowUpRightIcon; text: string }

const RECOMMENDATION_META: Record<PlanRecommendationAction, Meta> = {
  upgrade: { label: "建议升级", Icon: ArrowUpRightIcon, text: "text-primary" },
  downgrade: { label: "建议降级", Icon: ArrowDownRightIcon, text: "text-warning" },
  keep: { label: "维持现状", Icon: MinusIcon, text: "text-muted-foreground" },
}

/**
 * 计划价值卡：把「订阅花了多少钱」与「按列表价本该花多少钱」放在同一屏，
 * 用回本倍数回答「这个档位值不值」。倍数属估算，覆盖不完整时降级为下界。
 */
export function PlanValueCard({
  planName,
  monthlyPrice,
  currency = "USD",
  apiValue,
  periodLabel,
  returnMultiple,
  returnIsLowerBound = false,
  recommendation = null,
  onRecommendationAction,
  loading = false,
  locale = "en-US",
  className,
  ...props
}: PlanValueCardProps) {
  const derived =
    monthlyPrice !== null && monthlyPrice > 0 && apiValue !== null ? apiValue / monthlyPrice : null
  const multiple = returnMultiple ?? derived
  const tone: ReturnTone =
    multiple === null ? "muted" : multiple >= 1 ? "primary" : multiple >= 0.7 ? "warning" : "destructive"
  /** 回本倍数可能为负（赠送额度未计入），条形宽度必须双向夹紧，否则负宽会让条形消失 */
  const percent =
    multiple === null ? 0 : Math.max(0, Math.min(100, (multiple / RETURN_SCALE) * 100))

  const money = (value: number | null) => formatKpiValue({ value, format: "currency", currency, locale })
  const numberFormat = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const figure = multiple === null ? null : numberFormat.format(multiple)
  const spoken = figure ? `${returnIsLowerBound ? "不低于 " : ""}${figure} 倍` : "待计算"
  const meta = recommendation ? RECOMMENDATION_META[recommendation.action] : null

  return (
    <section
      {...props}
      data-slot="block-plan-value-card"
      data-tone={tone}
      data-lower-bound={returnIsLowerBound || undefined}
      aria-label={`计划价值：${planName}`}
      className={cn(
        "@container/plan-value flex w-full min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5",
        className
      )}
    >
      <header className="flex min-w-0 items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-xs font-medium text-muted-foreground">计划价值</p>
          <h3 className="truncate text-sm font-semibold text-foreground">{planName}</h3>
          {periodLabel ? <p className="truncate text-xs text-muted-foreground">{periodLabel}</p> : null}
        </div>
        <Badge variant="outline">月付档位</Badge>
      </header>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-3">
          <span className="sr-only">正在加载计划价值</span>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-2 w-full" />
        </div>
      ) : multiple === null && monthlyPrice === null && apiValue === null ? (
        <Empty className="rounded-lg border border-dashed px-3 py-6 text-xs">
          暂无计划数据：填入订阅档位与 API 价值后即可计算回本倍数。
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xs text-muted-foreground">订阅回本倍数</p>
            <div className="flex min-w-0 items-baseline gap-1">
              {returnIsLowerBound && figure ? (
                <span aria-hidden="true" className="shrink-0 text-2xl leading-none text-muted-foreground">
                  ≥
                </span>
              ) : null}
              <span className="truncate text-4xl leading-none font-semibold tracking-tight text-foreground">
                {multiple === null ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <CountUp value={multiple} decimals={1} durationMs={420} suffix="×" />
                )}
              </span>
              <span className="sr-only">{spoken}</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              API 等价价值 ÷ 档位月价{returnIsLowerBound ? "（覆盖不完整，仅保证下界）" : ""}
            </p>
          </div>

          <div
            role="img"
            aria-label={`回本进度：${spoken}，满格 ${RETURN_SCALE} 倍`}
            className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                RETURN_FILL[tone]
              )}
              style={{ width: `${percent}%` }}
            />
            <span aria-hidden="true" className="absolute inset-y-0 left-[40%] w-px bg-border" />
          </div>

          <dl className="grid min-w-0 grid-cols-1 gap-2 @sm/plan-value:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
              <dt className="truncate text-xs text-muted-foreground">档位月价</dt>
              <dd className="truncate text-sm font-semibold tabular-nums">
                {monthlyPrice === null ? "—" : money(monthlyPrice)}
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
              <dt className="truncate text-xs text-muted-foreground">API 等价价值</dt>
              <dd className="truncate text-sm font-semibold tabular-nums">
                {apiValue === null ? "—" : money(apiValue)}
              </dd>
            </div>
          </dl>

          {recommendation && meta ? (
            <footer className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2.5">
              <div className="flex min-w-0 items-start gap-2">
                <meta.Icon
                  aria-hidden="true"
                  className={cn("mt-0.5 size-4 shrink-0", meta.text)}
                />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-foreground">
                    <span className="truncate">{recommendation.title}</span>
                    {recommendation.targetPlan ? (
                      <Badge variant="secondary">{recommendation.targetPlan}</Badge>
                    ) : null}
                  </p>
                  {recommendation.detail ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{recommendation.detail}</p>
                  ) : null}
                </div>
              </div>
              {onRecommendationAction ? (
                <Button size="xs" variant="outline" onClick={() => onRecommendationAction(recommendation.action)}>
                  {meta.label}
                </Button>
              ) : null}
            </footer>
          ) : null}
        </>
      )}
    </section>
  )
}
