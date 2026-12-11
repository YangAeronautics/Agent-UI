import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type SubagentSpanStatus = "done" | "running" | "failed" | "queued"

export interface SubagentSpan {
  id: string
  /** 这一段工作的名字，如「检索官方文档」 */
  label: string
  /** 相对时间线原点的毫秒偏移：调用方负责把绝对时间减去同一个起点 */
  start: number
  /** null 表示仍在运行：条带画到时间线末端并保留开放右端 */
  end: number | null
  status?: SubagentSpanStatus
  /** 悬停摘要：模型、产出、卡点等自由文本 */
  summary?: string
}

export interface SubagentLane {
  id: string
  /** 泳道名：子 Agent 名称或角色 */
  label: string
  spans: SubagentSpan[]
  /** 上游已折叠、不再单独画出的段数 */
  collapsed?: number
}

export interface SubagentTimelineProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  lanes: SubagentLane[]
  /** 时间线总长（毫秒）；缺省取所有条带的最大 end */
  duration?: number
  /** 单条泳道最多画几段，其余折叠成 +N（默认 8） */
  maxSpans?: number
  /** 刻度与悬停里的时长格式，默认 420ms / 3.2s / 1m05s */
  formatDuration?: (ms: number) => string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS_META: Record<SubagentSpanStatus, { label: string; bar: string; dot: string }> = {
  done: { label: "已完成", bar: "bg-primary/75", dot: "bg-primary/75" },
  running: { label: "运行中", bar: "bg-primary", dot: "bg-primary" },
  failed: { label: "失败", bar: "bg-destructive/80", dot: "bg-destructive" },
  queued: { label: "排队", bar: "border border-dashed border-muted-foreground/50 bg-muted", dot: "bg-muted-foreground/40" },
}

const STATUS_ORDER: SubagentSpanStatus[] = ["done", "running", "failed", "queued"]
const GRID = "grid-cols-[4.5rem_minmax(0,1fr)] @2xl/timeline:grid-cols-[7rem_minmax(0,1fr)]"

function formatDurationDefault(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—"
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60_000)}m${Math.round((ms % 60_000) / 1000).toString().padStart(2, "0")}s`
}

/** 归一化到 0–100，防止上游越界或负值把条带推到轨道外 */
function pct(value: number, total: number): number {
  if (!Number.isFinite(value) || total <= 0) return 0
  return Math.min(100, Math.max(0, (value / total) * 100))
}

function SpanBar({ span, total, formatDuration }: {
  span: SubagentSpan
  total: number
  formatDuration: (ms: number) => string
}) {
  const status = span.status ?? (span.end === null ? "running" : "done")
  const meta = STATUS_META[status]
  const left = pct(span.start, total)
  const width = Math.max(1, pct(span.end ?? total, total) - left)
  const elapsed = span.end === null ? null : Math.max(0, span.end - span.start)
  const tail = elapsed === null ? "仍在运行" : `耗时 ${formatDuration(elapsed)}`
  // 靠近右端时气泡改为右对齐，避免溢出卡片
  const alignRight = left + width / 2 > 55

  return (
    <div
      role="img"
      tabIndex={0}
      data-slot="subagent-timeline-span"
      data-status={status}
      aria-label={`${span.label}，${meta.label}，起点 ${formatDuration(span.start)}，${tail}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      className={cn(
        "group absolute inset-y-1 rounded-sm p-0 outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        meta.bar
      )}
    >
      {status === "running" ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-0.5 animate-pulse bg-background/70 motion-reduce:animate-none"
        />
      ) : null}

      <span
        aria-hidden="true"
        data-slot="subagent-timeline-tooltip"
        className={cn(
          "pointer-events-none absolute bottom-full z-30 mb-1.5 hidden w-56 flex-col gap-1 rounded-lg border bg-popover px-2.5 py-2 text-left text-xs leading-relaxed font-normal text-popover-foreground shadow-lg group-hover:flex group-focus-visible:flex",
          alignRight ? "right-0" : "left-0"
        )}
      >
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-medium">{span.label}</span>
          <span className="shrink-0 text-muted-foreground">{meta.label}</span>
        </span>
        <span className="text-muted-foreground tabular-nums">
          {formatDuration(span.start)}
          {elapsed === null ? " → 运行中" : ` → ${formatDuration(span.start + elapsed)} · ${formatDuration(elapsed)}`}
        </span>
        {span.summary ? <span className="line-clamp-3 text-foreground/90">{span.summary}</span> : null}
      </span>
    </div>
  )
}

/**
 * 子 Agent 时间线：多泳道并行，条带按起止时间绝对定位，悬停给出耗时与摘要。
 * 超出 maxSpans 的段折叠成 +N，而不是压成看不见的细线。
 */
export function SubagentTimeline({
  lanes,
  duration,
  maxSpans = 8,
  formatDuration = formatDurationDefault,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无子 Agent 活动",
  emptyDescription = "这次会话没有派生并行任务，或事件仍在收集中。",
  className,
  ...props
}: SubagentTimelineProps) {
  // 跨度只由数据决定，渲染期求值即可，不需要额外状态
  let span = 0
  for (const lane of lanes) {
    for (const item of lane.spans) span = Math.max(span, item.end ?? item.start)
  }
  const total = duration && duration > 0 ? duration : span

  return (
    <section
      {...props}
      data-slot="block-subagent-timeline"
      aria-label={label}
      className={cn(
        "@container/timeline flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      {label || description || actions ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2">
          <span className="sr-only">正在加载时间线</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className={cn("grid items-center gap-2", GRID)}>
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-7 w-full" />
            </div>
          ))}
        </div>
      ) : lanes.length === 0 ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex min-w-0 flex-col gap-1.5">
          {lanes.map((lane) => {
            const visible = lane.spans.slice(0, maxSpans)
            const collapsed = (lane.collapsed ?? 0) + Math.max(0, lane.spans.length - maxSpans)
            return (
              <div
                key={lane.id}
                data-slot="subagent-timeline-lane"
                data-lane={lane.id}
                className={cn("grid items-center gap-2", GRID)}
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-medium text-foreground">{lane.label}</span>
                  <span className="truncate text-xs text-muted-foreground tabular-nums">{lane.spans.length} 段</span>
                </div>

                <div className="relative h-8 min-w-0 rounded-md bg-muted/40">
                  {visible.map((item) => (
                    <SpanBar key={item.id} span={item} total={total} formatDuration={formatDuration} />
                  ))}
                  {collapsed > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 right-0.5 -translate-y-1/2 rounded-full border bg-card px-1.5 text-xs leading-4 text-muted-foreground tabular-nums"
                    >
                      +{collapsed}
                    </span>
                  ) : null}
                </div>
              </div>
            )
          })}

          <div className={cn("mt-0.5 grid items-center gap-2", GRID)}>
            <span aria-hidden="true" />
            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
                <span key={ratio}>{ratio === 0 ? "0" : `+${formatDuration(Math.round(total * ratio))}`}</span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
            {STATUS_ORDER.map((status) => (
              <span key={status} className="flex items-center gap-1.5">
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", STATUS_META[status].dot)} />
                {STATUS_META[status].label}
              </span>
            ))}
            <span className="ml-auto tabular-nums">总跨度 {formatDuration(total)}</span>
          </div>
        </div>
      )}
    </section>
  )
}
