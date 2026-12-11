"use client"

import * as React from "react"
import { CheckIcon, ChevronsUpDownIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"
import { Button } from "@/registry/ui/button"

export type AgentSwitchStatus = "active" | "standby" | "offline"

export interface AgentSwitchAgent {
  id: string
  name: string
  /** logo 位：字母缩写或 emoji，缺省时用名称首字 */
  initials?: string
  /** 当前模型名，例如 "claude-4.5-sonnet" */
  model: string
  /** 推理强度或预算，例如 "high · 32k" */
  effort?: string
  status?: AgentSwitchStatus
  /** 所属项目、工作区等补充说明 */
  context?: string | null
}

export interface AgentSwitchRowProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** null 走空态；加载中请配合 loading */
  agent: AgentSwitchAgent | null
  /** 当前正在使用这个 Agent：默认按钮变为不可点的「当前」 */
  active?: boolean
  /** 切换操作槽；给了就完全接管右侧，不再渲染默认按钮 */
  actions?: React.ReactNode
  /** 默认按钮的点击入口 */
  onSwitch?: (agent: AgentSwitchAgent) => void
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS_LABEL: Record<AgentSwitchStatus, string> = {
  active: "正在运行",
  standby: "待命",
  offline: "离线",
}

/** 状态点用主题语义色，禁止调色板色值，保证亮暗主题都能读 */
const STATUS_DOT: Record<AgentSwitchStatus, string> = {
  active: "bg-primary",
  standby: "bg-muted-foreground",
  offline: "bg-muted-foreground/40",
}

function initialsOf(agent: AgentSwitchAgent): string {
  const explicit = agent.initials?.trim()
  if (explicit) return explicit.slice(0, 2)
  return agent.name.trim().slice(0, 2)
}

/**
 * Agent 切换行：一行交代「这是谁、跑什么模型、多大 effort」，把切换动作交给操作槽。
 * 整行不做可点击容器，避免和内部按钮嵌套；无操作槽时退化为一个默认切换按钮。
 */
export function AgentSwitchRow({
  agent,
  active = false,
  actions,
  onSwitch,
  loading = false,
  emptyTitle = "未选择 Agent",
  emptyDescription = "先在设置里添加一个 Agent，这里才会出现可切换的行。",
  className,
  ...props
}: AgentSwitchRowProps) {
  const status = agent?.status ?? "standby"

  return (
    <div
      {...props}
      data-slot="block-agent-switch-row"
      data-active={active || undefined}
      className={cn(
        "@container/agent-switch w-full min-w-0 rounded-xl border bg-card text-card-foreground shadow-xs",
        active && "border-primary/35",
        className
      )}
    >
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex items-center gap-3 p-3"
        >
          <span className="sr-only">正在加载 Agent 配置</span>
          <Skeleton className="size-9 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-8 w-16 shrink-0" />
        </div>
      ) : agent === null ? (
        <Empty className="gap-2 rounded-xl border-dashed py-6">
          <EmptyHeader>
            <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
            <EmptyDescription className="text-xs">
              {emptyDescription}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex min-w-0 flex-col gap-3 p-3 @md/agent-switch:flex-row @md/agent-switch:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "relative grid size-9 shrink-0 place-items-center rounded-lg border bg-muted text-xs font-semibold tracking-tight text-foreground uppercase",
                active && "border-primary/40"
              )}
            >
              {initialsOf(agent)}
              <span
                className={cn(
                  "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card",
                  STATUS_DOT[status]
                )}
              />
            </span>

            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate text-sm font-medium text-foreground">
                  {agent.name}
                </span>
                {active ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                    <CheckIcon className="size-3" aria-hidden="true" />
                    当前
                  </span>
                ) : null}
              </div>

              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className="truncate font-mono text-xs text-foreground/80">
                  {agent.model}
                </span>
                {agent.effort ? (
                  <span className="truncate rounded-sm bg-muted px-1 py-0.5 tabular-nums">
                    {agent.effort}
                  </span>
                ) : null}
                <span className="inline-flex shrink-0 items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={cn("size-1.5 rounded-full", STATUS_DOT[status])}
                  />
                  {STATUS_LABEL[status]}
                </span>
              </div>

              {agent.context ? (
                <p className="line-clamp-1 text-xs text-muted-foreground/80">
                  {agent.context}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 @md/agent-switch:justify-end">
            {actions ?? (
              <Button
                type="button"
                size="sm"
                variant={active ? "ghost" : "outline"}
                disabled={active || !onSwitch}
                onClick={() => {
                  if (!active) onSwitch?.(agent)
                }}
                aria-label={
                  active ? `已在 ${agent.name} 上` : `切换到 ${agent.name}`
                }
              >
                {active ? (
                  <>
                    <CheckIcon aria-hidden="true" />
                    当前
                  </>
                ) : (
                  <>
                    <ChevronsUpDownIcon aria-hidden="true" />
                    切换
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
