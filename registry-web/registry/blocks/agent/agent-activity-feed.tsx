import * as React from "react"
import {
  CheckCircle2Icon,
  CircleHelpIcon,
  ListChecksIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type AgentActivityKind = "permission" | "question" | "plan" | "done"

export type AgentActivityStatus = "pending" | "resolved" | "failed"

export interface AgentActivityEvent {
  id: string
  kind: AgentActivityKind
  /** 一句话说清发生了什么，过长时显示两行后截断 */
  title: string
  /** 已格式化的时间，由调用方决定口径（14:32 / 3 分钟前） */
  time: string
  /** 会话标识，如 ses_8f21 */
  session?: string
  /** 补充信息：命令、模型、文件路径等 */
  detail?: string
  /** 缺省时按事件类型推断：权限/提问默认待处理，其余默认已解决 */
  status?: AgentActivityStatus
}

export interface AgentActivityFeedProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  events: AgentActivityEvent[]
  /** 最多展示几条，其余折叠成一行说明（默认 8） */
  maxItems?: number
  /** 顶部计数徽标文案，默认「待处理」；传 null 隐藏 */
  pendingLabel?: string | null
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonRows?: number
  emptyTitle?: string
  emptyDescription?: string
}

const KIND_META: Record<
  AgentActivityKind,
  { label: string; icon: typeof ShieldCheckIcon; tone: string }
> = {
  permission: {
    label: "权限",
    icon: ShieldCheckIcon,
    tone: "text-warning",
  },
  question: {
    label: "提问",
    icon: CircleHelpIcon,
    tone: "text-info",
  },
  plan: {
    label: "计划",
    icon: ListChecksIcon,
    tone: "text-muted-foreground",
  },
  done: {
    label: "完成",
    icon: CheckCircle2Icon,
    tone: "text-success",
  },
}

const STATUS_DOT: Record<AgentActivityStatus, string> = {
  pending: "bg-warning",
  resolved: "bg-success",
  failed: "bg-destructive",
}

/** 圆点是纯装饰，状态必须另有文字，否则读屏只剩「权限」看不出待处理还是失败 */
const STATUS_TEXT: Record<AgentActivityStatus, string> = {
  pending: "待处理",
  resolved: "已处理",
  failed: "失败",
}

/** 未显式给出状态时：等人工回应的两类默认待处理，其余视为已闭环 */
function resolveStatus(event: AgentActivityEvent): AgentActivityStatus {
  if (event.status) return event.status
  return event.kind === "permission" || event.kind === "question"
    ? "pending"
    : "resolved"
}

/**
 * Agent 活动流：权限申请、提问、计划确认、完成回执按时间倒序堆叠。
 * 用极简列表而不是聊天气泡——这里是审计视图，密度比叙事重要。
 */
export function AgentActivityFeed({
  events,
  maxItems = 8,
  pendingLabel = "待处理",
  label,
  description,
  actions,
  loading = false,
  skeletonRows = 5,
  emptyTitle = "暂无活动",
  emptyDescription = "这个时间范围内没有权限申请、提问或完成回执。",
  className,
  ...props
}: AgentActivityFeedProps) {
  const visible = events.slice(0, maxItems)
  const hidden = events.length - visible.length
  const pending = events.filter(
    (event) => resolveStatus(event) === "pending"
  ).length
  const heading = label || actions

  return (
    <section
      {...props}
      data-slot="block-agent-activity-feed"
      aria-label={label}
      className={cn(
        "@container/feed flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {label ? (
              <h3 className="truncate text-sm font-semibold text-foreground">
                {label}
              </h3>
            ) : null}
            {pendingLabel && pending > 0 ? (
              <Badge variant="secondary">
                {pendingLabel} {pending}
              </Badge>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {description ? (
        <p className="truncate text-xs text-muted-foreground">{description}</p>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-2.5"
        >
          <span className="sr-only">正在加载活动流</span>
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div key={index} className="flex items-center gap-2.5">
              <Skeleton className="h-3 w-10" />
              <Skeleton className="size-2" />
              <Skeleton className="h-3 flex-1" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex min-w-0 flex-col">
          <ul className="flex flex-col divide-y divide-border/60">
            {visible.map((event) => {
              const meta = KIND_META[event.kind]
              const status = resolveStatus(event)
              const Icon = meta.icon

              return (
                <li
                  key={event.id}
                  data-slot="agent-activity-item"
                  data-kind={event.kind}
                  data-status={status}
                  className="flex min-w-0 items-start gap-2.5 py-2 first:pt-0 last:pb-0"
                >
                  <span className="w-11 shrink-0 pt-0.5 text-right text-xs text-muted-foreground tabular-nums">
                    {event.time}
                  </span>

                  <span
                    aria-hidden="true"
                    className="relative mt-1.5 flex size-2 shrink-0 items-center justify-center"
                  >
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        STATUS_DOT[status],
                        status === "pending" &&
                          "animate-pulse motion-reduce:animate-none"
                      )}
                    />
                  </span>
                  <span className="sr-only">{STATUS_TEXT[status]}：</span>

                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <Icon
                        aria-hidden="true"
                        className={cn("size-3.5 shrink-0", meta.tone)}
                      />
                      <span className="sr-only">{meta.label}：</span>
                      <span className="line-clamp-2 min-w-0 text-xs font-medium text-foreground">
                        {event.title}
                      </span>
                    </div>
                    {event.session || event.detail ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {event.session ? (
                          <span className="font-mono">{event.session}</span>
                        ) : null}
                        {event.session && event.detail ? " · " : null}
                        {event.detail}
                      </p>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>

          {hidden > 0 ? (
            <p className="mt-2 border-t border-border/60 pt-2 text-xs text-muted-foreground tabular-nums">
              还有 {hidden} 条更早的事件
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}
