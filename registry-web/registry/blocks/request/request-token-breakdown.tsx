import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type TokenSegmentKind = "input" | "output" | "cacheRead" | "cacheWrite"

export interface RequestTokenSegment {
  kind: TokenSegmentKind
  /** 展示名；缺省用内置中文名，便于改写口径（如「缓存命中」） */
  label?: string
  /** null 表示该通道未采集，按缺失处理而不是 0 */
  tokens: number | null
}

export interface RequestTokenBreakdownProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  segments: RequestTokenSegment[]
  label?: string
  /** 紧凑模式只留一条比例条与总量，适合放进表格行或侧栏 */
  compact?: boolean
  loading?: boolean
  actions?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

/** 四段沿用图表色阶：输入居中、缓存读取最浅、缓存写入最深 */
const KIND_COLOR: Record<TokenSegmentKind, string> = {
  input: "var(--chart-2)",
  output: "var(--chart-3)",
  cacheRead: "var(--chart-1)",
  cacheWrite: "var(--chart-4)",
}

const KIND_LABEL: Record<TokenSegmentKind, string> = {
  input: "输入",
  output: "输出",
  cacheRead: "缓存读",
  cacheWrite: "缓存写",
}

const ORDER: TokenSegmentKind[] = ["input", "output", "cacheRead", "cacheWrite"]

const labelOf = (segment: RequestTokenSegment) => segment.label ?? KIND_LABEL[segment.kind]
const formatTokens = (value: number) =>
  formatKpiValue({ value, format: "compact", decimals: 1 })

/**
 * 请求 Token 构成：单条四段比例条 + 明细。
 * 缺测通道不进分母（而不是当 0），占比才不会被缺失数据稀释。
 */
export function RequestTokenBreakdown({
  segments,
  label = "Token 构成",
  compact = false,
  loading = false,
  actions,
  emptyTitle = "暂无 Token 记录",
  emptyDescription = "该请求或时间范围没有可用的 token 计量。",
  className,
  ...props
}: RequestTokenBreakdownProps) {
  // 固定四段顺序：调用方乱序传入也不会让颜色与标签错位
  const ordered = React.useMemo(() => {
    const present = new Map(segments.map((segment) => [segment.kind, segment]))
    return ORDER.map((kind) => present.get(kind)).filter(
      (segment): segment is RequestTokenSegment => Boolean(segment)
    )
  }, [segments])

  const measured = ordered.filter((segment): segment is RequestTokenSegment & { tokens: number } =>
    segment.tokens !== null && Number.isFinite(segment.tokens) && segment.tokens > 0)
  const total = measured.reduce((sum, segment) => sum + segment.tokens, 0)
  const empty = !loading && measured.length === 0
  const ariaSummary = `${label}：${measured
    .map((segment) => `${labelOf(segment)} ${formatTokens(segment.tokens)}`)
    .join("，")}`

  const bar = (
    <div
      role="img"
      aria-label={ariaSummary}
      className={cn("flex w-full overflow-hidden rounded-full bg-muted", compact ? "h-2" : "h-3 gap-px")}
    >
      {measured.map((segment) => (
        <span
          key={segment.kind}
          title={compact ? undefined : `${labelOf(segment)} ${formatTokens(segment.tokens)}`}
          className={cn("h-full transition-[width] duration-300 ease-out first:rounded-l-full last:rounded-r-full motion-reduce:transition-none", !compact && "min-w-px")}
          style={{ width: `${(segment.tokens / total) * 100}%`, backgroundColor: KIND_COLOR[segment.kind] }}
        />
      ))}
    </div>
  )

  if (compact) {
    return (
      <section
        {...props}
        data-slot="block-request-token-breakdown"
        data-compact="true"
        aria-label={label}
        className={cn("@container/tokens flex w-full min-w-0 flex-col gap-1.5", className)}
      >
        <div className="flex min-w-0 items-center justify-between gap-2">
          <span className="truncate text-xs text-muted-foreground">{label}</span>
          <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">
            {loading ? (
              <Skeleton className="h-3 w-12" />
            ) : total > 0 ? (
              formatTokens(total)
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </span>
        </div>
        {loading ? (
          <Skeleton className="h-2 w-full" />
        ) : empty ? (
          <div className="h-2 w-full rounded-full bg-muted" aria-hidden="true" />
        ) : (
          bar
        )}
      </section>
    )
  }

  return (
    <section
      {...props}
      data-slot="block-request-token-breakdown"
      data-compact="false"
      aria-label={label}
      className={cn(
        "@container/tokens flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          <p className="text-xs text-muted-foreground">
            合计{" "}
            <span className="font-medium text-foreground tabular-nums">
              {loading ? "…" : total > 0 ? formatTokens(total) : "—"}
            </span>{" "}
            tokens
          </p>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载 Token 构成</span>
          <Skeleton className="h-3 w-full" />
          <div className="grid grid-cols-2 gap-2 @xl/tokens:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-1">
                <Skeleton className="h-2.5 w-14" />
                <Skeleton className="h-3.5 w-16" />
              </div>
            ))}
          </div>
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {bar}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 @xl/tokens:grid-cols-4">
            {ordered.map((segment) => {
              const share =
                segment.tokens !== null && total > 0
                  ? (segment.tokens / total) * 100
                  : null
              return (
                <div key={segment.kind} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: KIND_COLOR[segment.kind] }}
                    />
                    <span className="truncate text-xs text-muted-foreground">
                      {labelOf(segment)}
                    </span>
                  </dt>
                  <dd className="truncate pl-3.5 text-sm font-medium text-foreground tabular-nums">
                    {segment.tokens === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <>
                        {formatTokens(segment.tokens)}
                        {share !== null ? (
                          <span className="ml-1 text-xs font-normal text-muted-foreground">
                            {formatKpiValue({ value: share, format: "percent", decimals: 1 })}
                          </span>
                        ) : null}
                      </>
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>
      )}
    </section>
  )
}
