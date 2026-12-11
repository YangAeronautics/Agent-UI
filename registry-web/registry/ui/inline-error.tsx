"use client"

import * as React from "react"
import { AlertCircleIcon, ChevronDownIcon, RotateCwIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type InlineErrorTone = "error" | "warning"

export interface InlineErrorProps
  extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** 直接可读的一句话，不要放错误码 */
  message: string
  /** 默认「加载失败」；配额类错误可传「额度不足」 */
  title?: string
  /** 可折叠的原始信息：错误码、请求 id、堆栈首行 */
  details?: string
  /** 传入即渲染重试按钮 */
  onRetry?: () => void
  retryLabel?: string
  /** 重试进行中；按钮禁用并转动图标 */
  retrying?: boolean
  tone?: InlineErrorTone
  detailsLabel?: string
}

const TONE_CLASS: Record<InlineErrorTone, { root: string; icon: string }> = {
  error: {
    root: "border-destructive/25 bg-destructive/10",
    icon: "text-destructive",
  },
  warning: {
    root: "border-warning/30 bg-warning/10",
    icon: "text-warning",
  },
}

/**
 * 行内错误：卡在某一块数据上的失败，不影响整页。
 *
 * 用 `role="alert"` 而不是整页 toast，因为用户正在看这块内容；
 * 原始详情默认收起，避免把堆栈糊在统计面板上。
 */
export function InlineError({
  message,
  title = "加载失败",
  details,
  onRetry,
  retryLabel = "重试",
  retrying = false,
  tone = "error",
  detailsLabel = "详情",
  className,
  ...props
}: InlineErrorProps) {
  const [open, setOpen] = React.useState(false)
  const detailId = React.useId()
  const palette = TONE_CLASS[tone]

  return (
    <div
      {...props}
      data-slot="inline-error"
      data-tone={tone}
      data-open={open}
      role="alert"
      className={cn(
        "@container/inline-error flex w-full min-w-0 items-start gap-2.5 rounded-lg border px-3 py-2.5",
        palette.root,
        className
      )}
    >
      <AlertCircleIcon
        aria-hidden="true"
        className={cn("mt-0.5 size-4 shrink-0", palette.icon)}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="truncate text-xs font-semibold text-foreground">
            {title}
          </p>
          <p className="line-clamp-2 min-w-0 text-xs leading-relaxed text-muted-foreground">
            {message}
          </p>
        </div>

        {details ? (
          <div
            id={detailId}
            role="region"
            aria-label="错误详情"
            hidden={!open}
            data-slot="inline-error-details"
            className="max-h-40 overflow-auto rounded-md border border-border/60 bg-background/70 p-2"
          >
            <pre className="font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
              {details}
            </pre>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
        {details ? (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            aria-expanded={open}
            aria-controls={detailId}
            className="text-muted-foreground"
            onClick={() => setOpen((value) => !value)}
          >
            {detailsLabel}
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                "transition-transform duration-200 motion-reduce:transition-none",
                open && "rotate-180"
              )}
            />
          </Button>
        ) : null}

        {onRetry ? (
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={retrying}
            onClick={onRetry}
          >
            <RotateCwIcon
              aria-hidden="true"
              className={cn(retrying && "animate-spin motion-reduce:animate-none")}
            />
            {retrying ? "重试中" : retryLabel}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
