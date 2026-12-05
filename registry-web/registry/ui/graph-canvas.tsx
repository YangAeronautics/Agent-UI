"use client"

import * as React from "react"
import {
  FileSearchIcon,
  FlaskConicalIcon,
  FolderKanbanIcon,
  LightbulbIcon,
  MaximizeIcon,
  MinusIcon,
  PenLineIcon,
  PlusIcon,
  PresentationIcon,
  ScrollTextIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"

type GraphCanvasNodeKind =
  | "topic"
  | "survey"
  | "idea"
  | "experiment"
  | "manuscript"
  | "patent"
  | "deck"

type GraphCanvasNodeState =
  | "idle"
  | "running"
  | "attention"
  | "done"
  | "failed"

type GraphCanvasEdgeKind =
  | "derives"
  | "evidences"
  | "tests"
  | "questions"
  | "inspires"
  | "cites"

interface GraphCanvasNode {
  id: string
  title: string
  kind: GraphCanvasNodeKind
  state: GraphCanvasNodeState
  sessionCount: number
  x: number
  y: number
}

interface GraphCanvasEdge {
  id: string
  source: string
  target: string
  kind: GraphCanvasEdgeKind
}

interface GraphCanvasProps {
  nodes: GraphCanvasNode[]
  edges: GraphCanvasEdge[]
  scope: "global" | "topic"
  selectedId?: string
  /** 单击：选中。 */
  onSelect?: (id: string) => void
  /** 单击与回车：打开详情。 */
  onOpen?: (id: string) => void
  /** 双击：下钻（例如总览里的课题节点进入单课题画布）。缺省时双击等同打开。 */
  onDrill?: (id: string) => void
  /** Rendered under the empty-state copy, e.g. a call-to-action button. */
  emptyAction?: React.ReactNode
  className?: string
}

interface ViewState {
  x: number
  y: number
  k: number
}

interface Point {
  x: number
  y: number
}

interface EdgeGeometry {
  id: string
  kind: GraphCanvasEdgeKind
  path: string
  label: Point
}

const NODE_WIDTH = 224
const NODE_HEIGHT = 88
const MIN_SCALE = 0.25
const MAX_SCALE = 2.5
const ZOOM_STEP = 1.25
const FIT_PADDING = 56
const PARALLEL_EDGE_GAP = 44
const ARROW_GAP = 3

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function nodeKindLabel(kind: GraphCanvasNodeKind): string {
  switch (kind) {
    case "topic":
      return "课题"
    case "survey":
      return "调研"
    case "idea":
      return "想法"
    case "experiment":
      return "实验"
    case "manuscript":
      return "论文"
    case "patent":
      return "专利"
    case "deck":
      return "演示"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function nodeKindIcon(kind: GraphCanvasNodeKind): LucideIcon {
  switch (kind) {
    case "topic":
      return FolderKanbanIcon
    case "survey":
      return FileSearchIcon
    case "idea":
      return LightbulbIcon
    case "experiment":
      return FlaskConicalIcon
    case "manuscript":
      return PenLineIcon
    case "patent":
      return ScrollTextIcon
    case "deck":
      return PresentationIcon
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

/** 节点左侧语义色条。只用图表令牌，三套皮肤自动跟随。 */
function nodeKindBar(kind: GraphCanvasNodeKind): string {
  switch (kind) {
    case "topic":
      return "bg-primary"
    case "survey":
      return "bg-chart-1"
    case "idea":
      return "bg-chart-2"
    case "experiment":
      return "bg-chart-3"
    case "manuscript":
      return "bg-chart-4"
    case "patent":
      return "bg-chart-5"
    case "deck":
      return "bg-muted-foreground"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function nodeStateLabel(state: GraphCanvasNodeState): string {
  switch (state) {
    case "idle":
      return "空闲"
    case "running":
      return "运行中"
    case "attention":
      return "需要关注"
    case "done":
      return "已完成"
    case "failed":
      return "失败"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

function nodeStateTone(state: GraphCanvasNodeState): string {
  switch (state) {
    case "idle":
      return "text-muted-foreground"
    case "running":
      return "text-info"
    case "attention":
      return "text-warning"
    case "done":
      return "text-success"
    case "failed":
      return "text-destructive"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

function edgeKindLabel(kind: GraphCanvasEdgeKind): string {
  switch (kind) {
    case "derives":
      return "推导"
    case "evidences":
      return "佐证"
    case "tests":
      return "检验"
    case "questions":
      return "质疑"
    case "inspires":
      return "启发"
    case "cites":
      return "引用"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function edgeKindDash(kind: GraphCanvasEdgeKind): string {
  switch (kind) {
    case "derives":
    case "evidences":
    case "tests":
    case "questions":
      return ""
    case "inspires":
    case "cites":
      return "[stroke-dasharray:6_4]"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

/** Point where the ray from `from` toward `toward` leaves the node box. */
function boxExit(from: Point, toward: Point, gap: number): Point {
  const dx = toward.x - from.x
  const dy = toward.y - from.y
  const length = Math.hypot(dx, dy)
  if (length === 0) return from
  const scaleX = dx === 0 ? Infinity : NODE_WIDTH / 2 / Math.abs(dx)
  const scaleY = dy === 0 ? Infinity : NODE_HEIGHT / 2 / Math.abs(dy)
  const t = Math.min(scaleX, scaleY) + gap / length
  return { x: from.x + dx * t, y: from.y + dy * t }
}

function buildEdgeGeometry(
  nodes: GraphCanvasNode[],
  edges: GraphCanvasEdge[]
): EdgeGeometry[] {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const groups = new Map<string, GraphCanvasEdge[]>()

  for (const edge of edges) {
    if (edge.source === edge.target) continue
    if (!byId.has(edge.source) || !byId.has(edge.target)) continue
    const key =
      edge.source < edge.target
        ? `${edge.source}\u0000${edge.target}`
        : `${edge.target}\u0000${edge.source}`
    const group = groups.get(key)
    if (group) group.push(edge)
    else groups.set(key, [edge])
  }

  const result: EdgeGeometry[] = []

  for (const group of groups.values()) {
    group.forEach((edge, index) => {
      const source = byId.get(edge.source)
      const target = byId.get(edge.target)
      if (!source || !target) return

      const [first, second] =
        source.id < target.id ? [source, target] : [target, source]
      const dx = second.x - first.x
      const dy = second.y - first.y
      const length = Math.hypot(dx, dy) || 1
      const normal = { x: -dy / length, y: dx / length }
      const offset = (index - (group.length - 1) / 2) * PARALLEL_EDGE_GAP
      const control: Point = {
        x: (source.x + target.x) / 2 + normal.x * offset,
        y: (source.y + target.y) / 2 + normal.y * offset,
      }

      const start = boxExit(source, control, 0)
      const end = boxExit(target, control, ARROW_GAP)
      result.push({
        id: edge.id,
        kind: edge.kind,
        path: `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,
        label: {
          x: 0.25 * start.x + 0.5 * control.x + 0.25 * end.x,
          y: 0.25 * start.y + 0.5 * control.y + 0.25 * end.y,
        },
      })
    })
  }

  return result
}

function GraphCanvas({
  nodes,
  edges,
  scope,
  selectedId,
  onSelect,
  onOpen,
  onDrill,
  emptyAction,
  className,
}: GraphCanvasProps) {
  const markerId = `graph-canvas-arrow-${React.useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null)
  const layerRef = React.useRef<HTMLDivElement | null>(null)
  const viewRef = React.useRef<ViewState>({ x: 0, y: 0, k: 1 })
  const dragRef = React.useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)
  const [zoomPercent, setZoomPercent] = React.useState(100)

  const geometry = React.useMemo(
    () => buildEdgeGeometry(nodes, edges),
    [nodes, edges]
  )
  const signature = nodes.map((node) => `${node.id}:${node.x}:${node.y}`).join("|")

  const applyView = React.useCallback((next: ViewState, animate: boolean) => {
    viewRef.current = next
    const layer = layerRef.current
    if (layer) {
      layer.dataset.animate = animate ? "true" : "false"
      layer.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.k})`
    }
    setZoomPercent(Math.round(next.k * 100))
  }, [])

  const zoomAt = React.useCallback(
    (factor: number, anchor: Point, animate: boolean) => {
      const current = viewRef.current
      const k = clamp(current.k * factor, MIN_SCALE, MAX_SCALE)
      if (k === current.k) return
      const worldX = (anchor.x - current.x) / current.k
      const worldY = (anchor.y - current.y) / current.k
      applyView(
        { x: anchor.x - worldX * k, y: anchor.y - worldY * k, k },
        animate
      )
    },
    [applyView]
  )

  const fit = React.useCallback(
    (animate: boolean) => {
      if (!viewport || nodes.length === 0) return
      const rect = viewport.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) {
        applyView({ x: 0, y: 0, k: 1 }, false)
        return
      }
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const node of nodes) {
        minX = Math.min(minX, node.x - NODE_WIDTH / 2)
        maxX = Math.max(maxX, node.x + NODE_WIDTH / 2)
        minY = Math.min(minY, node.y - NODE_HEIGHT / 2)
        maxY = Math.max(maxY, node.y + NODE_HEIGHT / 2)
      }
      const boundsWidth = maxX - minX + FIT_PADDING * 2
      const boundsHeight = maxY - minY + FIT_PADDING * 2
      const k = clamp(
        Math.min(rect.width / boundsWidth, rect.height / boundsHeight),
        MIN_SCALE,
        1
      )
      const centerX = (minX + maxX) / 2
      const centerY = (minY + maxY) / 2
      applyView(
        {
          x: rect.width / 2 - centerX * k,
          y: rect.height / 2 - centerY * k,
          k,
        },
        animate
      )
    },
    [viewport, nodes, applyView]
  )

  React.useLayoutEffect(() => {
    fit(false)
    // Re-fit only when the node set or its positions change, not on every render.
  }, [viewport, signature])

  React.useEffect(() => {
    if (!viewport) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = viewport.getBoundingClientRect()
      const factor = Math.exp(-event.deltaY * 0.0015)
      zoomAt(
        factor,
        { x: event.clientX - rect.left, y: event.clientY - rect.top },
        false
      )
    }
    viewport.addEventListener("wheel", onWheel, { passive: false })
    return () => viewport.removeEventListener("wheel", onWheel)
  }, [viewport, zoomAt])

  const zoomFromCenter = (factor: number) => {
    if (!viewport) return
    const rect = viewport.getBoundingClientRect()
    zoomAt(factor, { x: rect.width / 2, y: rect.height / 2 }, true)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    if (event.target instanceof Element && event.target.closest("button")) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: viewRef.current.x,
      originY: viewRef.current.y,
    }
    event.currentTarget.dataset.panning = "true"
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    applyView(
      {
        x: drag.originX + event.clientX - drag.startX,
        y: drag.originY + event.clientY - drag.startY,
        k: viewRef.current.k,
      },
      false
    )
  }

  const endPan = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    delete event.currentTarget.dataset.panning
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  if (nodes.length === 0) {
    return (
      <div
        data-slot="graph-canvas"
        data-scope={scope}
        className={cn(
          "relative flex size-full min-h-64 items-center justify-center overflow-hidden bg-background",
          className
        )}
      >
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {scope === "global" ? "还没有课题" : "这个课题还没有节点"}
            </EmptyTitle>
            <EmptyDescription>
              {scope === "global"
                ? "创建课题后，它们会在这里出现。"
                : "开始一轮对话后，节点会在这里出现。"}
            </EmptyDescription>
          </EmptyHeader>
          {emptyAction}
        </Empty>
      </div>
    )
  }

  return (
    <div
      data-slot="graph-canvas"
      data-scope={scope}
      className={cn(
        "relative size-full min-h-64 overflow-hidden bg-background",
        className
      )}
    >
      {/* 极淡点阵底纹：取边框令牌，三套皮肤与明暗自动跟随。 */}
      <div
        aria-hidden
        data-slot="graph-canvas-grid"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[20px_20px] opacity-70"
      />
      <div
        ref={setViewport}
        data-slot="graph-canvas-viewport"
        className="absolute inset-0 cursor-grab touch-none select-none data-[panning=true]:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        <div
          ref={layerRef}
          data-slot="graph-canvas-layer"
          data-animate="false"
          className="absolute top-0 left-0 origin-top-left will-change-transform data-[animate=true]:transition-transform data-[animate=true]:duration-200 motion-reduce:transition-none"
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 size-px overflow-visible"
          >
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" className="fill-muted-foreground" />
              </marker>
            </defs>
            {geometry.map((edge) => (
              <g key={edge.id} data-edge-kind={edge.kind}>
                <path
                  d={edge.path}
                  fill="none"
                  strokeWidth={1.5}
                  markerEnd={`url(#${markerId})`}
                  className={cn(
                    "pointer-events-none stroke-muted-foreground/70",
                    edgeKindDash(edge.kind)
                  )}
                />
                <text
                  x={edge.label.x}
                  y={edge.label.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  paintOrder="stroke"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  className="pointer-events-none fill-muted-foreground stroke-background text-xs"
                >
                  {edgeKindLabel(edge.kind)}
                </text>
              </g>
            ))}
          </svg>
          {nodes.map((node) => {
            const selected = node.id === selectedId
            const KindIcon = nodeKindIcon(node.kind)
            return (
              <button
                key={node.id}
                type="button"
                data-slot="graph-canvas-node"
                data-kind={node.kind}
                data-state={node.state}
                aria-pressed={selected}
                aria-label={`${node.title}，${nodeKindLabel(node.kind)}，${nodeStateLabel(node.state)}，${node.sessionCount} 个会话`}
                style={{
                  left: node.x - NODE_WIDTH / 2,
                  top: node.y - NODE_HEIGHT / 2,
                  width: NODE_WIDTH,
                  height: NODE_HEIGHT,
                }}
                className={cn(
                  "absolute flex cursor-pointer flex-col justify-between gap-1 overflow-hidden rounded-lg border bg-card py-3 pr-3 pl-4 text-left text-card-foreground shadow-xs transition-colors outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  selected && "border-ring ring-[3px] ring-ring/30"
                )}
                onClick={() => {
                  onSelect?.(node.id)
                  onOpen?.(node.id)
                }}
                onDoubleClick={() => (onDrill ?? onOpen)?.(node.id)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return
                  event.preventDefault()
                  onSelect?.(node.id)
                  onOpen?.(node.id)
                }}
              >
                <span
                  aria-hidden="true"
                  data-slot="graph-canvas-node-bar"
                  className={cn("absolute inset-y-0 left-0 w-1", nodeKindBar(node.kind))}
                />
                <span className="line-clamp-2 text-sm leading-snug font-medium">
                  {node.title}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <KindIcon aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="shrink-0">{nodeKindLabel(node.kind)}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={cn(
                      "flex min-w-0 items-center gap-1 truncate",
                      nodeStateTone(node.state)
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-current"
                    />
                    <span className="truncate">{nodeStateLabel(node.state)}</span>
                  </span>
                  <span className="ml-auto shrink-0 tabular-nums">
                    {node.sessionCount} 会话
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <div
        data-slot="graph-canvas-controls"
        className="absolute right-3 bottom-3 flex items-center gap-1 rounded-lg border bg-background/80 p-1 backdrop-blur"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="缩小"
          onClick={() => zoomFromCenter(1 / ZOOM_STEP)}
        >
          <MinusIcon />
        </Button>
        <span className="min-w-10 text-center text-xs text-muted-foreground tabular-nums">
          {zoomPercent}%
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="放大"
          onClick={() => zoomFromCenter(ZOOM_STEP)}
        >
          <PlusIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="复位"
          onClick={() => fit(true)}
        >
          <MaximizeIcon />
        </Button>
      </div>
    </div>
  )
}

export { GraphCanvas }
export type {
  GraphCanvasProps,
  GraphCanvasNode,
  GraphCanvasEdge,
}
