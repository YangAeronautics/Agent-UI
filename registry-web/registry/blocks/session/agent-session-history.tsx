"use client"

import * as React from "react"
import { ChevronDownIcon, ChevronRightIcon, FolderIcon, PlayIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react"

import {
  AGENT_BRAND_CATEGORY_LABEL,
  getAgentBrand,
  type AgentBrand,
  type AgentBrandId,
} from "@/registry/lib/agent-brands"
import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { AgentMark } from "@/registry/ui/agent-mark"
import { Button } from "@/registry/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/ui/select"
import { Skeleton } from "@/registry/ui/skeleton"

export type AgentSessionState = "running" | "waiting" | "idle" | "verifying"

export interface AgentSessionHistoryItem {
  id: string
  title: string
  status: AgentSessionState
  /** 归属目录，如 ShadcnUI/registry-web；缺省归入「未分组」 */
  folderPath?: string
  model?: string
  client?: string
  /** 已格式化的相对时间，组件不自行计算，保证 SSR 与客户端一致 */
  updatedAt?: string
  tokens?: number | null
  cost?: number | null
  currency?: string
  contextPercent?: number | null
  /** 最近一分钟内仍有写入：提示「可能仍在运行」，不必等状态刷新 */
  runningRecently?: boolean
}

export type AgentSessionRange = "active" | "recent" | "all"

export interface AgentSessionHistoryFilter {
  range: AgentSessionRange
  query: string
  model?: string | null
}

export interface AgentSessionHistoryProps
  extends Omit<React.ComponentProps<"section">, "children" | "onSelect"> {
  agent: AgentBrand | AgentBrandId | string
  /** 已由调用方按 filter 过滤好的会话 */
  sessions: AgentSessionHistoryItem[]
  filter: AgentSessionHistoryFilter
  onFilterChange: (next: AgentSessionHistoryFilter) => void
  selectedId?: string
  onSelect?: (id: string) => void
  onResume?: (id: string) => void
  onDelete?: (id: string) => void
  loading?: boolean
  actions?: React.ReactNode
  /** 完整模型列表（不受当前筛选影响）；不传则从 sessions 推导 */
  modelOptions?: string[]
}

const STATE: Record<AgentSessionState, { dot: string; text: string }> = {
  running: { dot: "bg-success", text: "运行中" },
  waiting: { dot: "bg-warning", text: "等待输入" },
  idle: { dot: "bg-muted-foreground/60", text: "空闲" },
  verifying: { dot: "bg-primary", text: "校验中" },
}

const RANGES: Array<{ value: AgentSessionRange; label: string }> = [
  { value: "active", label: "进行中" },
  { value: "recent", label: "最近" },
  { value: "all", label: "全部" },
]

const compact = (value: number) => formatKpiValue({ value, format: "compact", decimals: 1 })
const money = (value: number, currency: string) =>
  formatKpiValue({ value, format: "currency", currency })

interface FolderGroup {
  path: string
  items: AgentSessionHistoryItem[]
  running: number
}

interface Totals {
  tokens: number
  cost: number
  hasTokens: boolean
  hasCost: boolean
  /** 多种币种时不做加法，避免把 USD 与 CNY 加起来 */
  mixed: boolean
  currency: string | null
}

function summarize(items: AgentSessionHistoryItem[]): Totals {
  const currencies = new Set<string>()
  let tokens = 0
  let cost = 0
  let hasTokens = false
  let hasCost = false
  for (const item of items) {
    if (typeof item.tokens === "number" && Number.isFinite(item.tokens)) {
      tokens += item.tokens
      hasTokens = true
    }
    if (typeof item.cost === "number" && Number.isFinite(item.cost)) {
      cost += item.cost
      hasCost = true
      currencies.add(item.currency ?? "USD")
    }
  }
  return {
    tokens,
    cost,
    hasTokens,
    hasCost,
    mixed: currencies.size > 1,
    currency: currencies.size === 1 ? (Array.from(currencies)[0] ?? null) : null,
  }
}

const tokenText = (totals: Totals) => (totals.hasTokens ? compact(totals.tokens) : "—")
const costText = (totals: Totals) =>
  !totals.hasCost ? "—" : totals.mixed ? "多币种" : money(totals.cost, totals.currency ?? "USD")

/** 单次遍历完成分组；目录顺序按首次出现，最近的目录自然靠前 */
function groupByFolder(items: AgentSessionHistoryItem[]): FolderGroup[] {
  const map = new Map<string, FolderGroup>()
  for (const item of items) {
    const path = item.folderPath?.trim() || "未分组"
    const group = map.get(path) ?? { path, items: [], running: 0 }
    group.items.push(item)
    if (item.status === "running") group.running += 1
    map.set(path, group)
  }
  return Array.from(map.values())
}

/** 上下文越高越接近压缩阈值，与配额卡共用 70/90 口径 */
const contextTone = (percent: number) =>
  percent >= 90 ? "bg-destructive" : percent >= 70 ? "bg-warning" : "bg-success"

const ACTION_CLASS =
  "inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"

function ContextBar({ percent }: { percent: number }) {
  const value = Math.min(100, Math.max(0, percent))
  return (
    <div role="img" aria-label={`上下文占用 ${value}%`} className="flex min-w-0 items-center gap-1.5">
      <span className="h-1 w-16 overflow-hidden rounded-full bg-muted">
        <span className={cn("block h-full rounded-full", contextTone(value))} style={{ width: `${value}%` }} />
      </span>
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{value}%</span>
    </div>
  )
}

function HistoryRow({
  item,
  selected,
  onSelect,
  onResume,
  onDelete,
}: {
  item: AgentSessionHistoryItem
  selected: boolean
  onSelect?: (id: string) => void
  onResume?: (id: string) => void
  onDelete?: (id: string) => void
}) {
  const state = STATE[item.status]
  const context =
    typeof item.contextPercent === "number" && Number.isFinite(item.contextPercent) ? item.contextPercent : null

  const body = (
    <>
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", state.dot, item.status === "running" && "motion-safe:animate-pulse")}
        />
        <span className="truncate text-sm font-medium text-foreground">{item.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">{state.text}</span>
      </span>
      <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
        {item.model ? <span className="max-w-48 truncate">{item.model}</span> : null}
        {item.client ? <span className="truncate">· {item.client}</span> : null}
        {item.updatedAt ? <span className="shrink-0 tabular-nums">· {item.updatedAt}</span> : null}
        {item.runningRecently ? (
          <span className="shrink-0 rounded-full bg-success/15 px-1.5 py-0.5 text-success">最近写入 · 可能仍在运行</span>
        ) : null}
      </span>
    </>
  )

  return (
    <div
      data-slot="block-agent-session-history-row"
      data-state={item.status}
      data-selected={selected || undefined}
      className={cn(
        "flex min-w-0 items-start gap-2 border-b border-border/60 px-2 py-2 last:border-b-0",
        selected && "bg-accent/50"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {onSelect ? (
          <button
            type="button"
            aria-current={selected ? "true" : undefined}
            onClick={() => onSelect(item.id)}
            className="flex min-w-0 flex-col gap-1 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {body}
          </button>
        ) : (
          <div className="flex min-w-0 flex-col gap-1">{body}</div>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="text-xs font-medium text-foreground tabular-nums">
          {typeof item.tokens === "number" ? compact(item.tokens) : "—"}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {typeof item.cost === "number" ? money(item.cost, item.currency ?? "USD") : "—"}
        </span>
        {context !== null ? <ContextBar percent={context} /> : null}
      </div>

      {onResume || onDelete ? (
        <div className="flex shrink-0 items-center gap-0.5">
          {onResume ? (
            <button
              type="button"
              aria-label={`恢复会话 ${item.title}`}
              onClick={() => onResume(item.id)}
              className={cn(ACTION_CLASS, "text-muted-foreground hover:bg-accent hover:text-foreground")}
            >
              <PlayIcon aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              aria-label={`删除会话 ${item.title}`}
              onClick={() => onDelete(item.id)}
              className={cn(ACTION_CLASS, "text-destructive hover:bg-destructive/10")}
            >
              <Trash2Icon aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/**
 * 单 Agent 的历史页：品牌头 + 受控筛选 + 按目录折叠的会话列表。
 * 目录分组带「合计 + 运行中计数」，因为排查时先问的是哪个项目在跑，
 * 而不是某一条会话的绝对时间。
 */
export function AgentSessionHistory({
  agent,
  sessions,
  filter,
  onFilterChange,
  selectedId,
  onSelect,
  onResume,
  onDelete,
  loading = false,
  actions,
  modelOptions,
  className,
  ...props
}: AgentSessionHistoryProps) {
  const brand = getAgentBrand(agent)
  const groups = React.useMemo(() => groupByFolder(sessions), [sessions])
  const [collapsed, setCollapsed] = React.useState<readonly string[]>([])
  // 目录按钮与展开面板要互相指向，否则 AT 能切但跳不过去
  const folderIdBase = React.useId().replace(/[^a-zA-Z0-9]/g, "")

  const derivedModels = React.useMemo(
    () => Array.from(new Set(sessions.map((item) => item.model).filter((model): model is string => Boolean(model)))),
    [sessions]
  )
  // 筛选会让会话变少，下拉项不能跟着缩：已选模型必须始终可见、可清空
  const models = React.useMemo(() => {
    const base = modelOptions && modelOptions.length > 0 ? modelOptions : derivedModels
    return filter.model && !base.includes(filter.model) ? [filter.model, ...base] : base
  }, [modelOptions, derivedModels, filter.model])
  const totals = React.useMemo(() => summarize(sessions), [sessions])
  const patch = (next: Partial<AgentSessionHistoryFilter>) => onFilterChange({ ...filter, ...next })
  const toggleFolder = (path: string) =>
    setCollapsed((current) =>
      current.includes(path) ? current.filter((entry) => entry !== path) : [...current, path]
    )

  const stats = [
    { label: "会话", value: formatKpiValue({ value: sessions.length }) },
    { label: "运行中", value: formatKpiValue({ value: sessions.filter((item) => item.status === "running").length }) },
    { label: "tokens", value: tokenText(totals) },
    { label: "成本", value: costText(totals) },
  ]

  return (
    <section
      {...props}
      data-slot="block-agent-session-history"
      aria-label={`${brand.name} 会话历史`}
      aria-busy={loading || undefined}
      className={cn("@container/history flex w-full min-w-0 flex-col gap-3", className)}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <AgentMark brand={brand} size="lg" decorative />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h3 className="truncate text-sm font-semibold text-foreground">{brand.name}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {brand.vendor} · {AGENT_BRAND_CATEGORY_LABEL[brand.category]}
            </p>
          </div>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      <dl className="grid min-w-0 grid-cols-2 gap-2 @md/history:grid-cols-4">
        {stats.map((cell) => (
          <div key={cell.label} className="min-w-0 rounded-lg border border-border/70 bg-muted/30 px-2 py-1.5">
            <dt className="truncate text-xs text-muted-foreground">{cell.label}</dt>
            <dd className="truncate text-sm font-semibold text-foreground tabular-nums">{cell.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex min-w-0 flex-col gap-2 @xl/history:flex-row @xl/history:items-center">
        <div role="group" aria-label="会话时间范围" className="flex shrink-0 items-center rounded-md border border-border bg-muted/40 p-0.5">
          {RANGES.map((range) => {
            const active = filter.range === range.value
            return (
              <Button
                key={range.value}
                size="xs"
                variant={active ? "secondary" : "ghost"}
                aria-pressed={active}
                onClick={() => patch({ range: range.value })}
              >
                {range.label}
              </Button>
            )
          })}
        </div>

        {models.length > 1 || filter.model ? (
          <Select value={filter.model ?? "all"} onValueChange={(next) => patch({ model: next === "all" ? null : next })}>
            <SelectTrigger size="sm" aria-label="按模型筛选" className="min-w-32">
              <SelectValue placeholder="全部模型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部模型</SelectItem>
              {models.map((model) => (
                <SelectItem key={model} value={model}>{model}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        <InputGroup className="h-8 min-w-0 flex-1">
          <InputGroupAddon align="inline-start">
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={filter.query}
            placeholder="搜索标题、目录或模型…"
            aria-label="搜索会话"
            onChange={(event) => patch({ query: event.target.value })}
          />
          {filter.query ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="清空搜索" onClick={() => patch({ query: "" })}>
                <XIcon aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      <div className="min-w-0 overflow-clip rounded-xl border border-border bg-card">
        {loading ? (
          <div role="status" aria-live="polite" className="flex flex-col gap-2 p-2">
            <span className="sr-only">正在加载会话历史</span>
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-2">
                <Skeleton className="size-1.5" />
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="ml-auto h-3 w-12" />
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <Empty className="border-0 py-8">
            <EmptyHeader>
              <EmptyTitle>没有符合条件的会话</EmptyTitle>
              <EmptyDescription>调整时间范围或清空搜索词后再试。</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          groups.map((group, index) => {
            const open = !collapsed.includes(group.path)
            const groupTotals = summarize(group.items)
            const panelId = `${folderIdBase}-folder-${index}`
            return (
              <div key={group.path} data-slot="block-agent-session-history-folder">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => toggleFolder(group.path)}
                  className="flex w-full min-w-0 items-center gap-1.5 border-b border-border bg-muted/40 px-2 py-1.5 text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {open ? (
                    <ChevronDownIcon aria-hidden="true" className="size-3.5 shrink-0" />
                  ) : (
                    <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0" />
                  )}
                  <FolderIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">{group.path}</span>
                  {group.running > 0 ? (
                    <span className="shrink-0 rounded-full bg-success/15 px-1.5 py-0.5 text-xs text-success tabular-nums">
                      {group.running} 运行中
                    </span>
                  ) : null}
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {group.items.length} 个 · {tokenText(groupTotals)} · {costText(groupTotals)}
                  </span>
                </button>
                <div id={panelId} hidden={!open}>
                  {group.items.map((item) => (
                    <HistoryRow
                      key={item.id}
                      item={item}
                      selected={selectedId === item.id}
                      onSelect={onSelect}
                      onResume={onResume}
                      onDelete={onDelete}
                    />
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}
