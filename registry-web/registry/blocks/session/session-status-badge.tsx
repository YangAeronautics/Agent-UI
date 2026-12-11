import * as React from "react"

import { cn } from "@/registry/lib/utils"

/** 会话四态：运行中 / 等待输入 / 空闲 / 校验中 */
export type SessionState = "running" | "waiting" | "idle" | "verifying"

export interface SessionStatusBadgeProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  status: SessionState
  /** 覆盖默认文案，用于多语言或更具体的说明 */
  label?: string
  /** 运行中默认带脉冲点；显式传 false 可关闭 */
  pulse?: boolean
  size?: "sm" | "default"
}

interface StateMeta {
  label: string
  dot: string
  shell: string
}

/**
 * 四态各自一套「文字 + 底色 + 边框」组合，全部走语义令牌，
 * 因此亮色/暗色皮肤切换时不需要额外分支。
 */
const STATE_META: Record<SessionState, StateMeta> = {
  running: {
    label: "运行中",
    dot: "bg-success",
    shell: "border-success/30 bg-success/15 text-success",
  },
  waiting: {
    label: "等待输入",
    dot: "bg-warning",
    shell: "border-warning/30 bg-warning/15 text-warning",
  },
  idle: {
    label: "空闲",
    dot: "bg-muted-foreground",
    shell: "border-border bg-muted text-muted-foreground",
  },
  verifying: {
    label: "校验中",
    dot: "bg-primary",
    shell: "border-primary/30 bg-primary/15 text-primary",
  },
}

/**
 * 会话状态徽标：状态色只作辅助，文案本身已能说清状态，
 * 所以读屏依赖文案而不是颜色。
 */
export function SessionStatusBadge({
  status,
  label,
  pulse,
  size = "default",
  className,
  ...props
}: SessionStatusBadgeProps) {
  const meta = STATE_META[status]
  const text = label ?? meta.label
  const showPulse = pulse ?? status === "running"

  return (
    <span
      {...props}
      data-slot="block-session-status-badge"
      data-status={status}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap",
        size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2 py-0.5 text-xs",
        meta.shell,
        className
      )}
    >
      <span aria-hidden="true" className="relative flex size-1.5 shrink-0">
        {showPulse ? (
          // 脉冲只提示「还在动」，减少动效时保留静态点即可
          <span
            className={cn(
              "absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping motion-reduce:hidden",
              meta.dot
            )}
          />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", meta.dot)} />
      </span>
      <span className="truncate">{text}</span>
      <span className="sr-only">（会话状态）</span>
    </span>
  )
}

/** 状态文案字典：列表/详情需要纯文字时复用，避免各自再写一份 map */
export const SESSION_STATE_LABEL: Record<SessionState, string> = {
  running: STATE_META.running.label,
  waiting: STATE_META.waiting.label,
  idle: STATE_META.idle.label,
  verifying: STATE_META.verifying.label,
}
