"use client"

import { LocateFixedIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type SubagentCardVariant = "dispatch" | "report"
export type SubagentRunStatus = "running" | "done" | "failed"

export interface SubagentDispatchCardProps {
  variant?: SubagentCardVariant
  title: string
  agentName: string
  status: SubagentRunStatus
  summary?: string
  currentToolSummary?: string
  onLocateInCanvas?: () => void
  className?: string
}

const STATUS_LABEL: Record<SubagentRunStatus, string> = {
  running: "进行中",
  done: "已回报",
  failed: "失败",
}

const STATUS_CLASS: Record<SubagentRunStatus, string> = {
  running: "bg-info/15 text-foreground",
  done: "bg-success/15 text-success",
  failed: "bg-destructive/12 text-destructive",
}

export function SubagentDispatchCard({
  variant = "dispatch",
  title,
  agentName,
  status,
  summary,
  currentToolSummary,
  onLocateInCanvas,
  className,
}: SubagentDispatchCardProps) {
  const report = variant === "report"

  return (
    <article
      data-slot="subagent-dispatch-card"
      data-variant={variant}
      className={cn("flex w-full min-w-0 flex-col gap-2 rounded-xl border bg-card px-3 py-2.5", className)}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 text-xs text-muted-foreground">
          {report ? "分身回报" : "分身派遣"}
        </span>
        <span className={cn("rounded-sm px-1.5 py-0.5 text-xs", STATUS_CLASS[status])}>
          {STATUS_LABEL[status]}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
      </div>
      <p className="text-xs text-muted-foreground">{agentName}</p>
      {summary ? <p className="text-sm text-foreground">{summary}</p> : null}
      {currentToolSummary ? (
        <p className="truncate text-xs text-muted-foreground">当前工具：{currentToolSummary}</p>
      ) : null}
      {onLocateInCanvas ? (
        <div>
          <Button type="button" variant="outline" size="xs" onClick={onLocateInCanvas}>
            <LocateFixedIcon />
            在画布定位
          </Button>
        </div>
      ) : null}
    </article>
  )
}
