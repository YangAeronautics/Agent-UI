"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface TokenUsageLayer {
  /** 与 bucket.values 的键对应，如 "cacheRead" 或模型 id */
  key: string
  label: string
  /** 缺省按顺序取 var(--chart-n)，只允许主题令牌 */
  color?: string
}

export interface TokenUsageBucket {
  /** x 轴刻度，如 "12-01"；窄容器自动抽稀 */
  label: string
  /** 悬停/读屏用的完整时间描述 */
  caption?: string
  /** 缺失或非有限值按 0 处理，不给柱子留洞 */
  values: Record<string, number | null | undefined>
}

export interface TokenUsageChartProps extends Omit<React.ComponentProps<"section">, "children"> {
  buckets: TokenUsageBucket[]
  layers?: TokenUsageLayer[]
  /** bar = 留缝圆角柱；area = 无缝阶梯面积 */
  mode?: "bar" | "area"
  /** 图例与悬停读数共用一行；关掉只留合计 */
  legend?: boolean
  height?: number
  formatValue?: (value: number) => string
  unitLabel?: string
  label?: string; description?: string
  actions?: React.ReactNode; loading?: boolean
  emptyTitle?: string; emptyDescription?: string
}

/** 缓存命中在最底层、推理在最上层：阅读时“新增代价”自下而上递增 */
export const DEFAULT_TOKEN_LAYERS: TokenUsageLayer[] = [
  { key: "cacheRead", label: "缓存读" },
  { key: "cacheWrite", label: "缓存写" },
  { key: "input", label: "输入" },
  { key: "output", label: "输出" },
  { key: "reasoning", label: "推理" },
]

const PAD = { top: 10, right: 6, bottom: 20, left: 42 }
const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)
const positive = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0

/** 把最大值抬到 1/2/5×10ⁿ，避免刻度出现 13.7K 这类读不出的数 */
function niceCeil(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
  const base = 10 ** Math.floor(Math.log10(value))
  const scaled = value / base
  return (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * base
}

/**
 * Token 用量堆叠图：纯 SVG 自绘，按容器宽度实时测量。
 * 柱与阶梯面积共用一份累计数组，5 类 token 与分模型口径都只走 chart-1..5 取色。
 */
export function TokenUsageChart({
  buckets, layers, mode = "bar", legend = true, height = 180, formatValue, unitLabel = "tokens",
  label, description, actions, loading = false, emptyTitle = "暂无用量数据",
  emptyDescription = "换一个时间范围，或等采集器完成第一轮读取。", className, ...props
}: TokenUsageChartProps) {
  const format = formatValue ?? compact
  const boxRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const [active, setActive] = React.useState<number | null>(null)

  React.useEffect(() => {
    const node = boxRef.current
    if (!node) return
    if (typeof ResizeObserver === "undefined") return setWidth(node.clientWidth)
    const observer = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const geometry = React.useMemo(() => {
    if (width <= 0) return null
    const series = (layers ?? DEFAULT_TOKEN_LAYERS).map((layer, index) => ({
      ...layer,
      // 第 6 层起重复色相会与第 1 层混淆：减淡取色后仍属同一令牌体系，但可区分
      color:
        layer.color ??
        (index < 5
          ? `var(--chart-${index + 1})`
          : `color-mix(in oklab, var(--chart-${(index % 5) + 1}) 55%, var(--muted))`),
    }))
    const matrix = buckets.map((bucket) => series.map((layer) => positive(bucket.values[layer.key])))
    // 逐层累加一次：柱高与阶梯面积的上沿都从这里取，避免两套几何各算一遍
    const cums = matrix.map((row) => row.map((_, index) => row.slice(0, index + 1).reduce((s, v) => s + v, 0)))
    const totals = cums.map((row) => row.at(-1) ?? 0)
    const plotHeight = Math.max(1, height - PAD.top - PAD.bottom)
    const plotWidth = Math.max(1, width - PAD.left - PAD.right)
    const slot = plotWidth / Math.max(1, buckets.length)
    return {
      series, matrix, cums, totals, slot, plotHeight,
      max: niceCeil(Math.max(0, ...totals)),
      // 柱宽不得超过槽宽：此前的 2px 下限在槽宽 < 2px（>160 桶）时会让相邻柱互相覆盖
      barWidth: mode === "area" ? slot + 0.5 : Math.min(38, Math.max(0.5, slot * 0.62)),
      stride: Math.max(1, Math.ceil(buckets.length / Math.max(2, Math.floor(plotWidth / 58)))),
    }
  }, [buckets, layers, width, height, mode])

  const grandTotal = geometry?.totals.reduce((sum, value) => sum + value, 0) ?? 0
  const baseline = PAD.top + (geometry?.plotHeight ?? 1)
  const toY = (value: number) => baseline - (value / (geometry?.max ?? 1)) * (geometry?.plotHeight ?? 1)
  const cumAt = (column: number, index: number) => (index < 0 ? 0 : (geometry?.cums[column]?.[index] ?? 0))
  const detail = geometry && active !== null
    ? {
        title: buckets[active]?.caption ?? buckets[active]?.label ?? "",
        total: geometry.totals[active] ?? 0,
        rows: geometry.series.map((layer, index) => ({ layer, value: geometry.matrix[active]?.[index] ?? 0 }))
          .filter((entry) => entry.value > 0),
      }
    : null
  // 一行兼作图例与读数：空闲时列名字，悬停时换数值，不多占一条带
  const chips: Array<{ layer: TokenUsageLayer; value: number | null }> =
    detail?.rows ?? (legend ? (geometry?.series ?? []).map((layer) => ({ layer, value: null })) : [])

  return (
    <section {...props} data-slot="block-token-usage-chart" data-mode={mode} aria-label={label}
      className={cn("@container/usage-chart flex w-full min-w-0 flex-col gap-3", className)}>
      {label || description || actions ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-busy="true" aria-label="正在加载用量图表" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="w-full" style={{ height }} />
          <Skeleton className="h-3 w-40" />
        </div>
      ) : buckets.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader><EmptyTitle>{emptyTitle}</EmptyTitle><EmptyDescription>{emptyDescription}</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <>
          <div ref={boxRef} className="relative w-full" onMouseLeave={() => setActive(null)}>
            {geometry ? (
              <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" focusable="false"
                className="block overflow-visible"
                aria-label={`${label ?? "Token 用量"}：${buckets.length} 个时间桶，合计 ${format(grandTotal)} ${unitLabel}`}>
                {[0, 0.5, 1].map((ratio) => (
                  <g key={ratio}>
                    <line x1={PAD.left} x2={width - PAD.right} y1={toY(geometry.max * ratio)} y2={toY(geometry.max * ratio)}
                      stroke="var(--border)" strokeWidth={1} strokeDasharray={ratio === 0 ? undefined : "2 4"} />
                    <text x={PAD.left - 8} y={toY(geometry.max * ratio) + 3.5} textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">{format(geometry.max * ratio)}</text>
                  </g>
                ))}

                {active !== null ? (
                  <rect x={PAD.left + geometry.slot * active} y={PAD.top} width={geometry.slot}
                    height={geometry.plotHeight} fill="var(--muted)" opacity={0.55} />
                ) : null}

                {buckets.map((_, column) => (
                  <g key={column}>
                    {geometry.matrix[column]?.map((value, index) => {
                      if (value <= 0) return null
                      const after = toY(cumAt(column, index))
                      return (
                        <rect key={geometry.series[index]?.key ?? index}
                          x={PAD.left + geometry.slot * column + (geometry.slot - geometry.barWidth) / 2}
                          y={after} width={geometry.barWidth} height={Math.max(0.8, toY(cumAt(column, index - 1)) - after)}
                          rx={mode === "area" ? 0 : 1.5} fill={geometry.series[index]?.color}
                          opacity={active === null || active === column ? 1 : 0.45}
                          className="transition-opacity duration-150 motion-reduce:transition-none" />
                      )
                    })}
                  </g>
                ))}

                {buckets.map((bucket, index) =>
                  index % geometry.stride === 0 ? (
                    <text key={`${bucket.label}-${index}`} x={PAD.left + geometry.slot * index + geometry.slot / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-xs tabular-nums">{bucket.label}</text>
                  ) : null
                )}

                {buckets.map((bucket, index) => (
                  <rect key={`hit-${index}`} x={PAD.left + geometry.slot * index} y={PAD.top} width={geometry.slot}
                    height={geometry.plotHeight} fill="transparent" tabIndex={0} role="img" className="outline-none"
                    aria-label={`${bucket.caption ?? bucket.label}：${format(geometry.totals[index] ?? 0)} ${unitLabel}`}
                    onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} />
                ))}
              </svg>
            ) : (
              <div className="w-full" style={{ height }} aria-hidden="true" />
            )}
          </div>

          <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-muted/40 px-3 py-1.5 text-xs">
            <span className="truncate font-medium text-foreground tabular-nums">{detail ? detail.title : `共 ${buckets.length} 个时间桶`}</span>
            {chips.map((entry) => (
              <span key={entry.layer.key} className="flex items-center gap-1 text-muted-foreground">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-xs" style={{ background: entry.layer.color }} />
                <span className="truncate">{entry.layer.label}{entry.value === null ? null : <span className="ml-1 text-foreground tabular-nums">{format(entry.value)}</span>}</span>
              </span>
            ))}
            <span className="ml-auto shrink-0 text-muted-foreground">
              合计 <span className="font-medium text-foreground tabular-nums">{format(detail ? detail.total : grandTotal)}</span>
              {detail ? null : ` ${unitLabel}`}
            </span>
          </div>
        </>
      )}
    </section>
  )
}
