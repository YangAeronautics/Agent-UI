import * as React from "react"

import { cn } from "@/registry/lib/utils"

/** 账本里一次请求的终态；loop 指触发循环保护被熔断的那类请求 */
export type RequestStatus =
  | "success"
  | "failed"
  | "retry"
  | "cancelled"
  | "loop"

/**
 * 三处（表格列、行、详情卡）共用同一套中文文案，避免各写一遍出现措辞漂移。
 * 这里不依赖任何数据源，纯查表。
 */
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  success: "成功",
  failed: "失败",
  retry: "重试",
  cancelled: "取消",
  loop: "循环",
}

export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  "success",
  "failed",
  "retry",
  "cancelled",
  "loop",
]

/** 软底是默认形态；密集表格用 outline，避免整列色块抢掉数字的注意力 */
const SOFT_TONE: Record<RequestStatus, string> = {
  success: "border-success/30 bg-success/12 text-success",
  failed: "border-destructive/30 bg-destructive/12 text-destructive",
  retry: "border-warning/35 bg-warning/12 text-warning",
  cancelled: "border-border bg-muted text-muted-foreground",
  loop: "border-info/30 bg-info/12 text-info",
}

const OUTLINE_TONE: Record<RequestStatus, string> = {
  success: "border-success/40 text-success",
  failed: "border-destructive/40 text-destructive",
  retry: "border-warning/45 text-warning",
  cancelled: "border-border text-muted-foreground",
  loop: "border-info/40 text-info",
}

const DOT_TONE: Record<RequestStatus, string> = {
  success: "bg-success",
  failed: "bg-destructive",
  retry: "bg-warning",
  cancelled: "bg-muted-foreground/60",
  loop: "bg-info",
}

const SIZE_CLASS = {
  sm: "h-5 gap-1 px-1.5 text-xs",
  default: "h-6 gap-1.5 px-2 text-xs",
} as const

export interface RequestStatusChipProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  status: RequestStatus
  /** 覆盖默认文案，例如把 loop 写成「熔断」 */
  label?: string
  /** soft 软底（默认）| outline 描边，用于极密集的表格 */
  variant?: "soft" | "outline"
  /** 状态圆点，默认显示；失败态不需要靠颜色也能读 */
  dot?: boolean
  /** 附加计数，渲染为 ×2（重试次数、循环次数） */
  count?: number
  size?: "sm" | "default"
}

/**
 * 请求状态 chip：五态（成功/失败/重试/取消/循环），颜色全部走语义令牌。
 * 重试态带脉冲点，prefers-reduced-motion 下自动静止。
 */
export function RequestStatusChip({
  status,
  label,
  variant = "soft",
  dot = true,
  count,
  size = "default",
  className,
  ...props
}: RequestStatusChipProps) {
  const text = label ?? REQUEST_STATUS_LABELS[status]
  const tone = variant === "outline" ? OUTLINE_TONE[status] : SOFT_TONE[status]
  const pulsing = status === "retry"

  return (
    <span
      {...props}
      data-slot="block-request-status-chip"
      data-status={status}
      data-variant={variant}
      className={cn(
        "inline-flex w-fit shrink-0 items-center rounded-full border font-medium whitespace-nowrap",
        SIZE_CLASS[size],
        tone,
        className
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            DOT_TONE[status],
            pulsing && "animate-pulse motion-reduce:animate-none"
          )}
        />
      ) : null}
      <span className="truncate">{text}</span>
      {count !== undefined && count > 0 ? (
        <span className="shrink-0 tabular-nums opacity-80">×{count}</span>
      ) : null}
    </span>
  )
}
