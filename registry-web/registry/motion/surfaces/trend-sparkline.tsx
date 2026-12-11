"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/registry/lib/utils"

export type SparklineTone =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "muted"

const TONE_CLASS: Record<SparklineTone, string> = {
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  muted: "text-muted-foreground",
}

export interface TrendSparklineProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** 按时间顺序的数值；null 表示该点缺测，折线在此断开 */
  values: Array<number | null>
  height?: number
  tone?: SparklineTone
  /** 折线下方是否铺一层主题色渐隐面积 */
  fill?: boolean
  /** 是否在最后一个有效点画圆点 */
  showDot?: boolean
  strokeWidth?: number
  /** 首次绘制时是否播放描线动画（prefers-reduced-motion 下自动关闭） */
  animate?: boolean
  formatValue?: (value: number) => string
  /** 无障碍名称；缺省且无 formatValue 时对读屏隐藏 */
  label?: string
}

interface Sample {
  x: number
  y: number
}

interface Geometry {
  segments: Sample[][]
  last: Sample | null
}

const EMPTY: Geometry = { segments: [], last: null }

/**
 * 趋势迷你折线：纯 SVG 自绘，按容器宽度实时测量，不横向拉伸、不失真。
 * 只使用主题语义色（primary/success/warning/destructive/muted）。
 */
export function TrendSparkline({
  values,
  height = 32,
  tone = "primary",
  fill = true,
  showDot = true,
  strokeWidth = 1.5,
  animate = true,
  formatValue,
  label,
  className,
  ...props
}: TrendSparklineProps) {
  const reduceMotion = useReducedMotion()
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

  const geometry = React.useMemo<Geometry>(() => {
    if (width <= 0) return EMPTY

    const numeric: Array<{ index: number; value: number }> = []
    values.forEach((value, index) => {
      if (value !== null && Number.isFinite(value)) {
        numeric.push({ index, value })
      }
    })
    if (numeric.length === 0) return EMPTY

    const pad = strokeWidth / 2 + 1
    const innerHeight = Math.max(1, height - pad * 2)
    const min = Math.min(...numeric.map((point) => point.value))
    const max = Math.max(...numeric.map((point) => point.value))
    const span = max - min || 1
    const step = values.length > 1 ? width / (values.length - 1) : 0

    const place = (value: number, index: number): Sample => ({
      x: values.length > 1 ? index * step : width / 2,
      y: pad + (1 - (value - min) / span) * innerHeight,
    })

    const segments: Sample[][] = []
    let run: Sample[] = []
    let previousIndex = -2

    for (const point of numeric) {
      // 缺测点画断折线：索引不连续就另起一段
      if (run.length > 0 && point.index !== previousIndex + 1) {
        segments.push(run)
        run = []
      }
      run.push(place(point.value, point.index))
      previousIndex = point.index
    }
    if (run.length > 0) segments.push(run)

    return { segments, last: segments.at(-1)?.at(-1) ?? null }
  }, [values, width, height, strokeWidth])

  const linePath = (segment: Sample[]) =>
    segment
      .map((point, index) =>
        index === 0 ? `M${point.x} ${point.y}` : `L${point.x} ${point.y}`
      )
      .join(" ")

  const areaPath = (segment: Sample[]) => {
    const first = segment[0]
    const last = segment.at(-1)
    if (!first || !last) return ""
    return `${linePath(segment)} L${last.x} ${height} L${first.x} ${height} Z`
  }

  const lastValue = (() => {
    for (let index = values.length - 1; index >= 0; index -= 1) {
      const value = values[index]
      if (value !== null && Number.isFinite(value)) return value
    }
    return null
  })()

  const accessibleName =
    label ??
    (formatValue && lastValue !== null ? formatValue(lastValue) : undefined)
  const draw = animate && !reduceMotion
  const empty = geometry.segments.length === 0

  return (
    <div
      {...props}
      ref={boxRef}
      data-slot="fx-trend-sparkline"
      data-tone={tone}
      data-empty={empty}
      role={accessibleName ? "img" : undefined}
      aria-label={accessibleName}
      aria-hidden={accessibleName ? undefined : true}
      className={cn("relative w-full", TONE_CLASS[tone], className)}
      style={{ height }}
    >
      {width > 0 && !empty ? (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block overflow-visible"
          aria-hidden="true"
          focusable="false"
        >
          {fill ? (
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
          ) : null}

          {geometry.segments.map((segment, index) => (
            <g key={index}>
              {fill ? (
                <motion.path
                  d={areaPath(segment)}
                  fill={`url(#${gradientId})`}
                  initial={draw ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  transition={
                    draw ? { duration: 0.45, delay: 0.12 } : { duration: 0 }
                  }
                />
              ) : null}
              <motion.path
                d={linePath(segment)}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                initial={draw ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={
                  draw
                    ? { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0 }
                }
              />
            </g>
          ))}

          {showDot && geometry.last ? (
            <circle
              cx={geometry.last.x}
              cy={geometry.last.y}
              r={2.5}
              fill="currentColor"
              stroke="var(--background)"
              strokeWidth={1.5}
            />
          ) : null}
        </svg>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-1/2 border-b border-dashed border-border"
        />
      )}
    </div>
  )
}
