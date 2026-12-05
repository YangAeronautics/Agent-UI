"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { GraphCanvas } from "@/registry/ui/graph-canvas"

import type { ResearchCanvasViewProps } from "./research-types"

function ResearchCanvasView({
  topics,
  edges,
  graphNodes,
  scope,
  activeTopicId,
  onScopeChange,
  onOpenNode,
  onEnterTopic,
  onStartConversation,
  className,
}: ResearchCanvasViewProps) {
  const [selectedId, setSelectedId] = React.useState<string | null>(null)

  const nodes = React.useMemo(
    () =>
      scope === "global"
        ? graphNodes.filter((node) => node.kind === "topic")
        : graphNodes.filter(
            (node) => node.topicId === activeTopicId && node.kind !== "topic"
          ),
    [graphNodes, scope, activeTopicId]
  )

  // 总览只画课题之间的启发与引用；单课题画布只画课题内的边。
  const visibleEdges = React.useMemo(() => {
    const ids = new Set(nodes.map((node) => node.id))
    return edges.filter(
      (edge) =>
        ids.has(edge.source) &&
        ids.has(edge.target) &&
        (scope === "topic" || edge.kind === "inspires" || edge.kind === "cites")
    )
  }, [edges, nodes, scope])

  const topicIdOf = (nodeId: string) =>
    graphNodes.find((node) => node.id === nodeId)?.topicId

  const activeTopic = topics.find((topic) => topic.id === activeTopicId)

  return (
    <div
      data-slot="research-canvas-view"
      data-scope={scope}
      className={cn("relative size-full min-h-0 overflow-hidden", className)}
    >
      <GraphCanvas
        nodes={nodes}
        edges={visibleEdges}
        scope={scope}
        onSelect={setSelectedId}
        onOpen={(nodeId) => {
          // 总览里单击课题节点直接下钻，单课题画布里单击打开详情。
          const topicId = scope === "global" ? topicIdOf(nodeId) : undefined
          if (topicId !== undefined && onEnterTopic) onEnterTopic(topicId)
          else onOpenNode(nodeId)
        }}
        emptyAction={
          <Button type="button" onClick={onStartConversation}>
            开始第一轮对话
          </Button>
        }
        {...(selectedId !== null ? { selectedId } : {})}
      />
      <div
        data-slot="research-canvas-scope"
        className="absolute top-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-2"
      >
        <div
          role="radiogroup"
          aria-label="画布范围"
          className="inline-flex items-center rounded-full border bg-background/85 p-0.5 shadow-xs backdrop-blur-md"
        >
          {(
            [
              { key: "global", label: "多课题总览" },
              { key: "topic", label: "单课题画布" },
            ] as const
          ).map((option) => (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={scope === option.key}
              onClick={() => onScopeChange(option.key)}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                scope === option.key
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {scope === "topic" && activeTopic ? (
          <span className="truncate rounded-full border bg-background/85 px-3 py-1 text-xs text-muted-foreground backdrop-blur-md">
            {activeTopic.title}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export { ResearchCanvasView }
