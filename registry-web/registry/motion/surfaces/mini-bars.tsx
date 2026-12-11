"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/registry/lib/utils"

export type MiniBarsTone =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "muted"
  | "info"

const TONE_CLASS: Record<MiniBarsTone, string> = {
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  muted: "text-muted-foreground",
  info: "text-info",
}

const RADIUS_CLASS = {
  none: "rounded-none",
  sm: "rounded-t-sm",
  full: "rounded-t-full",
} as const

export interface MiniBarsProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** 按时间顺序的数值；null 表示该桶缺测，留一条淡淡的空槽保住节奏 */
  values: Array<number | null>
  height?: number
  /** 柱间像素间隙，条形很密时可以收到 1 */
  barGap?: number
  tone?: MiniBarsTone
  /** 柱顶圆角；full 适合胶囊化的小卡片 */
  radius?: keyof typeof RADIUS_CLASS
  /** 最新一根是否描满，其余降透明度，形成“当前值”焦点 */
  emphasizeLast?: boolean
  /** 整组柱过密时跳过柱，只保留空槽（如 120 个数据点的极窄容器） */
  maxBars?: number
  formatValue?: (value: number) => string
  /** 无障碍名称；缺省且无 formatValue 时对读屏隐藏 */
  label?: string
  loading?: boolean
  /** 全为缺测时的说明 */
  emptyLabel?: string
}

const SKELETON_HEIGHTS = [42, 68, 34, 82, 56, 74, 48, 62]

/**
 * 微型条形组：趋势折线的柱状版本，纯 DIV 布局无 SVG。
 *
 * 柱高以 0 为基线按峰值归一，所以“零”永远是零而不是一个矮柱；负值按 0 处理
 * 并在无障碍句子中如实说明，因为这类小图表只服务于“最近在涨还是在跌”。
 */
export function MiniBars({
  values,
  height = 32,
  barGap = 2,
  tone = "primary",
  radius = "sm",
  emphasizeLast = true,
  maxBars,
  formatValue,
  label,
  loading = false,
  emptyLabel = "暂无数据",
  className,
  ...props
}: MiniBarsProps) {
  const reduceMotion = useReducedMotion()

  const visible = React.useMemo(() => {
    if (!maxBars || maxBars < 1 || values.length <= maxBars) return values
    // 超密时按桶合并取均值，保留整体形状而不是粗暴截断尾部
    const bucket = Math.ceil(values.length / maxBars)
    const merged: Array<number | null> = []
    for (let start = 0; start < values.length; start += bucket) {
      const slice = values.slice(start, start + bucket).filter(
        (value): value is number => value !== null && Number.isFinite(value)
      )
      merged.push(
        slice.length > 0 ? slice.reduce((sum, v) => sum + v, 0) / slice.length : null
      )
    }
    return merged
  }, [values, maxBars])

  const numeric = visible.filter(
    (value): value is number => value !== null && Number.isFinite(value)
  )
  const peak = numeric.length > 0 ? Math.max(...numeric.map((v) => Math.max(0, v))) : 0
  const floor = Math.max(peak, 1)
  const hasData = numeric.length > 0
  const lastValue = numeric.length > 0 ? numeric[numeric.length - 1] : null

  const render = (value: number) =>
    formatValue ? formatValue(value) : value.toLocaleString("en-US")

  const accessibleName =
    label ?? (hasData && lastValue !== null ? `最新 ${render(lastValue)}` : undefined)

  if (loading) {
    return (
      <div
        {...props}
        data-slot="fx-mini-bars"
        data-state="loading"
        role="status"
        aria-live="polite"
        className={cn("flex w-full items-end", TONE_CLASS[tone], className)}
        style={{ height, gap: barGap }}
      >
        <span className="sr-only">正在加载迷你柱图</span>
        {SKELETON_HEIGHTS.map((pct, index) => (
          <span
            key={index}
            aria-hidden="true"
            className="min-w-0 flex-1 animate-pulse rounded-t-sm bg-accent motion-reduce:animate-none"
            style={{ height: `${pct}%` }}
          />
        ))}
      </div>
    )
  }

  if (!hasData) {
    return (
      <div
        {...props}
        data-slot="fx-mini-bars"
        data-empty="true"
        role={accessibleName ? "img" : undefined}
        aria-label={accessibleName}
        aria-hidden={accessibleName ? undefined : true}
        className={cn(
          "relative flex w-full items-center justify-center",
          TONE_CLASS[tone],
          className
        )}
        style={{ height }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-1/2 border-b border-dashed border-border"
        />
        <span className="relative bg-card px-1 text-xs text-muted-foreground">
          {emptyLabel}
        </span>
      </div>
    )
  }

  return (
    <div
      {...props}
      data-slot="fx-mini-bars"
      data-tone={tone}
      role={accessibleName ? "img" : undefined}
      aria-label={accessibleName}
      aria-hidden={accessibleName ? undefined : true}
      className={cn("flex w-full items-end", TONE_CLASS[tone], className)}
      style={{ height, gap: barGap }}
    >
      {visible.map((value, index) => {
        if (value === null || !Number.isFinite(value)) {
          return (
            <span
              key={index}
              aria-hidden="true"
              className="min-w-0 flex-1 self-end rounded-full bg-muted"
              style={{ height: 2 }}
            />
          )
        }

        const ratio = Math.max(0, value) / floor
        // 有值就至少给 3% 高度，否则小体量的柱子会被压成看不见的一线
        const pct = value > 0 ? Math.max(3, Math.min(100, ratio * 100)) : 2
        const dim = emphasizeLast && index !== visible.length - 1

        return (
          <motion.span
            key={index}
            aria-hidden="true"
            title={render(value)}
            initial={reduceMotion ? false : { scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: dim ? 0.45 : 1 }}
            transition={{
              duration: reduceMotion ? 0 : 0.42,
              delay: reduceMotion ? 0 : Math.min(index, 12) * 0.02,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn("min-w-0 flex-1 bg-current", RADIUS_CLASS[radius])}
            style={{ height: `${pct}%`, transformOrigin: "bottom" }}
          />
        )
      })}
    </div>
  )
}
