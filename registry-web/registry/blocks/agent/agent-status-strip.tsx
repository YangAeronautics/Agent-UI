import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Skeleton } from "@/registry/ui/skeleton"

export type AgentRunStatus = "working" | "waiting" | "done" | "blocked"

export interface AgentStatusItem {
  id: string
  name: string
  status: AgentRunStatus
  /** 项目名：与色块一起用于跨 Agent 分辨归属 */
  project?: string
  /** 项目色序，对应 --chart-N（1–5），缺省按 hash 落到同一档 */
  projectTone?: 1 | 2 | 3 | 4 | 5
  /** 当前动作，悬停显示 */
  activity?: string
}

export interface AgentStatusStripProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  agents: AgentStatusItem[]
  /** 最多展示几个，其余折叠成 +N（默认 10） */
  max?: number
  /** 是否在标题右侧显示各状态计数，默认 true */
  showCounts?: boolean
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonItems?: number
  /** 无 Agent 时的占位文案 */
  emptyLabel?: string
}

const STATUS_META: Record<
  AgentRunStatus,
  { label: string; dot: string; pulse: boolean }
> = {
  working: { label: "工作中", dot: "bg-success", pulse: true },
  waiting: { label: "等待中", dot: "bg-warning", pulse: false },
  done: { label: "已完成", dot: "bg-muted-foreground/40", pulse: false },
  blocked: { label: "受阻", dot: "bg-destructive", pulse: false },
}

const STATUS_ORDER: AgentRunStatus[] = [
  "working",
  "waiting",
  "blocked",
  "done",
]

const TONE_VAR: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "var(--chart-1)",
  2: "var(--chart-2)",
  3: "var(--chart-3)",
  4: "var(--chart-4)",
  5: "var(--chart-5)",
}

/** 项目没给色序时用名字做稳定哈希，保证同名项目每次渲染同色 */
function toneFor(agent: AgentStatusItem): 1 | 2 | 3 | 4 | 5 {
  if (agent.projectTone) return agent.projectTone
  const key = agent.project ?? agent.id
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) % 5
  }
  return ((hash + 1) as 1 | 2 | 3 | 4 | 5)
}

/**
 * Agent 状态条：一排状态灯，回答「现在谁在干活、谁卡住、归属哪个项目」。
 * 圆点是运行状态，方块是项目色——两种形状区分两个维度，不必再加文字。
 */
export function AgentStatusStrip({
  agents,
  max = 10,
  showCounts = true,
  label = "Agent 状态",
  description,
  actions,
  loading = false,
  skeletonItems = 6,
  emptyLabel = "当前没有活跃 Agent",
  className,
  ...props
}: AgentStatusStripProps) {
  const visible = agents.slice(0, max)
  const overflow = agents.length - visible.length
  const counts = STATUS_ORDER.map((status) => ({
    status,
    count: agents.filter((agent) => agent.status === status).length,
  })).filter((entry) => entry.count > 0)
  const heading = label || description || actions

  return (
    <section
      {...props}
      data-slot="block-agent-status-strip"
      aria-label={label || "Agent 状态"}
      className={cn(
        "@container/strip flex w-full min-w-0 flex-col gap-2.5 rounded-xl border bg-card p-3 text-card-foreground shadow-xs",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-baseline gap-2">
            {label ? (
              <h3 className="truncate text-xs font-semibold text-foreground">
                {label}
              </h3>
            ) : null}
            {description ? (
              <p className="truncate text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {showCounts && counts.length > 0 ? (
              <ul className="hidden items-center gap-2 @md/strip:flex">
                {counts.map((entry) => (
                  <li
                    key={entry.status}
                    className="flex items-center gap-1 text-xs text-muted-foreground"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        STATUS_META[entry.status].dot
                      )}
                    />
                    <span className="sr-only">
                      {STATUS_META[entry.status].label}
                    </span>
                    <span className="tabular-nums">{entry.count}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {actions ? <div className="shrink-0">{actions}</div> : null}
          </div>
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="sr-only">正在加载 Agent 状态</span>
          {Array.from({ length: skeletonItems }).map((_, index) => (
            <Skeleton key={index} className="h-6 w-24" />
          ))}
        </div>
      ) : agents.length === 0 ? (
        <p
          data-slot="agent-status-empty"
          className="rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground"
        >
          {emptyLabel}
        </p>
      ) : (
        <ul className="flex min-w-0 flex-wrap items-center gap-1.5">
          {visible.map((agent) => {
            const meta = STATUS_META[agent.status]
            return (
              <li
                key={agent.id}
                data-slot="agent-status-chip"
                data-status={agent.status}
                aria-label={[agent.name, meta.label, agent.project, agent.activity]
                  .filter(Boolean)
                  .join("，")}
                title={agent.activity ? `${agent.name} · ${agent.activity}` : agent.name}
                className={cn(
                  "flex min-w-0 items-center gap-1.5 rounded-full border bg-background/60 py-1 pr-2 pl-1.5",
                  agent.status === "blocked" && "border-destructive/40"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative flex size-2 shrink-0 items-center justify-center rounded-full",
                    meta.dot,
                    meta.pulse && "animate-pulse motion-reduce:animate-none"
                  )}
                />
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-xs"
                  style={{ background: TONE_VAR[toneFor(agent)] }}
                />
                <span className="max-w-28 truncate text-xs text-foreground">
                  {agent.name}
                </span>
                <span className="sr-only">{meta.label}</span>
              </li>
            )
          })}

          {overflow > 0 ? (
            <li
              data-slot="agent-status-overflow"
              aria-label={`另有 ${overflow} 个 Agent 已折叠`}
              title={agents.slice(max).map((agent) => agent.name).join("、")}
              className="rounded-full border border-dashed px-2 py-1 text-xs text-muted-foreground tabular-nums"
            >
              +{overflow}
            </li>
          ) : null}
        </ul>
      )}
    </section>
  )
}
