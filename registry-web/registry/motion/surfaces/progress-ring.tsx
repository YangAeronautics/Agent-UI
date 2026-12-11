import * as React from "react"

import { cn } from "@/registry/lib/utils"

export type ProgressRingTone =
  | "primary"
  | "success"
  | "warning"
  | "destructive"
  | "info"

const TONE_CLASS: Record<ProgressRingTone, string> = {
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
  info: "text-info",
}

export interface ProgressRingThresholds {
  /** 达到该百分比换 warning 色，默认 70 */
  warning?: number
  /** 达到该百分比换 destructive 色，默认 90 */
  danger?: number
}

export interface ProgressRingProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** 0–100 的百分比；null 表示缺测（画虚线圈与破折号） */
  value: number | null
  size?: number
  thickness?: number
  /** 阈值换色；显式传 tone 时忽略阈值 */
  thresholds?: ProgressRingThresholds
  tone?: ProgressRingTone
  /** 无障碍名称；缺省用“进度 xx%” */
  label?: string
  /** 环下方的补充说明，如“3 小时后重置” */
  caption?: string
  /** 完全接管中心内容（图标、金额等）；提供时请同时给 label */
  children?: React.ReactNode
  formatValue?: (value: number) => string
  loading?: boolean
}

function toneByThreshold(
  pct: number,
  thresholds: ProgressRingThresholds
): ProgressRingTone {
  const danger = thresholds.danger ?? 90
  const warning = thresholds.warning ?? 70
  if (pct >= danger) return "destructive"
  if (pct >= warning) return "warning"
  return "primary"
}

/**
 * 单值进度环：配额、上下文占用、缓存命中率都用它。
 *
 * 用 stroke-dashoffset 的 CSS 过渡而非逐帧动画，数值更新时只换一个属性，
 * 60fps 开销可以忽略；prefers-reduced-motion 下过渡整体关掉，直接跳到位。
 */
export function ProgressRing({
  value,
  size = 72,
  thickness = 6,
  thresholds = {},
  tone,
  label,
  caption,
  children,
  formatValue,
  loading = false,
  className,
  ...props
}: ProgressRingProps) {
  const usable = value !== null && Number.isFinite(value)
  const pct = usable ? Math.max(0, Math.min(100, value)) : 0
  const rounded = Math.round(pct)
  const radius = Math.max(1, (size - thickness) / 2)
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - pct / 100)
  const activeTone = tone ?? toneByThreshold(pct, thresholds)
  const centerText = usable
    ? formatValue
      ? formatValue(pct)
      : `${rounded}%`
    : "—"
  const accessibleName = loading
    ? `${label ?? "进度"}正在加载`
    : usable
      ? `${label ?? "进度"} ${rounded}%${caption ? `，${caption}` : ""}`
      : `${label ?? "进度"}暂无数据`

  return (
    <div
      {...props}
      data-slot="fx-progress-ring"
      data-tone={activeTone}
      data-empty={!usable}
      role="img"
      aria-label={accessibleName}
      className={cn(
        "inline-flex min-w-0 flex-col items-center gap-1.5",
        className
      )}
      style={{ maxWidth: "100%", ...props.style }}
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        {loading ? (
          <div
            aria-hidden="true"
            className="size-full animate-pulse rounded-full border-4 border-accent bg-accent motion-reduce:animate-none"
          />
        ) : (
          <>
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              aria-hidden="true"
              focusable="false"
              className="block"
              style={{ transform: "rotate(-90deg)" }}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={thickness}
                className="text-muted"
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={thickness}
                strokeLinecap="round"
                strokeDasharray={usable ? circumference : `${thickness} ${thickness * 1.6}`}
                strokeDashoffset={usable ? offset : 0}
                className={cn(
                  TONE_CLASS[usable ? activeTone : "primary"],
                  usable && "opacity-100",
                  !usable && "opacity-60",
                  usable &&
                    "transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
                )}
              />
            </svg>

            <div
              aria-hidden="true"
              className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-center"
            >
              {children ?? (
                <span className="text-base leading-none font-semibold text-foreground tabular-nums">
                  {centerText}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {caption ? (
        <p className="max-w-full truncate text-xs text-muted-foreground">
          {caption}
        </p>
      ) : null}
    </div>
  )
}
