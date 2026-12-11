"use client"

import * as React from "react"
import {
  CircleCheckIcon,
  CircleSlashIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Skeleton } from "@/registry/ui/skeleton"

export type CoverageStatus = "complete" | "partial" | "unavailable"

export interface CoverageSource {
  id: string
  label: string
  /** 为什么还没读到，例如「等待 CLI 回传」 */
  detail?: string
}

export interface CoverageNoticeProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  status: CoverageStatus
  /** 尚未读取 / 读取失败的数据源 */
  pendingSources?: CoverageSource[]
  /** ISO 时间串，渲染为 <time dateTime> */
  lastObservedAt?: string | null
  /** 预格式化的相对时间（如「3 分钟前」），避免 SSR 与客户端时区不一致 */
  lastObservedLabel?: string | null
  /** 覆盖到的数据源数，例如 { ready: 3, total: 5 } */
  sourceCount?: { ready: number; total: number }
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  actions?: React.ReactNode
  loading?: boolean
  /** 待读源最多直接展示几项，其余合并为 +N */
  maxVisibleSources?: number
}

interface StatusSkin {
  icon: typeof CircleCheckIcon
  title: string
  description: string
  frame: string
  accent: string
}

const SKIN: Record<CoverageStatus, StatusSkin> = {
  complete: {
    icon: CircleCheckIcon,
    title: "数据已完整覆盖",
    description: "所有用量源均已读取，合计与拆分为全量口径。",
    frame: "border-success/35 bg-success/5",
    accent: "text-success",
  },
  partial: {
    icon: TriangleAlertIcon,
    title: "数据部分覆盖",
    description: "仍有用量源未读取，当前合计可能低于实际消耗。",
    frame: "border-warning/40 bg-warning/5",
    accent: "text-warning",
  },
  unavailable: {
    icon: CircleSlashIcon,
    title: "数据不可用",
    description: "没有读到任何用量源，请不要据此判断花费。",
    frame: "border-destructive/35 bg-destructive/5",
    accent: "text-destructive",
  },
}

/**
 * 数据覆盖提示：complete / partial / unavailable 三档，
 * 明确「统计口径缺口」与最后观测时间，避免把不完整数据当成事实。
 */
export function CoverageNotice({
  status,
  pendingSources = [],
  lastObservedAt,
  lastObservedLabel,
  sourceCount,
  title,
  description,
  onRetry,
  retryLabel = "重新读取",
  actions,
  loading = false,
  maxVisibleSources = 3,
  className,
  ...props
}: CoverageNoticeProps) {
  const skin = SKIN[status]
  const Icon = skin.icon
  const visible = pendingSources.slice(0, Math.max(0, maxVisibleSources))
  const hiddenCount = Math.max(0, pendingSources.length - visible.length)
  const isProblem = status !== "complete"

  return (
    <section
      {...props}
      data-slot="block-coverage-notice"
      data-status={status}
      role="status"
      aria-live="polite"
      aria-label={title ?? skin.title}
      className={cn(
        "@container/coverage flex w-full min-w-0 flex-col gap-2 rounded-xl border px-3 py-3",
        skin.frame,
        className
      )}
    >
      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2">
          <span className="sr-only">正在加载数据覆盖状态</span>
          <div className="flex items-center gap-2">
            <Skeleton className="size-4" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ) : (
        <>
          <div className="flex min-w-0 items-start gap-2">
            <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", skin.accent)} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 className="truncate text-xs font-semibold text-foreground">
                {title ?? skin.title}
              </h3>
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {description ?? skin.description}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {actions}
              {isProblem && onRetry ? (
                <Button size="xs" variant="outline" onClick={onRetry}>
                  <RefreshCwIcon aria-hidden="true" />
                  <span className="hidden @sm/coverage:inline">{retryLabel}</span>
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 pl-6 text-xs text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1">
              <span>最后观测</span>
              {lastObservedAt ? (
                <time dateTime={lastObservedAt} className="truncate text-foreground tabular-nums">
                  {lastObservedLabel ?? lastObservedAt}
                </time>
              ) : (
                <span className="text-foreground">—</span>
              )}
            </span>
            {sourceCount ? (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <span>覆盖源</span>
                <span className="text-foreground">
                  {sourceCount.ready}/{sourceCount.total}
                </span>
              </span>
            ) : null}
          </div>

          {pendingSources.length > 0 ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1 pl-6">
              <span className="text-xs text-muted-foreground">待读</span>
              {visible.map((source) => (
                <span
                  key={source.id}
                  title={source.detail}
                  className="inline-flex h-5 max-w-[10rem] items-center rounded-full border border-border/80 bg-background/60 px-2 text-xs text-muted-foreground"
                >
                  <span className="truncate">{source.label}</span>
                  {source.detail ? <span className="sr-only">{source.detail}</span> : null}
                </span>
              ))}
              {hiddenCount > 0 ? (
                <span className="inline-flex h-5 items-center rounded-full border border-border/80 px-2 text-xs text-muted-foreground tabular-nums">
                  +{hiddenCount}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="pl-6 text-xs text-muted-foreground">无待读数据源</p>
          )}
        </>
      )}
    </section>
  )
}
