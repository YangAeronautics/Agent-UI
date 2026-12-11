"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface ContextWindowChartProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** 每轮结束时的上下文占用 token；null 表示缺测，折线在此断开 */
  samples: Array<number | null>
  /** 模型上下文窗口（token），虚线即画在这里 */
  windowTokens: number
  /** 发生压缩的轮次下标（压缩发生在该轮结束时） */
  compactions?: number[]
  /** 警戒线占窗口比例（0–1），默认 0.8；传 null 关闭 */
  warningRatio?: number | null
  height?: number
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  /** 数值格式，默认紧凑计数 */
  formatValue?: (value: number) => string
}

interface Point {
  x: number
  y: number
  value: number
}

const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const defaultFormat = (value: number) => COMPACT.format(value)

/**
 * 上下文窗口填充折线：实线看「用了多少」，虚线看「天花板」。
 * 压缩点必须单独标出 —— 折线在那里自然落回低位，只读折线会误以为数据丢了。
 */
export function ContextWindowChart({
  samples,
  windowTokens,
  compactions,
  warningRatio = 0.8,
  height = 168,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无上下文记录",
  emptyDescription = "该会话没有留下逐轮上下文读数，无法判断窗口占用趋势。",
  formatValue = defaultFormat,
  className,
  ...props
}: ContextWindowChartProps) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const gradientId = React.useId().replace(/:/g, "")

  React.useEffect(() => {
    const node = boxRef.current
    if (!node) return
    if (typeof ResizeObserver === "undefined") {
      setWidth(node.clientWidth)
      return
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const model = React.useMemo(() => {
    const pad = 12
    const innerHeight = Math.max(1, height - pad * 2)
    const numeric = samples.filter((v): v is number => v !== null && Number.isFinite(v))
    const yMax = Math.max(1, windowTokens, ...numeric) * 1.08
    const yOf = (value: number) => pad + (1 - value / yMax) * innerHeight
    const xOf = (index: number) =>
      samples.length > 1 ? (index / (samples.length - 1)) * width : width / 2

    const segments: Point[][] = []
    let run: Point[] = []
    let previous = -2
    samples.forEach((value, index) => {
      if (value === null || !Number.isFinite(value)) return
      if (run.length > 0 && index !== previous + 1) {
        segments.push(run)
        run = []
      }
      run.push({ x: xOf(index), y: yOf(value), value })
      previous = index
    })
    if (run.length > 0) segments.push(run)

    return {
      segments,
      pad,
      last: segments.at(-1)?.at(-1) ?? null,
      windowY: yOf(windowTokens),
      warningY: warningRatio === null ? null : yOf(windowTokens * warningRatio),
    }
  }, [samples, width, height, windowTokens, warningRatio])

  const lineOf = (points: Point[]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")

  const areaOf = (points: Point[]) => {
    const first = points[0]
    const last = points.at(-1)
    if (!first || !last) return ""
    return `${lineOf(points)} L${last.x} ${height - model.pad} L${first.x} ${height - model.pad} Z`
  }

  const latestShare =
    model.last !== null && windowTokens > 0
      ? Math.round((model.last.value / windowTokens) * 100)
      : null
  const inside = (compactions ?? []).filter((index) => index >= 0 && index < samples.length)
  const heading = label || description || actions
  const xOf = (index: number) =>
    samples.length > 1 ? (index / (samples.length - 1)) * width : width / 2

  return (
    <div
      {...props}
      data-slot="block-context-window-chart"
      className={cn("@container/ctx flex w-full min-w-0 flex-col gap-3", className)}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            {latestShare !== null ? (
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                当前 <span className="font-medium text-foreground">{latestShare}%</span>
                <span className="mx-1">/</span>
                {formatValue(windowTokens)}
              </span>
            ) : null}
            {actions}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-2">
          <span className="sr-only">正在加载上下文窗口图</span>
          <Skeleton className="w-full" style={{ height }} />
          <Skeleton className="h-2 w-40" />
        </div>
      ) : model.segments.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div
            ref={boxRef}
            role="img"
            aria-label={`上下文窗口填充：当前 ${latestShare ?? "—"}%，窗口上限 ${formatValue(windowTokens)}${
              inside.length > 0 ? `，发生 ${inside.length} 次压缩` : ""
            }`}
            className="relative w-full"
            style={{ height }}
          >
            {width > 0 ? (
              <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block overflow-visible" aria-hidden="true" focusable="false">
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {model.segments.map((segment, index) => (
                  <g key={index}>
                    <path d={areaOf(segment)} fill={`url(#${gradientId})`} stroke="none" />
                    <path d={lineOf(segment)} fill="none" stroke="var(--chart-1)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                  </g>
                ))}

                {/* 窗口上限是模型硬边界，压在最上层 */}
                <line x1={0} x2={width} y1={model.windowY} y2={model.windowY} stroke="currentColor" strokeWidth={1} strokeDasharray="4 4" className="text-muted-foreground/70" />
                <text x={width - 2} y={Math.max(9, model.windowY - 4)} textAnchor="end" fontSize={10} fill="currentColor" className="text-muted-foreground/80">窗口 {formatValue(windowTokens)}</text>

                {model.warningY !== null && model.warningY > model.pad ? <line x1={0} x2={width} y1={model.warningY} y2={model.warningY} stroke="currentColor" strokeWidth={1} strokeDasharray="2 4" className="text-warning/60" /> : null}

                {inside.map((index) => (
                  <g key={`compaction-${index}`} className="text-warning"><line x1={xOf(index)} x2={xOf(index)} y1={model.pad} y2={height - model.pad} stroke="currentColor" strokeWidth={1} strokeDasharray="3 3" className="text-warning/55" /><circle cx={xOf(index)} cy={height - model.pad} r={2} fill="currentColor" /></g>
                ))}

                {model.last ? <circle cx={model.last.x} cy={model.last.y} r={3} fill="var(--chart-1)" stroke="var(--background)" strokeWidth={1.5} /> : null}
              </svg>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <li className="flex items-center gap-1"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ backgroundColor: "var(--chart-1)" }} />上下文占用</li>
              <li className="flex items-center gap-1"><span aria-hidden="true" className="w-4 border-t border-dashed border-muted-foreground/70" />窗口上限</li>
              <li className="flex items-center gap-1"><span aria-hidden="true" className="h-2.5 border-l border-dashed border-warning" />压缩 {inside.length > 0 ? `×${inside.length}` : "—"}</li>
            </ul>
            <p className="shrink-0 tabular-nums">共 {samples.length} 轮读数</p>
          </div>
        </>
      )}
    </div>
  )
}
