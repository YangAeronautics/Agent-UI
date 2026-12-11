import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type SpeedRankSort = "speed" | "ttft"

export interface SpeedRankItem {
  id: string
  model: string
  provider?: string
  /** 首字延迟（毫秒），null 表示缺测，显示为破折号 */
  ttftMs: number | null
  /** 输出速度（tokens/s），null 表示缺测 */
  tokensPerSecond: number | null
  /** 样本数：低于 lowSampleThreshold 时提示数据偏少 */
  samples: number
  emphasis?: boolean
}

export interface AgentSpeedRankProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  items: SpeedRankItem[]
  /** 排序口径：speed 按 tokens/s 降序，ttft 按首字延迟升序 */
  sort?: SpeedRankSort
  /** 低于这个样本数视作数据偏少，默认 20 */
  lowSampleThreshold?: number
  maxItems?: number
  formatSpeed?: (value: number) => string
  formatTtft?: (value: number) => string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonRows?: number
  emptyTitle?: string
  emptyDescription?: string
}

function isNumber(value: number | null): value is number {
  return value !== null && Number.isFinite(value)
}

function formatTtftDefault(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—"
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

function formatSpeedDefault(value: number): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value)
}

function formatSamples(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "—"
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    value
  )
}

/**
 * 模型速度排行：把 TTFT 与 tokens/s 放在同一行对比——速度决定体感，
 * 首字延迟决定「有没有在动」，样本数决定这条数据能不能信。
 */
export function AgentSpeedRank({
  items,
  sort = "speed",
  lowSampleThreshold = 20,
  maxItems = 6,
  formatSpeed = formatSpeedDefault,
  formatTtft = formatTtftDefault,
  label,
  description,
  actions,
  loading = false,
  skeletonRows = 4,
  emptyTitle = "暂无速度数据",
  emptyDescription = "还没有足够的请求样本，或该模型未被调用。",
  className,
  ...props
}: AgentSpeedRankProps) {
  const ranked = [...items]
    .sort((a, b) => {
      if (sort === "ttft") {
        if (!isNumber(a.ttftMs)) return 1
        if (!isNumber(b.ttftMs)) return -1
        return a.ttftMs - b.ttftMs
      }
      if (!isNumber(a.tokensPerSecond)) return 1
      if (!isNumber(b.tokensPerSecond)) return -1
      return b.tokensPerSecond - a.tokensPerSecond
    })
    .slice(0, maxItems)

  const peak = items.reduce((max, item) => {
    const value = isNumber(item.tokensPerSecond) ? item.tokensPerSecond : 0
    return Math.max(max, value)
  }, 0)

  const heading = label || description || actions

  return (
    <section
      {...props}
      data-slot="block-agent-speed-rank"
      aria-label={label}
      className={cn(
        "@container/speed flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? (
              <h3 className="truncate text-sm font-semibold text-foreground">
                {label}
              </h3>
            ) : null}
            {description ? (
              <p className="truncate text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-3"
        >
          <span className="sr-only">正在加载速度排行</span>
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : ranked.length === 0 ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex min-w-0 flex-col">
          <ul className="flex flex-col divide-y divide-border/60">
            {ranked.map((item, index) => {
              const speed = isNumber(item.tokensPerSecond)
                ? item.tokensPerSecond
                : null
              const width =
                speed !== null && peak > 0
                  ? Math.max(2, Math.min(100, (speed / peak) * 100))
                  : 0
              const thin = item.samples < lowSampleThreshold

              return (
                <li
                  key={item.id}
                  data-slot="agent-speed-item"
                  data-rank={index + 1}
                  data-samples={thin ? "low" : "ok"}
                  className="flex min-w-0 flex-col gap-1.5 py-2 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-3.5 shrink-0 text-xs text-muted-foreground tabular-nums">
                      {index + 1}
                    </span>
                    <span
                      className={cn(
                        "truncate text-xs",
                        index === 0 || item.emphasis
                          ? "font-medium text-foreground"
                          : "text-foreground/85"
                      )}
                    >
                      {item.model}
                    </span>
                    {item.provider ? (
                      <span className="hidden shrink-0 rounded-full border px-1.5 text-xs leading-4 text-muted-foreground @md/speed:inline-flex">
                        {item.provider}
                      </span>
                    ) : null}
                    <span className="ml-auto shrink-0 text-xs font-medium text-foreground tabular-nums">
                      {speed === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <>
                          {formatSpeed(speed)}
                          <span className="ml-0.5 text-xs font-normal text-muted-foreground">
                            t/s
                          </span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex min-w-0 items-center gap-2 pl-5">
                    <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                      {width > 0 ? (
                        <span
                          aria-hidden="true"
                          data-slot="agent-speed-bar"
                          className={cn(
                            "block h-full rounded-full",
                            index === 0 || item.emphasis
                              ? "bg-primary"
                              : "bg-primary/45"
                          )}
                          style={{ width: `${width}%` }}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="block h-full w-full border-b border-dashed border-muted-foreground/40"
                        />
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      TTFT {isNumber(item.ttftMs) ? formatTtft(item.ttftMs) : "—"}
                      {" · "}
                      {formatSamples(item.samples)}
                      样本{thin ? "*" : ""}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="mt-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
            按 {sort === "ttft" ? "首字延迟升序" : "输出速度降序"}排列；带 * 的读数
            样本少于 {lowSampleThreshold} 条，波动较大。
          </p>
        </div>
      )}
    </section>
  )
}
