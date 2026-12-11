"use client"

import * as React from "react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

export interface CountUpProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  value: number
  /** 首次挂载时的起始值；之后的变化从当前显示值继续滚动 */
  from?: number
  /** 动画时长（毫秒），遵循 Agent/Dashboard 动效预算默认 350ms */
  durationMs?: number
  decimals?: number
  prefix?: string
  suffix?: string
  /** 完全接管数字格式（如 1.2M、$42.60、3.4×）；提供时忽略 decimals/prefix/suffix */
  format?: (value: number) => string
}

export function CountUp({
  value,
  from = 0,
  durationMs = 350,
  decimals = 0,
  prefix = "",
  suffix = "",
  format,
  className,
  ref: forwardedRef,
  ...props
}: CountUpProps) {
  const { ref, shouldAnimate } = useMotionConfig<HTMLSpanElement>(forwardedRef)
  const [display, setDisplay] = React.useState<number>(
    shouldAnimate ? from : value
  )
  /** 上一次真正画出的数值：数值更新时从这里继续，而不是跳回 from */
  const shownRef = React.useRef(display)
  const formatRef = React.useRef(format)
  formatRef.current = format

  React.useEffect(() => {
    if (!shouldAnimate || !Number.isFinite(value)) {
      shownRef.current = value
      setDisplay(value)
      return
    }

    const startValue = shownRef.current
    const delta = value - startValue
    if (delta === 0) return

    let raf = 0
    const start = performance.now()

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / Math.max(1, durationMs))
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = progress === 1 ? value : startValue + delta * eased
      shownRef.current = next
      setDisplay(next)
      if (progress < 1) {
        raf = window.requestAnimationFrame(tick)
      }
    }

    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [value, durationMs, shouldAnimate])

  const renderValue = React.useCallback(
    (input: number) => {
      const custom = formatRef.current
      if (custom) return custom(input)
      return `${prefix}${input.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}${suffix}`
    },
    [decimals, prefix, suffix]
  )

  const formatted = renderValue(display)
  const finalLabel = renderValue(value)

  return (
    <span
      {...props}
      ref={ref}
      data-slot="fx-count-up"
      aria-label={finalLabel}
      className={cn("tabular-nums", className)}
    >
      <span aria-hidden="true">{formatted}</span>
    </span>
  )
}
