"use client"

import * as React from "react"
import { BotIcon, BoxesIcon, ChevronRightIcon, MessageSquareIcon, ShieldCheckIcon, type LucideIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Chip } from "@/registry/ui/chip"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type SessionFamilyKind = "root" | "session" | "subagent" | "review"
export type SessionFamilyStatus = "running" | "waiting" | "idle" | "verifying" | "failed"

export interface SessionFamilyNode {
  id: string
  title: string
  kind: SessionFamilyKind
  status: SessionFamilyStatus
  model?: string
  tokens?: number
  cost?: number
  currency?: string
  /** 已格式化的时间；不在组件内解析 */
  updatedAt?: string
  children?: SessionFamilyNode[]
}

export interface SessionFamilyTreeProps
  extends Omit<React.ComponentProps<"div">, "children" | "onSelect"> {
  nodes: SessionFamilyNode[]
  selectedId?: string
  onSelect?: (id: string) => void
  onResume?: (id: string) => void
  label?: string
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const KIND_ICON: Record<SessionFamilyKind, LucideIcon> = {
  root: BoxesIcon,
  session: MessageSquareIcon,
  subagent: BotIcon,
  review: ShieldCheckIcon,
}

const STATUS_DOT: Record<SessionFamilyStatus, string> = {
  running: "bg-success",
  waiting: "bg-warning",
  verifying: "bg-primary",
  idle: "bg-muted-foreground",
  failed: "bg-destructive",
}

const STATUS_LABEL: Record<SessionFamilyStatus, string> = { running: "运行中", waiting: "等待输入", verifying: "校验中", idle: "空闲", failed: "失败" }

const TOKENS = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

const costText = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value)

function subtreeTotals(node: SessionFamilyNode): { tokens: number; hasTokens: boolean; cost: number | null } {
  let tokens = node.tokens ?? 0
  let hasTokens = node.tokens !== undefined
  let cost = node.cost ?? null
  for (const child of node.children ?? []) {
    const childTotals = subtreeTotals(child)
    tokens += childTotals.tokens
    hasTokens = hasTokens || childTotals.hasTokens
    if (childTotals.cost !== null) cost = (cost ?? 0) + childTotals.cost
  }
  return { tokens, hasTokens, cost }
}

/** 可见行（折叠分支的后代不参与键盘移动） */
function visibleIds(nodes: SessionFamilyNode[], toggled: Set<string>): string[] {
  const out: string[] = []
  const walk = (list: SessionFamilyNode[], depth: number) => {
    for (const node of list) {
      out.push(node.id)
      // 默认展开两层；点过的节点在 toggled 里做反向判断
      if (node.children?.length && (depth < 2) !== toggled.has(node.id)) walk(node.children, depth + 1)
    }
  }
  walk(nodes, 0)
  return out
}

function NodeRow({ node, depth, selectedId, focusId, toggled, onToggle, onSelect, onResume, registerRow }: {
  node: SessionFamilyNode; depth: number; selectedId?: string; focusId?: string; toggled: Set<string>
  onToggle: (id: string) => void; onSelect?: (id: string) => void; onResume?: (id: string) => void
  registerRow: (id: string, node: HTMLDivElement | null) => void
}) {
  const children = node.children ?? []
  const expanded = (depth < 2) !== toggled.has(node.id)
  const selected = node.id === selectedId
  const totals = node.kind === "root" ? subtreeTotals(node) : null
  const tokens = totals ? (totals.hasTokens ? totals.tokens : null) : (node.tokens ?? null)
  const cost = totals ? totals.cost : (node.cost ?? null)
  const currency = node.currency ?? "USD"
  const Icon = KIND_ICON[node.kind]

  return (
    <div role="none" className="min-w-0">
      <div
        role="treeitem" aria-level={depth + 1} aria-selected={selected}
        aria-expanded={children.length > 0 ? expanded : undefined}
        tabIndex={node.id === focusId ? 0 : -1}
        ref={(element) => registerRow(node.id, element)}
        data-slot="session-family-node" data-node-id={node.id} data-kind={node.kind}
        onClick={() => onSelect?.(node.id)}
        onKeyDown={(event) => {
          const key = event.key
          if (key === "Enter" || key === " ") { event.preventDefault(); onSelect?.(node.id) }
          else if (key === "ArrowRight" && children.length && !expanded) { event.preventDefault(); onToggle(node.id) }
          else if (key === "ArrowLeft" && children.length && expanded) { event.preventDefault(); onToggle(node.id) }
        }}
        className={cn(
          "group/node flex min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1.5 text-xs outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
          selected && "bg-primary/10 hover:bg-primary/15"
        )}
      >
        {children.length > 0 ? (
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={(event) => { event.stopPropagation(); onToggle(node.id) }} className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground">
            <ChevronRightIcon className={cn("size-3 transition-transform motion-reduce:transition-none", expanded && "rotate-90")} aria-hidden="true" />
          </button>
        ) : <span className="size-3 shrink-0" aria-hidden="true" />}

        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[node.status])} aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-medium text-foreground">{node.title}</span>
        <span className="sr-only">{STATUS_LABEL[node.status]}</span>

        {children.length > 0 && !expanded ? (
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={(event) => { event.stopPropagation(); onToggle(node.id) }} className="shrink-0 rounded">
            <Chip variant="caption" color="neutral">+{children.length}</Chip>
          </button>
        ) : null}

        {node.model ? <span className="hidden max-w-32 shrink-0 truncate text-muted-foreground @lg/tree:inline">{node.model}</span> : null}
        {node.updatedAt ? <span className="hidden shrink-0 text-muted-foreground tabular-nums @xl/tree:inline">{node.updatedAt}</span> : null}
        {tokens !== null ? (
          <span className="shrink-0 text-muted-foreground tabular-nums">{TOKENS.format(tokens)}</span>
        ) : totals ? (
          <span className="shrink-0 text-muted-foreground">—</span>
        ) : null}
        {cost !== null ? <span className={cn("shrink-0 text-foreground tabular-nums", node.kind === "root" && "font-medium")}>{costText(cost, currency)}</span> : null}

        {onResume && node.kind !== "root" ? (
          <span className="shrink-0 opacity-0 group-hover/node:opacity-100 group-focus-within/node:opacity-100">
            <Button size="icon-xs" variant="ghost" aria-label={`恢复 ${node.title}`} onClick={(event) => { event.stopPropagation(); onResume(node.id) }}>
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </span>
        ) : null}
      </div>

      {children.length > 0 && expanded ? (
        <div role="group" className="ml-2 min-w-0 border-l border-border/60 pl-2.5">
          {children.map((child) => (
            <NodeRow key={child.id} node={child} depth={depth + 1} selectedId={selectedId} focusId={focusId} toggled={toggled} onToggle={onToggle} onSelect={onSelect} onResume={onResume} registerRow={registerRow} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

/**
 * 会话家族树：父会话 / 子会话 / 子 Agent / 复核在同一棵树上。
 * 展开是内部状态（默认两层），选中是受控的 —— 外部可以用 selectedId 把树当导航用。
 * 键盘遵循 ARIA tree：↑↓ 逐行、Home/End 首末、←→ 折叠展开、Enter/空格选中。
 */
export function SessionFamilyTree({
  nodes, selectedId, onSelect, onResume, label = "会话家族", loading = false,
  emptyTitle = "没有可展示的会话树", emptyDescription = "父会话可能已被删除，或这次查询没有返回任何子会话。",
  className, ...props
}: SessionFamilyTreeProps) {
  const [toggled, setToggled] = React.useState<Set<string>>(() => new Set())
  const [focusId, setFocusId] = React.useState<string | undefined>(selectedId ?? nodes[0]?.id)
  const rowRefs = React.useRef(new Map<string, HTMLDivElement>())

  const toggle = React.useCallback((id: string) => {
    setToggled((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const registerRow = React.useCallback((id: string, element: HTMLDivElement | null) => {
    if (element) rowRefs.current.set(id, element)
    else rowRefs.current.delete(id)
  }, [])

  const visible = visibleIds(nodes, toggled)
  const activeFocus = [focusId, selectedId].find((id) => id !== undefined && visible.includes(id)) ?? visible[0]

  return (
    <div
      {...props}
      data-slot="block-session-family-tree"
      className={cn("@container/tree flex w-full min-w-0 flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground shadow-xs", className)}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{nodes.length} 棵根</span>
      </div>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-1.5">
          <span className="sr-only">正在加载会话家族树</span>
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex items-center gap-2" style={{ paddingLeft: (index % 3) * 16 }}><Skeleton className="size-3" /><Skeleton className={cn("h-3.5", index % 2 === 0 ? "w-40" : "w-28")} /></div>
          ))}
        </div>
      ) : nodes.length === 0 ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader><EmptyTitle>{emptyTitle}</EmptyTitle><EmptyDescription>{emptyDescription}</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <div
          role="tree"
          aria-label={label}
          className="flex flex-col gap-0.5"
          onKeyDown={(event) => {
            const key = event.key
            if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Home" && key !== "End") return
            const current = (event.target as HTMLElement).closest<HTMLElement>("[data-slot=session-family-node]")?.dataset.nodeId
            const index = current ? visible.indexOf(current) : -1
            const nextIndex = key === "Home" ? 0 : key === "End" ? visible.length - 1 : key === "ArrowDown" ? Math.min(visible.length - 1, index + 1) : Math.max(0, index - 1)
            const next = visible[nextIndex]
            if (!next) return
            event.preventDefault()
            setFocusId(next)
            rowRefs.current.get(next)?.focus()
          }}
        >
          {nodes.map((node) => (
            <NodeRow key={node.id} node={node} depth={0} selectedId={selectedId} focusId={activeFocus} toggled={toggled} onToggle={toggle} onSelect={onSelect} onResume={onResume} registerRow={registerRow} />
          ))}
        </div>
      )}
    </div>
  )
}
