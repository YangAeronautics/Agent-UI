"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/registry/lib/utils"

export type DeltaDirection = "up" | "down" | "flat"

export interface DeltaBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  /**
   * 变化量。unit="percent" 时传小数比例（0.124 = +12.4%）；
   * unit="points" 时直接传点数（-3.2 = -3.2 个百分点）。null 表示缺测。
   */
  value: number | null
  unit?: "percent" | "points"
  /** 语境说明：既跟在角标后显示，也拼进完整句子，如“较上期” */
  context?: string
  decimals?: number
  locale?: string
  /** pill 带圆角底色，plain 纯文字（嵌进密集表格时更安静） */
  variant?: "pill" | "plain"
  size?: "sm" | "md"
  /** 缺测占位，默认破折号 */
  emptyLabel?: string
  /** 数据未到时的骨架态，宽度与最终角标接近以免布局跳动 */
  loading?: boolean
}

const ARROW: Record<DeltaDirection, string> = { up: "↑", down: "↓", flat: "→" }
const SIGN: Record<DeltaDirection, string> = { up: "+", down: "−", flat: "" }
const WORD: Record<DeltaDirection, string> = { up: "上升", down: "下降", flat: "持平" }

/** 小于该量级一律视为持平，避免浮点残差把 0 显示成 ↑ */
const EPSILON = 1e-9

function resolveDirection(value: number | null): DeltaDirection {
  if (value === null || !Number.isFinite(value) || Math.abs(value) < EPSILON) {
    return "flat"
  }
  return value > 0 ? "up" : "down"
}

/**
 * 涨跌角标：只表达方向与幅度，不做好坏判断。
 *
 * 统计场景里“涨”常常是坏消息（错误率、延迟、花费），所以这里刻意不使用
 * success/destructive 配色，只用前景色与箭头形状承载方向；要判断好坏，
 * 交给上层卡片的阈值逻辑，而不是一个通用角标去猜。
 */
export function DeltaBadge({
  value,
  unit = "percent",
  context,
  decimals,
  locale = "en-US",
  variant = "pill",
  size = "sm",
  emptyLabel = "—",
  loading = false,
  className,
  ...props
}: DeltaBadgeProps) {
  const reduceMotion = useReducedMotion()
  const usable = value !== null && Number.isFinite(value)
  const direction = resolveDirection(usable ? value : null)
  const digits = decimals ?? 1
  const scale = unit === "percent" ? 100 : 1

  // 先取绝对值再格式化，方向完全交给箭头与符号，读屏句子另行拼装
  const figure = usable
    ? new Intl.NumberFormat(locale, {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      }).format(Math.abs(value) * scale)
    : ""

  // 视觉角标与读屏句子用同一套中文单位，避免出现英文缩写 pp
  const suffix = unit === "percent" ? "%" : " 个百分点"
  const visible = usable ? `${SIGN[direction]}${figure}${suffix}` : emptyLabel
  const scope = context ?? "较上期"
  const sentence = !usable
    ? `${scope}暂无变化数据`
    : direction === "flat"
      ? `${scope}持平`
      : `${scope}${WORD[direction]} ${figure}${unit === "percent" ? "%" : " 个百分点"}`

  if (loading) {
    return (
      <span
        {...props}
        data-slot="fx-delta-badge"
        data-state="loading"
        role="status"
        aria-live="polite"
        className={cn("inline-flex items-center align-middle", className)}
      >
        <span className="sr-only">{scope}正在加载</span>
        <span
          aria-hidden="true"
          className="inline-block h-5 w-16 animate-pulse rounded-full bg-accent motion-reduce:animate-none"
        />
      </span>
    )
  }

  return (
    <span
      {...props}
      data-slot="fx-delta-badge"
      data-direction={direction}
      data-variant={variant}
      data-empty={!usable}
      role="img"
      aria-label={sentence}
      className={cn(
        "inline-flex min-w-0 items-center gap-1 align-middle",
        variant === "pill" && "rounded-full bg-muted px-1.5 py-0.5",
        direction === "flat" ? "text-muted-foreground" : "text-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex min-w-0 items-center gap-1 font-medium tabular-nums",
          size === "md" ? "text-sm" : "text-xs"
        )}
      >
        <span className="shrink-0">{usable ? ARROW[direction] : null}</span>
        {/* key 变化即重挂载：数值刷新时做一次极短的淡入上浮，而不是整块闪烁 */}
        <motion.span
          key={`${direction}:${visible}`}
          initial={reduceMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
          className="inline-block whitespace-nowrap"
        >
          {visible}
        </motion.span>
        {context ? (
          <span className="truncate text-xs font-normal text-muted-foreground">
            {context}
          </span>
        ) : null}
      </span>
    </span>
  )
}
