"use client"

import * as React from "react"
import { ClockIcon, CpuIcon, FolderIcon, MonitorIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Chip } from "@/registry/ui/chip"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type SessionStatus = "running" | "waiting" | "idle" | "verifying"

/** 额外元信息条，如分支、工作区、会话标识 */
export interface SessionDetailMeta {
  label: string
  value: string
  /** 值被截断时用的完整提示 */
  hint?: string
}

export interface SessionDetailHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
  /** 会话标题；空值视为会话不存在 */
  title?: string
  status?: SessionStatus
  /** 覆盖默认状态文案（如「等待用户批准」） */
  statusLabel?: string
  /** 状态点是否呼吸；运行中/等待中默认开启 */
  pulse?: boolean
  model?: string
  project?: string
  client?: string
  /** ISO 时间字符串；按 UTC 渲染，避免服务端与客户端时区不一致 */
  startedAt?: string
  /** 会话持续时长（毫秒），null 显示破折号 */
  durationMs?: number | null
  /** 标题下的第二行说明，如「最后活动」 */
  updatedLabel?: string
  meta?: SessionDetailMeta[]
  /** 右上角操作槽：继续、导出、删除等 */
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS_META: Record<SessionStatus, { label: string; dot: string; text: string; surface: string }> = {
  running: { label: "运行中", dot: "bg-success", text: "text-success", surface: "bg-success/12" },
  waiting: { label: "等待输入", dot: "bg-warning", text: "text-warning", surface: "bg-warning/12" },
  verifying: { label: "校验中", dot: "bg-primary", text: "text-primary", surface: "bg-primary/12" },
  idle: { label: "空闲", dot: "bg-muted-foreground", text: "text-muted-foreground", surface: "bg-muted" },
}

const STAMP = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "UTC",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

function formatStamp(iso?: string): string | null {
  if (!iso) return null
  const parsed = Date.parse(iso)
  // 同期组件给的是本地相对时间，这里必须显式标 UTC，否则同屏两种时区
  return Number.isNaN(parsed) ? null : `${STAMP.format(parsed)} UTC`
}

/** 毫秒 → 「2h 14m」；不足一分钟给秒，避免显示 0m */
function formatDuration(ms: number | null | undefined): string | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return null
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return `${Math.max(1, Math.round(ms / 1000))}s`
  const hours = Math.floor(minutes / 60)
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

function Fact({ icon: Icon, label, value, hint }: { icon: LucideIcon; label: string; value: string | null; hint?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-1 text-xs text-muted-foreground">
        <Icon className="size-3" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="truncate text-xs font-medium text-foreground tabular-nums" title={hint ?? value ?? undefined}>
        {value ?? <span className="text-muted-foreground">—</span>}
      </dd>
    </div>
  )
}

/**
 * 会话详情头部：一个会话的身份与状态速览。
 * 时间统一按 UTC 渲染（Intl 固定时区），保证 SSR 与水合结果一致。
 */
export function SessionDetailHeader({
  title,
  status = "idle",
  statusLabel,
  pulse,
  model,
  project,
  client,
  startedAt,
  durationMs,
  updatedLabel,
  meta,
  actions,
  loading = false,
  emptyTitle = "会话不存在",
  emptyDescription = "它可能已被归档或删除，返回列表重新选择一个会话。",
  className,
  ...props
}: SessionDetailHeaderProps) {
  const stamp = formatStamp(startedAt)
  const duration = formatDuration(durationMs)
  const breathing = pulse ?? status !== "idle"
  const statusMeta = STATUS_META[status]

  if (loading) {
    return (
      <header
        {...props}
        data-slot="block-session-detail-header"
        data-loading="true"
        role="status"
        aria-busy="true"
        className={cn("@container/session-header flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4", className)}
      >
        <span className="sr-only">正在加载会话头部</span>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-56 max-w-full" />
          </div>
          <Skeleton className="h-7 w-20" />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3 @md/session-header:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1">
              <Skeleton className="h-2.5 w-12" />
              <Skeleton className="h-3.5 w-24 max-w-full" />
            </div>
          ))}
        </div>
      </header>
    )
  }

  if (!title) {
    return (
      <header {...props} data-slot="block-session-detail-header" data-empty="true" className={cn("@container/session-header flex w-full min-w-0 flex-col rounded-xl border bg-card", className)}>
        <Empty className="rounded-xl border-0 py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </header>
    )
  }

  return (
    <header
      {...props}
      data-slot="block-session-detail-header"
      data-status={status}
      aria-label={`会话 ${title}`}
      className={cn("@container/session-header flex w-full min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span aria-hidden="true" className={cn("mt-1.5 flex size-3.5 shrink-0 items-center justify-center rounded-full", statusMeta.surface)}>
            <span className={cn("size-1.5 rounded-full", statusMeta.dot, breathing && "animate-pulse motion-reduce:animate-none")} />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {/* 展位标题是 h2，卡片内的标题统一 h3，避免同一节出现两个 h2 */}
              <h3 className="min-w-0 truncate text-base font-semibold tracking-tight text-foreground">{title}</h3>
              <span data-slot="session-detail-status" data-status={status} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium", statusMeta.surface, statusMeta.text)}>
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", statusMeta.dot)} />
                {statusLabel ?? statusMeta.label}
              </span>
            </div>
            {updatedLabel ? <p className="truncate text-xs text-muted-foreground">{updatedLabel}</p> : null}
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-1.5">{actions}</div> : null}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border/60 pt-3 @md/session-header:grid-cols-4">
        <Fact icon={CpuIcon} label="模型" value={model ?? null} />
        <Fact icon={FolderIcon} label="项目" value={project ?? null} />
        <Fact icon={MonitorIcon} label="客户端" value={client ?? null} />
        <Fact
          icon={ClockIcon}
          label="时间"
          value={stamp ? (duration ? `${stamp} · ${duration}` : stamp) : null}
          hint={stamp ? `开始于 ${stamp}${duration ? `，持续 ${duration}` : ""}` : undefined}
        />
      </dl>

      {meta && meta.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {meta.map((entry) => (
            <Chip key={`${entry.label}-${entry.value}`} variant="caption" color="soft" className="max-w-full" title={entry.hint ?? entry.value}>
              <span className="truncate">
                <span className="text-muted-foreground">{entry.label}</span>
                <span className="mx-1 text-muted-foreground/60">·</span>
                {entry.value}
              </span>
            </Chip>
          ))}
        </div>
      ) : null}
    </header>
  )
}
