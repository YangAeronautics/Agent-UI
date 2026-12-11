"use client"

import * as React from "react"
import {
  CheckIcon,
  GitBranchPlusIcon,
  LayersIcon,
  LightbulbIcon,
  Link2Icon,
  RefreshCwIcon,
  SparklesIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type CanvasProposalKind =
  | "refine-question"
  | "spawn-question"
  | "synthesize-deliverable"
  | "create-hypothesis"
  | "attach-object"

export type CanvasProposalState = "pending" | "accepted" | "dismissed"

export interface CanvasProposalCardProps
  extends Omit<React.ComponentProps<"section">, "title"> {
  /** 建议动作类型 */
  kind: CanvasProposalKind
  /** 提议标题（例如“迭代 Q2 表述至 v4”） */
  title: string
  /** 建议理由与将写入画布的结构化摘要 */
  summary: string
  /** 可选对比或关键变更要点 */
  highlights?: string[]
  /** 采纳状态 */
  state?: CanvasProposalState
  onAccept?: () => void
  onDismiss?: () => void
}

function proposalMeta(kind: CanvasProposalKind): {
  label: string
  Icon: LucideIcon
  accept: string
} {
  switch (kind) {
    case "refine-question":
      return {
        label: "版本演进建议",
        Icon: RefreshCwIcon,
        accept: "采纳并写入画布",
      }
    case "spawn-question":
      return {
        label: "派生下游问题",
        Icon: GitBranchPlusIcon,
        accept: "采纳并写入画布",
      }
    case "synthesize-deliverable":
      return {
        label: "合成产出 Object",
        Icon: LayersIcon,
        accept: "采纳并写入画布",
      }
    case "create-hypothesis":
      return {
        label: "新建猜想 Idea",
        Icon: LightbulbIcon,
        accept: "采纳为猜想",
      }
    case "attach-object":
      return {
        label: "挂载对象",
        Icon: Link2Icon,
        accept: "采纳并挂载",
      }
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

/**
 * 半自动幽灵态变更建议卡（CanvasProposalCard）。
 * 画布保持“半自动化”策略：Agent 不会未经确认擅自篡改拓扑，而是提出虚线幽灵态变更建议，
 * 由研究者审阅后一键“采纳并写入画布”或忽略，所有写入支持撤销。
 *
 * `create-hypothesis` 用于 Agent 提议新猜想：采纳后猜想以草稿态上画布，
 * 验证标准仍需研究者确认后才可派发实验。
 */
function CanvasProposalCard({
  kind,
  title,
  summary,
  highlights = [],
  state = "pending",
  onAccept,
  onDismiss,
  className,
  ...props
}: CanvasProposalCardProps) {
  const meta = proposalMeta(kind)
  const Icon = meta.Icon

  return (
    <section
      data-slot="canvas-proposal-card"
      data-kind={kind}
      data-state={state}
      className={cn(
        "flex w-full flex-col gap-2.5 rounded-xl border p-3 text-left transition-colors motion-reduce:transition-none",
        state === "pending" && "border-dashed border-glow/60 bg-glow/5",
        state === "accepted" && "border-success/40 bg-success/10",
        state === "dismissed" && "border-border bg-muted/40 opacity-75",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
          <Icon aria-hidden="true" className="size-3.5 shrink-0 text-glow" />
          <span className="truncate">{meta.label}</span>
        </span>
        {state === "pending" ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
            <SparklesIcon aria-hidden="true" className="size-3" />
            待确认
          </span>
        ) : state === "accepted" ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
            <CheckIcon aria-hidden="true" className="size-3" />
            已写入画布
          </span>
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">已忽略</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <h4 className="text-sm leading-snug font-semibold text-foreground">
          {title}
        </h4>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {summary}
        </p>
      </div>

      {highlights.length > 0 ? (
        <ul className="flex flex-col gap-1 rounded-lg border border-border/60 bg-background/80 px-2.5 py-2 text-xs text-foreground">
          {highlights.map((line) => (
            <li key={line} className="flex items-start gap-1.5 leading-relaxed">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1 shrink-0 rounded-full bg-chart-2"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {state === "pending" && (onAccept || onDismiss) ? (
        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
          {onDismiss ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onDismiss}
            >
              <XIcon aria-hidden="true" />
              忽略
            </Button>
          ) : null}
          {onAccept ? (
            <Button
              type="button"
              variant="default"
              size="xs"
              onClick={onAccept}
            >
              <CheckIcon aria-hidden="true" />
              {meta.accept}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export { CanvasProposalCard }
