"use client"

import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  ClockIcon,
  GitBranchIcon,
  ShieldAlertIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Spinner } from "@/registry/ui/spinner"

export type SubagentDispatchStatus =
  | "created"
  | "running"
  | "waiting_approval"
  | "completed"
  | "failed"
  | "cancelled"

export type SubagentTone = 1 | 2 | 3 | 4 | 5

export interface SubagentDispatchItem {
  dispatchId: string
  parentSessionId: string
  childSessionId: string
  /** 卡片形态：派活（dispatch）或分身向总控回报（report） */
  variant?: "dispatch" | "report"
  /** 专业分身展示名，如 "文献情报" */
  agentName: string
  /** 绑定的真实 DSH Preset 标识 */
  presetId?: string
  /** 目标画布节点 ID */
  nodeId?: string
  /** 目标画布节点标题，如 "乘波体前缘热流文献调研" */
  nodeTitle?: string
  /** 派活指令摘要 */
  task: string
  /** 分身实时阶段描述或回传结论摘要 */
  summary?: string
  /** 分身正在执行的工具摘要 */
  currentToolSummary?: string
  status: SubagentDispatchStatus
  /** 星芒色阶 1..5 */
  tone?: SubagentTone
  /** 运行耗时，如 "14.2s" */
  duration?: string
  /** 子会话累计 Token（宿主未提供则为 null） */
  tokens?: number | null
  /** 已核验锚点数（文献等分身回传时可选携带） */
  verifiedCitations?: number
}

export interface SubagentDispatchCardProps {
  item: SubagentDispatchItem
  /** 点击「进入分身会话」将主舞台直接切换至该子会话 */
  onOpenChildSession?: (item: SubagentDispatchItem) => void
  /** 点击「在画布定位」跳转并聚焦目标节点 */
  onLocateInCanvas?: (item: SubagentDispatchItem) => void
  className?: string
}

const TONE_FILL: Record<SubagentTone, string> = {
  1: "fill-chart-1",
  2: "fill-chart-2",
  3: "fill-chart-3",
  4: "fill-chart-4",
  5: "fill-chart-5",
}

const STATUS_STYLE: Record<
  SubagentDispatchStatus,
  { label: string; pillClass: string }
> = {
  created: {
    label: "已派发",
    pillClass: "bg-muted text-muted-foreground",
  },
  running: {
    label: "分身执行中",
    pillClass: "bg-info/15 text-info",
  },
  waiting_approval: {
    label: "等待审批",
    pillClass: "bg-warning/15 text-warning",
  },
  completed: {
    label: "已回传结论",
    pillClass: "bg-success/15 text-success",
  },
  failed: {
    label: "执行异常",
    pillClass: "bg-destructive/15 text-destructive",
  },
  cancelled: {
    label: "已中止",
    pillClass: "bg-muted text-muted-foreground",
  },
}

function formatTokens(tokens: number): string {
  if (tokens < 1_000) return `${tokens} Tokens`
  return `${(tokens / 1_000).toFixed(1).replace(/\.0$/, "")}K Tokens`
}

function SpecialistGlyph({ tone = 2 }: { tone?: SubagentTone }) {
  return (
    <svg viewBox="0 0 32 32" className="size-5 shrink-0" aria-hidden>
      {Array.from({ length: 8 }, (_, index) => (
        <ellipse
          key={index}
          cx="16"
          cy="7.5"
          rx="2.1"
          ry="5.2"
          className={TONE_FILL[tone]}
          transform={`rotate(${index * 45} 16 16)`}
        />
      ))}
    </svg>
  )
}

function SubagentDispatchCard({
  item,
  onOpenChildSession,
  onLocateInCanvas,
  className,
}: SubagentDispatchCardProps) {
  const statusMeta = STATUS_STYLE[item.status]
  const tone = item.tone ?? 2
  const isReport = item.variant === "report"

  return (
    <section
      data-slot="subagent-dispatch-card"
      data-variant={isReport ? "report" : "dispatch"}
      data-status={item.status}
      aria-label={`${isReport ? "分身回报" : "分身派活"}：${item.agentName}`}
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-3.5 text-card-foreground shadow-2xs",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60">
            <SpecialistGlyph tone={tone} />
          </span>

          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-card-foreground">
                {item.agentName}
              </span>
              {isReport ? (
                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                  分身回报
                </span>
              ) : null}
              {item.nodeTitle ? (
                <span className="inline-flex max-w-52 items-center gap-1 truncate rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  <GitBranchIcon aria-hidden className="size-3 shrink-0" />
                  <span className="truncate">{item.nodeTitle}</span>
                </span>
              ) : null}
            </div>
            {item.childSessionId ? (
              <span className="truncate font-mono text-xs text-muted-foreground">
                Session · {item.childSessionId}
              </span>
            ) : null}
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
            statusMeta.pillClass
          )}
        >
          {item.status === "running" ? (
            <Spinner className="size-3" />
          ) : item.status === "completed" ? (
            <CheckCircle2Icon aria-hidden className="size-3.5" />
          ) : item.status === "waiting_approval" ? (
            <ShieldAlertIcon aria-hidden className="size-3.5" />
          ) : item.status === "failed" ? (
            <AlertTriangleIcon aria-hidden className="size-3.5" />
          ) : (
            <ClockIcon aria-hidden className="size-3.5" />
          )}
          <span>{statusMeta.label}</span>
        </span>
      </div>

      {!isReport && item.task ? (
        <div className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-muted/45 px-3 py-2.5">
          <p className="text-xs font-medium text-muted-foreground">
            派发任务指令
          </p>
          <p className="text-xs/relaxed text-foreground">{item.task}</p>
        </div>
      ) : null}

      {item.currentToolSummary ? (
        <div className="flex items-center gap-2 rounded-lg border border-info/30 bg-info/8 px-3 py-1.5 text-xs text-foreground">
          <Spinner className="size-3 shrink-0 text-info" />
          <span className="truncate">{item.currentToolSummary}</span>
        </div>
      ) : null}

      {item.summary ? (
        <div className="flex flex-col gap-1 border-l-2 border-primary/40 pl-3">
          <span className="text-xs font-medium text-muted-foreground">
            {isReport || item.status === "completed" ? "分身回传摘要" : "当前进展"}
          </span>
          <p className="text-xs/relaxed text-card-foreground">{item.summary}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground tabular-nums">
          {item.duration ? <span>耗时 {item.duration}</span> : null}
          {item.tokens != null ? <span>{formatTokens(item.tokens)}</span> : null}
          {item.verifiedCitations !== undefined && item.verifiedCitations > 0 ? (
            <span className="font-medium text-success">
              已锚定 {item.verifiedCitations} 处原文
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onLocateInCanvas && item.nodeId ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              data-slot="subagent-locate-canvas"
              onClick={() => onLocateInCanvas(item)}
            >
              <GitBranchIcon aria-hidden />
              <span>在画布定位</span>
            </Button>
          ) : null}
          {onOpenChildSession && item.childSessionId ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-slot="subagent-open-session"
              onClick={() => onOpenChildSession(item)}
            >
              <span>进入分身会话</span>
              <ArrowRightIcon aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export { SubagentDispatchCard }
