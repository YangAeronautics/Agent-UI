"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

/** 一段连续读数：[x 为第几天, y 为已用百分比]，重置处断开成新段 */
export type QuotaHistoryPoint = [number, number]

export interface QuotaHistoryChartProps
  extends Omit<React.ComponentProps<"figure">, "children"> {
  segments: QuotaHistoryPoint[][]
  /** 重置发生的横坐标位置（天），画成竖直虚线 */
  resets?: number[]
  /** 周期峰值；缺省从 segments 里自动取最大 */
  peak?: { x: number; y: number } | null
  /** 横轴跨度，默认 30 天 */
  dayCount?: number
  height?: number
  label: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  /** 是否画出 70% / 90% 阈值参考线 */
  showThresholds?: boolean
  /** 重置竖线是否带「重置」小三角标记 */
  showResetMarkers?: boolean
  formatValue?: (value: number) => string
  emptyTitle?: string
  emptyDescription?: string
}

const PAD_TOP = 14
const PAD_BOTTOM = 4
const PAD_X = 2

const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

function defaultFormat(value: number) {
  return `${value.toFixed(0)}%`
}

/**
 * 30 天配额历史：按周期切成多段折线，重置处留白并用竖线标出，
 * 峰值单独描点，这样「什么时候被重置」不会藏在连线里看不出来。
 */
export function QuotaHistoryChart({
  segments,
  resets = [],
  peak,
  dayCount = 30,
  height = 150,
  label,
  description,
  actions,
  loading = false,
  showThresholds = true,
  showResetMarkers = true,
  formatValue = defaultFormat,
  emptyTitle = "暂无历史读数",
  emptyDescription = "账本里还没有这个周期的配额快照。",
  className,
  ...props
}: QuotaHistoryChartProps) {
  const boxRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  const gradientId = `quota-history-${React.useId().replace(/:/g, "")}`

  React.useEffect(() => {
    const node = boxRef.current
    if (!node) return
    if (typeof ResizeObserver === "undefined") {
      setWidth(node.clientWidth)
      return
    }
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setWidth(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const points = React.useMemo(
    () =>
      segments.flat().filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1])),
    [segments]
  )

  const resolvedPeak = React.useMemo(() => {
    if (peak) return peak
    if (points.length === 0) return null
    return points.reduce(
      (best, point) => (point[1] > best.y ? { x: point[0], y: point[1] } : best),
      { x: points[0]![0], y: points[0]![1] }
    )
  }, [peak, points])

  const lastReading = points.length > 0 ? points[points.length - 1]![1] : null
  const empty = !loading && points.length === 0
  const span = Math.max(1, dayCount - 1)

  const innerHeight = Math.max(1, height - PAD_TOP - PAD_BOTTOM)
  const innerWidth = Math.max(1, width - PAD_X * 2)
  const xToPx = (x: number) => PAD_X + (Math.max(0, Math.min(span, x)) / span) * innerWidth
  const yToPx = (y: number) =>
    PAD_TOP + (1 - clampPercent(y) / 100) * innerHeight

  const pathOf = (segment: QuotaHistoryPoint[]) =>
    segment
      .map((point, index) => {
        const px = xToPx(point[0])
        const py = yToPx(point[1])
        return index === 0 ? `M${px} ${py}` : `L${px} ${py}`
      })
      .join(" ")

  const accessibleName = `${label}${lastReading === null ? "" : `，最后读数 ${formatValue(lastReading)}`}${
    resolvedPeak ? `，峰值 ${formatValue(resolvedPeak.y)}` : ""
  }`

  return (
    <figure
      {...props}
      data-slot="block-quota-history-chart"
      aria-label={label}
      className={cn(
        "@container/quota-history flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      <figcaption className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">
            {label}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {description ??
              `最近 ${dayCount} 天配额读数，重置处断开并标注`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {resolvedPeak && !loading ? (
            <span className="hidden items-baseline gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground @sm/quota-history:inline-flex">
              峰值
              <span className="font-semibold text-foreground tabular-nums">
                {formatValue(resolvedPeak.y)}
              </span>
            </span>
          ) : null}
          {actions}
        </div>
      </figcaption>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-2"
        >
          <span className="sr-only">正在加载配额历史</span>
          <Skeleton className="w-full" style={{ height }} />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : empty ? (
        <div className="rounded-lg border border-dashed border-border">
          <Empty className="py-8">
            <EmptyHeader>
              <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
              <EmptyDescription className="text-xs">
                {emptyDescription}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          <div
            ref={boxRef}
            data-slot="quota-history-plot"
            role="img"
            aria-label={accessibleName}
            className="relative w-full text-primary"
            style={{ height }}
          >
            {width > 0 ? (
              <svg
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                className="block overflow-visible"
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* 基础网格：只做背景节拍，不抢读数 */}
                <g className="text-border">
                  {[25, 50, 75].map((line) => (
                    <line
                      key={line}
                      x1={PAD_X}
                      x2={width - PAD_X}
                      y1={yToPx(line)}
                      y2={yToPx(line)}
                      stroke="currentColor"
                      strokeWidth={1}
                    />
                  ))}
                </g>

                {showThresholds ? (
                  <g className="text-muted-foreground">
                    {[70, 90].map((line) => (
                      <g key={line}>
                        <line
                          x1={PAD_X}
                          x2={width - PAD_X}
                          y1={yToPx(line)}
                          y2={yToPx(line)}
                          stroke="currentColor"
                          strokeOpacity={0.5}
                          strokeWidth={1}
                          strokeDasharray="3 4"
                        />
                        <text
                          x={width - PAD_X}
                          y={yToPx(line) - 3}
                          textAnchor="end"
                          fill="currentColor"
                          className="text-xs"
                        >
                          {line}%
                        </text>
                      </g>
                    ))}
                  </g>
                ) : null}

                {resets.length > 0 ? (
                  <g className="text-foreground">
                    {resets.map((resetX, index) => (
                      <g key={`${resetX}-${index}`} opacity={0.35}>
                        <line
                          x1={xToPx(resetX)}
                          x2={xToPx(resetX)}
                          y1={PAD_TOP - 6}
                          y2={height - PAD_BOTTOM}
                          stroke="currentColor"
                          strokeWidth={1}
                          strokeDasharray="2 3"
                        />
                        {showResetMarkers ? (
                          <path
                            d={`M${xToPx(resetX) - 3} ${PAD_TOP - 10} L${xToPx(resetX) + 3} ${PAD_TOP - 10} L${xToPx(resetX)} ${PAD_TOP - 5} Z`}
                            fill="currentColor"
                          />
                        ) : null}
                      </g>
                    ))}
                  </g>
                ) : null}

                {segments.map((segment, index) => {
                  if (segment.length === 0) return null
                  const first = segment[0]!
                  const last = segment[segment.length - 1]!
                  const area = `${pathOf(segment)} L${xToPx(last[0])} ${height - PAD_BOTTOM} L${xToPx(first[0])} ${height - PAD_BOTTOM} Z`
                  return (
                    <g key={index}>
                      <path d={area} fill={`url(#${gradientId})`} stroke="none" />
                      <path
                        d={pathOf(segment)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                      {/* 单点段没有线也没有面积，只能靠一个点证明这一天有读数 */}
                      {segment.length === 1 ? (
                        <circle
                          cx={xToPx(first[0])}
                          cy={yToPx(first[1])}
                          r={2.5}
                          fill="currentColor"
                        />
                      ) : null}
                    </g>
                  )
                })}

                {resolvedPeak ? (
                  <g className="text-primary">
                    <circle
                      cx={xToPx(resolvedPeak.x)}
                      cy={yToPx(resolvedPeak.y)}
                      r={3}
                      fill="currentColor"
                      stroke="var(--background)"
                      strokeWidth={1.5}
                    />
                    <text
                      x={Math.min(Math.max(xToPx(resolvedPeak.x), 18), width - 18)}
                      y={Math.max(10, yToPx(resolvedPeak.y) - 8)}
                      textAnchor="middle"
                      fill="currentColor"
                      className="text-xs font-medium"
                    >
                      {formatValue(resolvedPeak.y)}
                    </text>
                  </g>
                ) : null}
              </svg>
            ) : (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-1/2 border-b border-dashed border-border"
              />
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">{dayCount} 天前</span>
            <span className="truncate">
              {lastReading === null
                ? "读数缺失"
                : `当前 ${formatValue(lastReading)}`}
            </span>
            <span>今天</span>
          </div>

          {resets.length > 0 || resolvedPeak ? (
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {resets.length > 0 ? (
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-3 w-px border-l border-dashed border-foreground/40"
                  />
                  重置 {resets.length} 次
                </li>
              ) : null}
              {resolvedPeak ? (
                <li className="flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-primary"
                  />
                  周期峰值
                </li>
              ) : null}
              {showThresholds ? <li>虚线为 70% / 90% 阈值</li> : null}
            </ul>
          ) : null}
        </>
      )}
    </figure>
  )
}
