"use client"

import * as React from "react"
import {
  FileSearchIcon,
  FlaskConicalIcon,
  LayersIcon,
  LightbulbIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"

export type CanvasArtifactKind =
  | "survey"
  | "experiment"
  | "hypothesis"
  | "deliverable"

export type CanvasArtifactStatus = "draft" | "running" | "ready" | "needs-review"

/** 猜想来源：Agent 提议 vs 研究者亲手写下。用于在画布上区分谁提出的猜想。 */
export type CanvasHypothesisOrigin = "agent" | "user"

/** 实验前必须先定的验证标准；缺任一项即视为未锁定，不得派发实验。 */
export interface CanvasVerificationCriteria {
  /** 在什么数据上验证 */
  dataset: string
  /** 什么算“更好” */
  metric: string
  /** 与谁比、怎么比 */
  method: string
}

export interface CanvasArtifactNodeProps
  extends Omit<React.ComponentProps<"button">, "title"> {
  /** 节点概括名称（以“是什么”概括，仅代表人+Agent 有目的协作后的产物或进展，不放原始 PDF） */
  title: string
  /** 独立协作节点类型 */
  kind: CanvasArtifactKind
  /** 当前状态 */
  status?: CanvasArtifactStatus
  /** 一句话精炼结论或交付摘要 */
  summary?: string
  /** 关联到的科学问题数（N:M 独立节点） */
  linkedQuestionCount?: number
  /** 仅当 kind="deliverable" 时展示的溯源源节点数 */
  sourceCount?: number
  /** 仅当 kind="hypothesis" 时：猜想由谁提出 */
  origin?: CanvasHypothesisOrigin
  /** 仅当 kind="hypothesis" 时：实验前锁定的验证标准 */
  criteria?: CanvasVerificationCriteria
  /** 仅当 kind="hypothesis" 时：研究者是否已确认该验证标准 */
  criteriaConfirmed?: boolean
  /** 是否选中 */
  selected?: boolean
  /** 是否处于溯源光环高亮中 */
  highlighted?: boolean
  /** 骨架收纳态浮现入场标识 */
  revealed?: boolean
  /** 是否为 AI 幽灵态预演节点 */
  ghost?: boolean
  /** 悬停态通知画布点亮该产物的溯源节点群 */
  onHighlightSourcesChange?: (active: boolean) => void
}

function artifactMeta(kind: CanvasArtifactKind): {
  label: string
  Icon: LucideIcon
  railClass: string
  tintClass: string
} {
  switch (kind) {
    case "survey":
      return {
        label: "文献调研",
        Icon: FileSearchIcon,
        railClass: "bg-chart-1",
        tintClass: "text-chart-1",
      }
    case "experiment":
      return {
        label: "实验结论",
        Icon: FlaskConicalIcon,
        railClass: "bg-chart-3",
        tintClass: "text-chart-3",
      }
    case "hypothesis":
      return {
        label: "灵感假设",
        Icon: LightbulbIcon,
        railClass: "bg-chart-2",
        tintClass: "text-chart-2",
      }
    case "deliverable":
      return {
        label: "产出 Object",
        Icon: LayersIcon,
        railClass: "bg-chart-4",
        tintClass: "text-chart-4",
      }
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function artifactStatusLabel(status: CanvasArtifactStatus): {
  label: string
  toneClass: string
} {
  switch (status) {
    case "running":
      return { label: "生成中", toneClass: "text-info" }
    case "needs-review":
      return { label: "待核对", toneClass: "text-warning" }
    case "ready":
      return { label: "已沉淀", toneClass: "text-success" }
    case "draft":
      return { label: "草稿", toneClass: "text-muted-foreground" }
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

function criteriaComplete(criteria: CanvasVerificationCriteria | undefined): boolean {
  if (!criteria) return false
  return [criteria.dataset, criteria.metric, criteria.method].every((v) => v.trim() !== "")
}

/**
 * 独立协作支撑与产物节点（CanvasArtifactNode）。
 * 承载经过人与 Agent 协作生成的文献调研、实验结论、灵感假设或产出 Object；
 * 悬停产出节点可通知画布高亮其溯源源节点群（不含“刷新产物”冗余按钮）。
 *
 * `hypothesis` 额外表达三件事：猜想由谁提出、验证标准是否锁定、是否可派发实验。
 * 验证标准未锁定时以文字明说“不可派发”，不单靠颜色传递该约束。
 */
function CanvasArtifactNode({
  title,
  kind,
  status = "ready",
  summary,
  linkedQuestionCount,
  sourceCount,
  origin,
  criteria,
  criteriaConfirmed = false,
  selected = false,
  highlighted = false,
  revealed = false,
  ghost = false,
  onHighlightSourcesChange,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  className,
  ...props
}: CanvasArtifactNodeProps) {
  const meta = artifactMeta(kind)
  const statusInfo = artifactStatusLabel(status)
  const Icon = meta.Icon
  const isHypothesis = kind === "hypothesis"
  const criteriaReady = criteriaComplete(criteria) && criteriaConfirmed

  return (
    <button
      type="button"
      data-slot="canvas-artifact-node"
      data-kind={kind}
      data-status={status}
      data-selected={selected ? "true" : "false"}
      data-highlighted={highlighted ? "true" : "false"}
      data-revealed={revealed ? "true" : "false"}
      data-ghost={ghost ? "true" : "false"}
      aria-pressed={selected}
      onMouseEnter={(event) => {
        if (kind === "deliverable") onHighlightSourcesChange?.(true)
        onMouseEnter?.(event)
      }}
      onMouseLeave={(event) => {
        if (kind === "deliverable") onHighlightSourcesChange?.(false)
        onMouseLeave?.(event)
      }}
      onFocus={(event) => {
        if (kind === "deliverable") onHighlightSourcesChange?.(true)
        onFocus?.(event)
      }}
      onBlur={(event) => {
        if (kind === "deliverable") onHighlightSourcesChange?.(false)
        onBlur?.(event)
      }}
      className={cn(
        "group relative flex w-full max-w-xs cursor-pointer flex-col gap-1.5 overflow-hidden rounded-xl border bg-card py-2.5 pr-3 pl-4 text-left text-card-foreground shadow-xs outline-none transition-[transform,opacity,border-color,box-shadow,background-color] duration-200 hover:border-ring/70 hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none",
        ghost
          ? "border-dashed border-glow/60 bg-glow/5"
          : kind === "deliverable"
            ? "border-dashed border-border"
            : "border-border",
        /* 来源区分不单靠颜色：Agent 提议用虚线，研究者手写用实线 */
        isHypothesis && !ghost && origin === "agent" && "border-dashed",
        selected && "border-ring ring-[3px] ring-ring/25 shadow-sm",
        highlighted && !selected && "border-glow/70 ring-2 ring-glow/20",
        revealed && "animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none",
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="canvas-artifact-node-rail"
        className={cn("absolute inset-y-0 left-0 w-1", meta.railClass)}
      />

      <span className="flex w-full min-w-0 items-center justify-between gap-2 text-xs">
        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-muted-foreground">
          <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", meta.tintClass)} />
          <span className="truncate">{meta.label}</span>
          {isHypothesis && origin ? (
            <span
              data-slot="canvas-artifact-node-origin"
              data-origin={origin}
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                origin === "agent"
                  ? "bg-glow/15 text-glow"
                  : "bg-chart-1/20 text-foreground/80"
              )}
            >
              {origin === "agent" ? "Agent 提议" : "研究者手写"}
            </span>
          ) : null}
        </span>
        <span className={cn("shrink-0 font-medium", statusInfo.toneClass)}>
          {statusInfo.label}
        </span>
      </span>

      <span className="line-clamp-2 text-sm leading-snug font-medium text-foreground">
        {title}
      </span>

      {summary ? (
        <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {summary}
        </span>
      ) : null}

      {isHypothesis ? (
        <span
          data-slot="canvas-artifact-node-criteria"
          data-criteria-ready={criteriaReady ? "true" : "false"}
          className={cn(
            "flex w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-[11px] leading-snug",
            criteriaReady
              ? "bg-success/10 text-success"
              : "bg-warning/10 text-warning"
          )}
        >
          <span aria-hidden="true" className="shrink-0 font-medium">
            {criteriaReady ? "✓" : "!"}
          </span>
          <span className="truncate">
            {criteriaReady
              ? "验证标准已锁定 · 可派发实验"
              : criteriaComplete(criteria)
                ? "验证标准待研究者确认 · 暂不可派发"
                : "验证标准未填齐 · 暂不可派发"}
          </span>
        </span>
      ) : null}

      <span className="flex w-full min-w-0 items-center justify-between gap-2 pt-0.5 text-xs text-muted-foreground tabular-nums">
        {kind === "deliverable" && sourceCount !== undefined ? (
          <span className="inline-flex items-center gap-1 text-foreground/80">
            <SparklesIcon aria-hidden="true" className="size-3 text-glow" />
            溯源 {sourceCount} 个节点
          </span>
        ) : linkedQuestionCount !== undefined ? (
          <span>关联 {linkedQuestionCount} 个问题</span>
        ) : (
          <span>点击在右侧查看</span>
        )}
        <span className="shrink-0 text-muted-foreground/80 group-hover:text-foreground">
          查看详情
        </span>
      </span>
    </button>
  )
}

export { CanvasArtifactNode }
